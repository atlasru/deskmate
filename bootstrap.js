'use strict';

const { app, ipcMain, BrowserWindow, Notification, shell } = require('electron');
const { createDeskMatePlatform, registerPlatformIpc } = require('./platform');

let platformPromise = null;
let platformInstance = null;

function broadcast(eventName, payload) {
  for (const window of BrowserWindow.getAllWindows()) {
    if (!window.isDestroyed()) window.webContents.send('platform:event', { eventName, payload });
  }
}

function getPlatform() {
  if (!platformPromise) {
    platformPromise = app.whenReady().then(async () => {
      platformInstance = await createDeskMatePlatform({
        dataDir: app.getPath('userData'),
        adapters: {
          notify: async ({ title, body }) => {
            if (!Notification.isSupported()) return false;
            new Notification({ title, body }).show();
            return true;
          },
          openExternal: async (url) => {
            await shell.openExternal(url);
            return true;
          },
          openPath: async (targetPath) => {
            const error = await shell.openPath(targetPath);
            if (error) throw new Error(error);
            return true;
          },
          broadcast
        }
      });
      return platformInstance;
    });
    platformPromise.catch((error) => console.error('[DeskMate platform] initialization failed:', error));
  }
  return platformPromise;
}

registerPlatformIpc({ ipcMain, getPlatform });
getPlatform();

app.on('before-quit', () => {
  platformInstance?.close().catch((error) => console.error('[DeskMate platform] shutdown failed:', error));
});

require('./main.js');
