'use strict';

const MAX_IPC_PAYLOAD_BYTES = 1024 * 1024;

function assertTrustedSender(event) {
  const url = event.senderFrame?.url || event.sender?.getURL?.() || '';
  if (!url.startsWith('file://')) {
    const error = new Error('Untrusted IPC sender');
    error.code = 'UNTRUSTED_IPC_SENDER';
    throw error;
  }
}

function assertPayloadSize(payload) {
  let size = 0;
  try { size = Buffer.byteLength(JSON.stringify(payload ?? null), 'utf8'); } catch { throw new Error('IPC payload is not serializable'); }
  if (size > MAX_IPC_PAYLOAD_BYTES) throw new Error('IPC payload is too large');
}

function registerPlatformIpc({ ipcMain, getPlatform }) {
  if (!ipcMain || typeof getPlatform !== 'function') throw new TypeError('registerPlatformIpc requires ipcMain and getPlatform');

  const handle = (channel, handler) => {
    ipcMain.handle(channel, async (event, payload) => {
      assertTrustedSender(event);
      assertPayloadSize(payload);
      const platform = await getPlatform();
      return handler(platform, payload || {}, event);
    });
  };

  handle('platform:status', (platform) => platform.getStatus());
  handle('platform:actions:list', (platform, payload) => platform.actionRegistry.list(payload));
  handle('platform:actions:execute', (platform, payload) => platform.actionRegistry.execute(payload.actionId, payload.input || {}, {
    trusted: true,
    confirmed: Boolean(payload.confirmed),
    approvedActions: payload.approvedActions,
    approvedRisks: payload.approvedRisks,
    permissions: payload.permissions
  }));

  handle('platform:memory:create', (platform, payload) => platform.memoryStore.create(payload));
  handle('platform:memory:get', (platform, payload) => platform.memoryStore.get(payload.id));
  handle('platform:memory:list', (platform, payload) => platform.memoryStore.list(payload));
  handle('platform:memory:search', (platform, payload) => platform.memoryStore.search(payload.query || '', payload));
  handle('platform:memory:update', (platform, payload) => platform.memoryStore.update(payload.id, payload.patch || {}));
  handle('platform:memory:remove', (platform, payload) => platform.memoryStore.remove(payload.id));
  handle('platform:memory:clear', (platform, payload) => platform.memoryStore.clear(payload));

  handle('platform:automations:create', (platform, payload) => platform.automationStore.create(payload));
  handle('platform:automations:get', (platform, payload) => platform.automationStore.get(payload.id));
  handle('platform:automations:list', (platform, payload) => platform.automationStore.list(payload));
  handle('platform:automations:update', (platform, payload) => platform.automationStore.update(payload.id, payload.patch || {}));
  handle('platform:automations:remove', (platform, payload) => platform.automationStore.remove(payload.id));
  handle('platform:automations:run', (platform, payload) => platform.automationEngine.run(payload.id, {
    trusted: true,
    confirmed: Boolean(payload.confirmed),
    approvedActions: payload.approvedActions,
    approvedRisks: payload.approvedRisks,
    permissions: payload.permissions
  }));
  handle('platform:automations:cancel', (platform, payload) => platform.automationEngine.cancel(payload.runId));

  handle('platform:plugins:list', (platform) => platform.pluginManager.list());
  handle('platform:plugins:reload', (platform) => platform.pluginManager.reload());
  handle('platform:packages:list', (platform, payload) => platform.packageManager.list(payload.type || null));
  handle('platform:packages:reload', (platform) => platform.packageManager.reload());
  handle('platform:offline:execute', (platform, payload) => platform.executeOfflineCommand(payload.text, {
    confirmed: Boolean(payload.confirmed),
    approvedActions: payload.approvedActions,
    approvedRisks: payload.approvedRisks
  }));
}

module.exports = { registerPlatformIpc, assertTrustedSender, assertPayloadSize };
