/**
 * This is the main entry point for the application, a simple server that
 * runs some checks, and then serves up the app from the ./dist directory
 * Also imports some routes for status checks/ ping and config saving
 * Note: The app must first be built (npm run build) before this script is run
 * */

/* Import built-in Node server modules */
const fs = require('fs');
const os = require('os');
const dns = require('dns');
const http = require('http');
const path = require('path');
const util = require('util');
const crypto = require('crypto');

/* Import NPM dependencies */
const yaml = require('js-yaml');

/* Import Express + middleware functions */
const express = require('express');
const basicAuth = require('express-basic-auth');
const history = require('connect-history-api-fallback');

// Disabled to speed up container startup - update checks can be slow in production
// require('./services/update-checker'); // Checks for updates

/**
 * Initialize configuration file if it doesn't exist
 * This prevents 404 errors when user-data directory is empty (e.g., when mounted as volume)
 */
function initializeConfigIfNeeded() {
  const userDataDir = path.join(__dirname, process.env.USER_DATA_DIR || 'user-data');
  const userConfPath = path.join(userDataDir, 'conf.yml');

  // Check if conf.yml exists in user-data directory
  if (!fs.existsSync(userConfPath)) {
    console.log('\x1b[33m  Configuration file not found, initializing with default...\x1b[0m');

    // Ensure user-data directory exists
    if (!fs.existsSync(userDataDir)) {
      fs.mkdirSync(userDataDir, { recursive: true });
    }

    // Try multiple possible sources for default config
    const possibleSources = [
      path.join(__dirname, 'user-data-example', 'conf.yml'), // Build-time copy
      path.join(__dirname, 'data', 'default-conf.yml'), // Alternative location
      path.join(__dirname, 'public', 'conf.yml'), // Fallback
    ];

    let configCopied = false;
    for (let i = 0; i < possibleSources.length; i += 1) {
      const sourcePath = possibleSources[i];
      if (fs.existsSync(sourcePath)) {
        try {
          fs.copyFileSync(sourcePath, userConfPath);
          const sourceDir = path.basename(path.dirname(sourcePath));
          console.log(`\x1b[32m Default configuration initialized from ${sourceDir}\x1b[0m`);
          configCopied = true;
          break;
        } catch (err) {
          // Continue to next source if copy fails
        }
      }
    }

    if (!configCopied) {
      console.error(
        '\x1b[31m Failed to initialize configuration file. Please ensure default config exists.\x1b[0m',
      );
      const downloadUrl = 'https://raw.githubusercontent.com/tony-wang1990/laowang-nav/master/user-data/conf.yml';
      console.error(`   You can download it from: ${downloadUrl}`);
    }
  }
}

// Initialize config if needed before validation
initializeConfigIfNeeded();

let config = {}; // setup the config
// Include and kicks off the config file validation script
config = require('./services/config-validator');

/* Include route handlers for API endpoints */
// Used by the status check feature, uses GET
const statusCheck = require('./services/status-check');
const linkHealthCheck = require('./services/link-health-check');
const saveConfig = require('./services/save-config'); // Saves users new conf.yml to file-system
const rebuild = require('./services/rebuild-app'); // A script to programmatically trigger a build
const systemInfo = require('./services/system-info'); // Basic system info, for resource widget
const nodeProbe = require('./services/node-probe'); // Dual-line latency probe (Phoenix + Zurich)
const sslServer = require('./services/ssl-server'); // TLS-enabled web server
const corsProxy = require('./services/cors-proxy'); // Enables API requests to CORS-blocked services
const getUser = require('./services/get-user'); // Enables server side user lookup

/* Helper functions, and default config */
const printMessage = require('./services/print-message'); // Function to print welcome msg on start
const ENDPOINTS = require('./src/utils/defaults').serviceEndpoints; // API endpoint URL paths

/* Checks if app is running within a container, from env var */
const isDocker = !!process.env.IS_DOCKER;

