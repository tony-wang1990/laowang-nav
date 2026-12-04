/**
 * This script programmatically triggers a production build
 * and responds with the status, message and full output
 */
const { exec } = require('child_process');

/* Time cap for a programmatic rebuild. exec() has no timeout by default,
 * so a hung build used to leave the /config-manager/rebuild request
 * hanging forever. 10 minutes matches a slow production build. */
const BUILD_TIMEOUT_MS = 10 * 60 * 1000;

module.exports = () => new Promise((resolve, reject) => {
  const buildProcess = exec('NODE_OPTIONS="--max-old-space-size=512" npm run build', {
    timeout: BUILD_TIMEOUT_MS,
  }); // Trigger the build command

  let output = ''; // Will store console output

  // Write output to console, and append to var for returning
  buildProcess.stdout.on('data', (data) => {
    process.stdout.write(data);
    output += data;
  });

  // Build failures print to stderr; capture it too, otherwise the
  // returned output hides the actual error.
  buildProcess.stderr.on('data', (data) => {
    process.stderr.write(data);
    output += data;
  });

  // Handle errors, by sending the reject
  buildProcess.on('error', (error) => {
    reject(Error({
      success: false,
      error,
      output,
    }));
  });

  // When finished, check success, make message and resolve response
  buildProcess.on('exit', (response) => {
    const success = response === 0;
    const message = `Build process exited with ${response}: `
      + `${success ? 'Success' : 'Possible Error'}`;
    resolve({ success, message, output });
  });
});
