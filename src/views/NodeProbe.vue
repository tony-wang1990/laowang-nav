<template>
  <article class="node-probe">
    <h1>北美 + 欧洲双线节点检测</h1>
    <p>
      实时拨测凤凰城（北美）与苏黎世（欧洲）两台节点到常用目标的延迟，帮你判断哪条线路更快。
      数据由两台拨测接口实时返回。
    </p>

    <div class="actions">
      <button type="button" :disabled="loading" @click="load">
        {{ loading ? '检测中…' : '重新检测' }}
      </button>
      <span v-if="timestamp" class="timestamp">检测时间：{{ timestamp }}</span>
    </div>

    <p v-if="error" class="error">{{ error }}</p>

    <section v-for="node in nodes" :key="node.key" class="node-card">
      <header>
        <h2>{{ node.label }}</h2>
        <span :class="['status', node.ok ? 'ok' : 'bad']">{{ node.ok ? '在线' : '离线' }}</span>
      </header>
      <p class="meta">{{ node.node || node.key }} · {{ node.region || '' }}</p>
      <p v-if="!node.ok" class="error">拨测接口无响应：{{ node.error || '未知错误' }}</p>
      <table v-else>
        <thead>
          <tr><th>目标</th><th>解析 IP</th><th>延迟</th></tr>
        </thead>
        <tbody>
          <tr v-for="t in node.targets" :key="t.name">
            <td>{{ t.name }}<span class="host">{{ t.host }}</span></td>
            <td class="mono">{{ t.ip || '—' }}</td>
            <td>
              <strong v-if="t.ok" :class="latencyClass(t.latency_ms)">{{ t.latency_ms }} ms</strong>
              <span v-else class="bad">失败</span>
            </td>
          </tr>
        </tbody>
      </table>
    </section>

    <p class="note">
      延迟为 TCP 连接耗时（3 次取最小）。凤凰城与苏黎世各跑一个轻量拨测服务，
      目标固定为白名单（Cloudflare / Google DNS 与 199060.xyz 各站），不接受任意目标探测。
    </p>
  </article>
</template>

<script>
export default {
  name: 'NodeProbe',
  data() {
    return {
      nodes: [],
      timestamp: '',
      loading: false,
      error: '',
    };
  },
  mounted() {
    this.load();
  },
  methods: {
    latencyClass(ms) {
      if (ms == null) return '';
      if (ms < 50) return 'good';
      if (ms < 200) return 'warn';
      return 'bad';
    },
    async load() {
      this.loading = true;
      this.error = '';
      try {
        const res = await fetch('/api/node-probe');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        this.nodes = data.nodes || [];
        this.timestamp = data.timestamp ? new Date(data.timestamp).toLocaleString() : '';
        if (!this.nodes.length) this.error = '未返回任何节点数据';
      } catch (e) {
        this.error = `检测失败：${e.message || '未知错误'}`;
        this.nodes = [];
      } finally {
        this.loading = false;
      }
    },
  },
};
</script>

<style scoped lang="scss">
.node-probe {
  max-width: 900px;
  margin: 0 auto;
  padding: 1rem;
  h1 { margin-bottom: 0.5rem; }
  .actions {
    display: flex;
    align-items: center;
    gap: 1rem;
    margin: 1rem 0;
    flex-wrap: wrap;
    button {
      cursor: pointer;
      padding: 0.5rem 1.2rem;
      border-radius: 0.4rem;
      border: 1px solid var(--outline-color);
      background: var(--primary);
      color: #fff;
      &:disabled { opacity: 0.6; cursor: default; }
    }
  }
  .timestamp { color: var(--medium-grey); font-size: 0.9rem; }
  .error { color: #d33; }
  .node-card {
    border: 1px solid var(--outline-color);
    border-radius: 0.5rem;
    padding: 1rem 1.2rem;
    margin: 1rem 0;
    header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      h2 { margin: 0; font-size: 1.15rem; }
    }
    .meta { color: var(--medium-grey); font-size: 0.85rem; margin: 0.2rem 0 0.6rem; }
    .status {
      padding: 0.1rem 0.7rem;
      border-radius: 999px;
      font-size: 0.85rem;
      background: #eee;
      &.ok { background: #dff3e4; color: #1c7c3a; }
      &.bad { background: #fbe3e3; color: #b3261e; }
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.95rem;
      th, td { text-align: left; padding: 0.5rem 0.4rem; border-bottom: 1px solid var(--outline-color); }
      th { color: var(--medium-grey); }
      .host { display: block; font-size: 0.8rem; color: var(--medium-grey); }
      .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.85rem; }
      .good { color: #1c7c3a; }
      .warn { color: #b26a00; }
      .bad { color: #b3261e; }
    }
  }
  .note { color: var(--medium-grey); font-size: 0.85rem; }
}
</style>
