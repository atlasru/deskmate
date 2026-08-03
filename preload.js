const { contextBridge, ipcRenderer } = require('electron');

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
  cancelAIRequest: (requestId) => ipcRenderer.send('ai:cancel', requestId)
});

contextBridge.exposeInMainWorld('deskMateAPI', api);