/* Checks env var for port. If undefined, will use Port 8080 for Docker, or 4000 for metal */
const port = process.env.PORT || (isDocker ? 8080 : 4000);

/* Checks env var for host. If undefined, will use 0.0.0.0 */
const host = process.env.HOST || '0.0.0.0';

/* Indicates for the webpack config, that running as a server */
process.env.IS_SERVER = 'True';

/* Attempts to get the users local IP, used as part of welcome message */
const getLocalIp = () => {
  const dnsLookup = util.promisify(dns.lookup);
  return dnsLookup(os.hostname());
};

/* Gets the users local IP and port, then calls to print welcome message */
const printWelcomeMessage = () => {
  getLocalIp().then(({ address }) => {
    const ip = process.env.HOST || address || 'localhost';
    console.log(printMessage(ip, port, isDocker)); // eslint-disable-line no-console
  }).catch(() => {
    // DNS lookup can fail (e.g. no hostname resolution); fall back to a
    // plain message instead of an unhandled promise rejection.
    console.log(`LaoWang Nav server has started (${port})`); // eslint-disable-line no-console
  });
};

/* Just console.warns an error */
const printWarning = (msg, error) => {
  console.warn(`\x1b[103m\x1b[34m${msg}\x1b[0m\n`, error || ''); // eslint-disable-line no-console
};

/* Load appConfig.auth.users from config (if present) for authorization purposes */
function loadUserConfig() {
  try {
    const filePath = path.join(__dirname, process.env.USER_DATA_DIR || 'user-data', 'conf.yml');
    const fileContents = fs.readFileSync(filePath, 'utf8');
    const data = yaml.load(fileContents);
    return data?.appConfig?.auth?.users || null;
  } catch (e) {
    return [];
  }
}

/* If HTTP auth is enabled, and no username/password are pre-set, then check passed credentials */
function customAuthorizer(username, password) {
  const sha256 = (input) => crypto.createHash('sha256').update(input).digest('hex').toUpperCase();
  const generateUserToken = (user) => {
    if (!user.user || (!user.hash && !user.password)) return '';
    const strAndUpper = (input) => input.toString().toUpperCase();
    const passwordHash = user.hash || sha256(process.env[user.password]);
    const sha = sha256(strAndUpper(user.user) + strAndUpper(passwordHash));
    return strAndUpper(sha);
  };
  if (password.startsWith('Bearer ')) {
    const token = password.slice('Bearer '.length);
    const users = loadUserConfig();
    if (!Array.isArray(users)) return false;
    return users.some(user => generateUserToken(user) === token);
  } else {
    const users = loadUserConfig();
    if (!Array.isArray(users)) return false;
    const userHash = sha256(password);
    // A user may authenticate via env-var password (user.password) with no
    // stored hash; the old code called user.hash.toUpperCase() unguarded
    // and threw a TypeError on login for such users.
    return users.some((user) => {
      if (!user || !user.user || user.user.toLowerCase() !== username.toLowerCase()) return false;
      let expectedHash = '';
      if (user.hash) {
        expectedHash = user.hash.toUpperCase();
      } else if (user.password && process.env[user.password]) {
        expectedHash = sha256(process.env[user.password]);
      }
      return expectedHash !== '' && expectedHash === userHash;
    });
  }
}

/* If a username and password are set, setup auth for config access, otherwise skip */
function getBasicAuthMiddleware() {
  const configUsers = process.env.ENABLE_HTTP_AUTH ? loadUserConfig() : null;
  const { BASIC_AUTH_USERNAME, BASIC_AUTH_PASSWORD } = process.env;
  if (BASIC_AUTH_USERNAME && BASIC_AUTH_PASSWORD) {
    return basicAuth({
      users: { [BASIC_AUTH_USERNAME]: BASIC_AUTH_PASSWORD },
      challenge: true,
      unauthorizedResponse: () => 'Unauthorized - Incorrect username or password',
    });
  } else if ((configUsers && configUsers.length > 0)) {
    return basicAuth({
      authorizer: customAuthorizer,
      challenge: true,
      unauthorizedResponse: () => 'Unauthorized - Incorrect token',
    });
  } else {
    return (req, res, next) => next();
  }
}

