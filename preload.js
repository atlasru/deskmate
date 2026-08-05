'use strict';

const { contextBridge, ipcRenderer } = require('electron');

const invoke = (channel, payload) => ipcRenderer.invoke(channel, payload);

const platformApi = Object.freeze({
  getStatus: () => invoke('platform:status'),
  listActions: (filters = {}) => invoke('platform:actions:list', filters),
  executeAction: (actionId, input = {}, options = {}) => invoke('platform:actions:execute', { actionId, input, ...options }),
  memory: Object.freeze({
    create: (item) => invoke('platform:memory:create', item),
    get: (id) => invoke('platform:memory:get', { id }),
    list: (filters = {}) => invoke('platform:memory:list', filters),
    search: (query, filters = {}) => invoke('platform:memory:search', { query, ...filters }),
    update: (id, patch) => invoke('platform:memory:update', { id, patch }),
    remove: (id) => invoke('platform:memory:remove', { id }),
    clear: (filters = {}) => invoke('platform:memory:clear', filters)
  }),
  automations: Object.freeze({
    create: (automation) => invoke('platform:automations:create', automation),
    get: (id) => invoke('platform:automations:get', { id }),
    list: (filters = {}) => invoke('platform:automations:list', filters),
    update: (id, patch) => invoke('platform:automations:update', { id, patch }),
    remove: (id) => invoke('platform:automations:remove', { id }),
    run: (id, options = {}) => invoke('platform:automations:run', { id, ...options }),
    cancel: (runId) => invoke('platform:automations:cancel', { runId })
  }),
  plugins: Object.freeze({
    list: () => invoke('platform:plugins:list'),
    reload: () => invoke('platform:plugins:reload')
  }),
  packages: Object.freeze({
    list: (type = null) => invoke('platform:packages:list', { type }),
    reload: () => invoke('platform:packages:reload')
  }),
  executeOfflineCommand: (text, options = {}) => invoke('platform:offline:execute', { text, ...options }),
  onEvent: (handler) => {
    if (typeof handler !== 'function') return () => {};
    const listener = (_event, message) => handler(message);
    ipcRenderer.on('platform:event', listener);
    return () => ipcRenderer.removeListener('platform:event', listener);
  }
});

const api = Object.freeze({
  setIgnoreMouse: (ignore) => ipcRenderer.send('set-ignore', Boolean(ignore)),
  updateState: (state) => ipcRenderer.send('state', state),
  onCommand: (handler) => {
    if (typeof handler !== 'function') return () => {};
    const listener = (_event, command) => handler(command);
    ipcRenderer.on('cmd', listener);
    return () => ipcRenderer.removeListener('cmd', listener);
  },
  prepareScreenshot: () => ipcRenderer.invoke('shot-prep'),
  finishScreenshot: () => ipcRenderer.invoke('shot-done'),
  quit: () => ipcRenderer.send('quit-app'),
  getSystemSettings: () => ipcRenderer.invoke('system-settings:get'),
  setAlwaysOnTop: (enabled) => ipcRenderer.invoke('system-settings:always-on-top', Boolean(enabled)),
  setLaunchAtStartup: (enabled) => ipcRenderer.invoke('system-settings:launch-at-startup', Boolean(enabled)),
  saveJsonFile: (payload) => ipcRenderer.invoke('file:save-json', payload),
  openJsonFile: () => ipcRenderer.invoke('file:open-json'),
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  aiRequest: (payload) => ipcRenderer.invoke('ai:request', payload),
  cancelAIRequest: (requestId) => ipcRenderer.send('ai:cancel', requestId),
  platform: platformApi
});

contextBridge.exposeInMainWorld('deskMateAPI', api);