const protectConfig = getBasicAuthMiddleware();

/* Whether any HTTP-auth mechanism is actually configured: env basic auth
 * (BASIC_AUTH_USERNAME + BASIC_AUTH_PASSWORD) or conf.yml users behind
 * ENABLE_HTTP_AUTH. Mirrors getBasicAuthMiddleware's decision, so the
 * "configured" test here and the "protect" behaviour there cannot drift. */
function isAuthConfigured() {
  const { BASIC_AUTH_USERNAME, BASIC_AUTH_PASSWORD } = process.env;
  if (BASIC_AUTH_USERNAME && BASIC_AUTH_PASSWORD) return true;
  if (process.env.ENABLE_HTTP_AUTH) {
    const users = loadUserConfig();
    return Array.isArray(users) && users.length > 0;
  }
  return false;
}

/* Whether the request comes from the same machine (loopback interface) */
function isLoopback(req) {
  const addr = (req.socket && req.socket.remoteAddress) || '';
  return addr === '127.0.0.1' || addr === '::1' || addr === '::ffff:127.0.0.1';
}

/**
 * Auth gate for the six server-side API groups: status-check,
 * link-health-check, save, rebuild, system-info and cors-proxy.
 *
 * Why not just reuse protectConfig directly: protectConfig only guards
 * GET /*.yml, and when no auth is configured it is a pass-through, so
 * mounting it alone would leave every endpoint open on a default install.
 * This middleware closes that gap:
 * - loopback callers always pass, so local use is never locked out;
 * - when auth IS configured, non-loopback callers must pass the existing
 *   basic-auth check (protectConfig). The browser issues its native
 *   basic-auth prompt once per origin and then caches the credentials,
 *   which is why no frontend change was needed: all six endpoints are
 *   called same-origin by the frontend (see src/mixins/*.js and the
 *   Configuration / Widgets components). A follow-up could attach
 *   makeBasicAuthHeaders() (src/utils/Auth.js) to those calls so the
 *   app's own login page covers them instead of the browser prompt.
 * - when NO auth is configured, non-loopback callers get 403. A default
 *   install is therefore only usable from the machine itself; to expose
 *   the dashboard on a LAN / publicly, configure auth first
 *   (ENABLE_HTTP_AUTH + appConfig.auth.users, or BASIC_AUTH_USERNAME /
 *   BASIC_AUTH_PASSWORD, see .env.example).
 */
function requireAuthOrLocal(req, res, next) {
  if (isLoopback(req)) return next();
  if (isAuthConfigured()) return protectConfig(req, res, next);
  return res.status(403).json({
    success: false,
    message: 'Forbidden: this endpoint requires HTTP auth when accessed from a non-local address. '
      + 'Configure ENABLE_HTTP_AUTH / BASIC_AUTH_USERNAME + BASIC_AUTH_PASSWORD, or call it from localhost.',
  });
}

/* A middleware function for Connect, that filters requests based on method type */
const method = (m, mw) => (req, res, next) => (req.method === m ? mw(req, res, next) : next());

const app = express()
  // Load SSL redirection middleware
  .use(sslServer.middleware)
  // Load middlewares for parsing JSON, and supporting HTML5 history routing
  .use(express.json({ limit: '1mb' }))
  // GET endpoint to run status of a given URL with GET request
  .use(ENDPOINTS.statusCheck, requireAuthOrLocal, (req, res) => {
    try {
      statusCheck(req.url, async (results) => {
        res.setHeader('Content-Type', 'application/json');
        await res.end(results);
      });
    } catch (e) {
      printWarning(`Error running status check for ${req.url}\n`, e);
      if (!res.headersSent) {
        res.status(500).end(JSON.stringify({
          successStatus: false,
          message: `❌ Service check failed: ${e.message || 'unexpected error'}`,
        }));
      }
    }
  })
  // POST endpoint to run bulk link health checks from the config editor
  .use(ENDPOINTS.linkHealthCheck, requireAuthOrLocal, method('POST', async (req, res) => {
    try {
      const results = await linkHealthCheck(req.body);
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(results));
    } catch (e) {
      printWarning('Error running link health check', e);
      res.status(500).end(JSON.stringify({ success: false, message: e.message }));
    }
  }))
  // POST Endpoint used to save config, by writing config file to disk
  .use(ENDPOINTS.save, requireAuthOrLocal, method('POST', (req, res) => {
    try {
      saveConfig(req.body, (results) => { res.end(results); });
      config = req.body.config; // update the config
    } catch (e) {
      printWarning('Error writing config file to disk', e);
      res.end(JSON.stringify({ success: false, message: e }));
    }
  }))
  // GET endpoint to trigger a build, and respond with success status and output
  .use(ENDPOINTS.rebuild, requireAuthOrLocal, (req, res) => {
    rebuild().then((response) => {
      res.end(JSON.stringify(response));
    }).catch((response) => {
      res.end(JSON.stringify(response));
    });
  })
  // GET endpoint to return system info, for widget
  .use(ENDPOINTS.systemInfo, requireAuthOrLocal, (req, res) => {
    try {
      const results = systemInfo();
      // Was `systemInfo.success = true`, which set the flag on the
      // function object instead of the response, so the SystemInfo
      // widget (which checks response.data.success) always showed an
      // error. Set it on the returned payload.
      results.success = true;
      res.end(JSON.stringify(results));
    } catch (e) {
      res.end(JSON.stringify({ success: false, message: e }));
    }
  })
  // GET for accessing non-CORS API services
  .use(ENDPOINTS.corsProxy, requireAuthOrLocal, (req, res) => {
    try {
      Promise.resolve(corsProxy(req, res)).catch((e) => {
        if (!res.headersSent) {
          res.status(500).end(JSON.stringify({ success: false, message: e.message }));
        }
      });
    } catch (e) {
      res.end(JSON.stringify({ success: false, message: e }));
    }
  })
  // GET endpoint to return dual-line node probe results (Phoenix + Zurich).
  // Public read-only latency data, no auth needed (demo feature).
  .use(ENDPOINTS.nodeProbe, (req, res) => {
    nodeProbe().then((results) => {
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(results));
    }).catch((e) => {
      res.status(500).end(JSON.stringify({ success: false, message: e.message }));
    });
  })
  // GET endpoint to return user info
  .use(ENDPOINTS.getUser, (req, res) => {
    try {
      const user = getUser(config, req);
      res.end(JSON.stringify(user));
    } catch (e) {
      res.end(JSON.stringify({ success: false, message: e }));
    }
  })

  // Middleware to serve any other .yml files in USER_DATA_DIR with optional protection
  .get('/*.yml', protectConfig, (req, res) => {
    const ymlFile = req.path.split('/').pop();
    res.sendFile(path.join(__dirname, process.env.USER_DATA_DIR || 'user-data', ymlFile));
  })
  // Serves up static files
  .use(express.static(path.join(__dirname, process.env.USER_DATA_DIR || 'user-data')))
  .use(express.static(path.join(__dirname, 'dist')))
  .use(express.static(path.join(__dirname, 'public'), { index: 'initialization.html' }))
  .use(history())
  // If no other route is matched, serve up the index.html with a 404 status
  .use((req, res) => {
    res.status(404).sendFile(path.join(__dirname, 'dist', 'index.html'));
  });

/* Create HTTP server from app on port, and print welcome message */
http.createServer(app)
  .listen(port, host, () => {
    printWelcomeMessage();
  })
  .on('error', (err) => {
    printWarning('Unable to start LaoWang Nav\'s Node server', err);
  });

/* Check, and if possible start SSL server too */
sslServer.startSSLServer(app);
