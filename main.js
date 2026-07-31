const {
  app,
  BrowserWindow,
  ipcMain,
  screen,
  globalShortcut,
  session,
  desktopCapturer,
  Tray,
  Menu,
  nativeImage,
  dialog,
  shell
} = require('electron');
const fs = require('fs/promises');
const path = require('path');
const CONFIG = require('./config.js');

const APP_NAME = CONFIG.app.name;
const APP_ID = CONFIG.app.appId;
const DEFAULT_PET_NAME = CONFIG.mascot.defaultName;
const BACKUP_MAX_BYTES = CONFIG.backup.maxBytes;
const BACKUP_FILE_PREFIX = CONFIG.backup.filePrefix;

let win = null;
let tray = null;
let alwaysOnTop = true;
let st = {
  hidden: false,
  splatOnUp: true,
  musicDetect: false,
  chatOpen: false,
  petName: DEFAULT_PET_NAME
};

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

function isSafeExternalUrl(rawUrl) {
  try {
    const url = new URL(rawUrl);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

function createWindow() {
  const wa = screen.getPrimaryDisplay().workArea;

  win = new BrowserWindow({
    x: wa.x,
    y: wa.y,
    width: wa.width,
    height: wa.height,
    title: APP_NAME,
    transparent: true,
    frame: false,
    alwaysOnTop,
    skipTaskbar: true,
    hasShadow: false,
    resizable: false,
    fullscreenable: false,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      devTools: !app.isPackaged
    }
  });

  win.setAlwaysOnTop(alwaysOnTop, 'screen-saver');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.setIgnoreMouseEvents(true, { forward: true });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isSafeExternalUrl(url)) shell.openExternal(url);
    return { action: 'deny' };
  });

  win.webContents.on('will-navigate', (event, url) => {
    if (url !== win.webContents.getURL()) {
      event.preventDefault();
      if (isSafeExternalUrl(url)) shell.openExternal(url);
    }
  });

  win.once('ready-to-show', () => win.showInactive());
  win.loadFile('index.html');
}

function cmd(command) {
  if (win && !win.isDestroyed()) win.webContents.send('cmd', command);
}

function openQuickFromSystem() {
  if (!win || win.isDestroyed()) return;
  if (win.isMinimized()) win.restore();
  win.show();
  win.setIgnoreMouseEvents(false, { forward: true });
  win.focus();
  cmd('show');
  cmd('quick');
}

function buildTray() {
  if (!tray) return;
  const launchAtStartup = app.getLoginItemSettings().openAtLogin;
  const menu = Menu.buildFromTemplate([
    { label: st.hidden ? `Показать ${st.petName}` : `Скрыть ${st.petName}`, click: () => cmd('toggle-visible') },
    { label: 'Быстрый вопрос', accelerator: 'Ctrl+Shift+Space', click: openQuickFromSystem },
    { label: st.chatOpen ? 'Закрыть чат' : 'Открыть чат', click: () => cmd('chat') },
    { label: 'Новый чат', click: () => cmd('new-chat') },
    { label: 'Настройки', click: () => cmd('settings') },
    { label: 'Гардероб', click: () => cmd('ward') },
    { type: 'separator' },
    { label: 'Поверх остальных окон', type: 'checkbox', checked: alwaysOnTop, click: (item) => setAlwaysOnTop(item.checked) },
    {
      label: 'Запускать вместе с системой',
      type: 'checkbox',
      checked: launchAtStartup,
      click: (item) => setLaunchAtStartup(item.checked)
    },
    { label: 'Бросок вверх: разбивается', type: 'checkbox', checked: st.splatOnUp, click: () => cmd('splat') },
    { label: 'Реагировать на музыку', type: 'checkbox', checked: st.musicDetect, click: () => cmd('music') },
    { type: 'separator' },
    { label: 'Выход', accelerator: 'Ctrl+Shift+Q', click: () => app.quit() }
  ]);
  tray.setContextMenu(menu);
}

function setAlwaysOnTop(enabled) {
  alwaysOnTop = Boolean(enabled);
  if (win && !win.isDestroyed()) {
    win.setAlwaysOnTop(alwaysOnTop, alwaysOnTop ? 'screen-saver' : 'normal');
  }
  buildTray();
  return alwaysOnTop;
}

function setLaunchAtStartup(enabled) {
  app.setLoginItemSettings({
    openAtLogin: Boolean(enabled),
    openAsHidden: false,
    path: process.execPath
  });
  buildTray();
  return app.getLoginItemSettings().openAtLogin;
}

if (gotLock) {
  app.on('second-instance', () => {
    if (!win || win.isDestroyed()) return;
    if (win.isMinimized()) win.restore();
    win.showInactive();
    cmd('show');
  });

  app.whenReady().then(() => {
    if (process.platform === 'win32') app.setAppUserModelId(APP_ID);
    session.defaultSession.setDisplayMediaRequestHandler((_request, callback) => {
      desktopCapturer.getSources({ types: ['screen'] })
        .then((sources) => callback(sources[0] ? { video: sources[0], audio: 'loopback' } : {}))
        .catch(() => callback({}));
    });

    createWindow();

    const iconPath = path.join(__dirname, process.platform === 'darwin' ? 'tray16.png' : 'tray32.png');
    tray = new Tray(nativeImage.createFromPath(iconPath));
    tray.setToolTip(`${APP_NAME} · ${st.petName || DEFAULT_PET_NAME}`);
    tray.on('click', () => cmd('toggle-visible'));
    buildTray();

    globalShortcut.register('Control+Shift+Q', () => app.quit());
    globalShortcut.register('Control+Shift+M', () => cmd('toggle-visible'));
    globalShortcut.register('Control+Shift+Space', openQuickFromSystem);
  });
}

ipcMain.on('set-ignore', (_event, ignore) => {
  if (win && !win.isDestroyed()) win.setIgnoreMouseEvents(Boolean(ignore), { forward: true });
});

ipcMain.on('state', (_event, state) => {
  if (!state || typeof state !== 'object') return;
  st = Object.assign(st, state);
  if (tray) {
    tray.setToolTip(`${APP_NAME} · ${st.petName || DEFAULT_PET_NAME}`);
    buildTray();
  }
});

ipcMain.handle('shot-prep', () => {
  if (win && !win.isDestroyed()) win.setOpacity(0);
});

ipcMain.handle('shot-done', () => {
  if (win && !win.isDestroyed()) win.setOpacity(1);
});

ipcMain.handle('system-settings:get', () => ({
  alwaysOnTop,
  launchAtStartup: app.getLoginItemSettings().openAtLogin
}));

ipcMain.handle('system-settings:always-on-top', (_event, enabled) => setAlwaysOnTop(enabled));
ipcMain.handle('system-settings:launch-at-startup', (_event, enabled) => setLaunchAtStartup(enabled));

ipcMain.handle('file:save-json', async (_event, payload) => {
  const defaultName = typeof payload?.defaultName === 'string' ? payload.defaultName : `${BACKUP_FILE_PREFIX}.json`;
  const data = typeof payload?.data === 'string' ? payload.data : JSON.stringify(payload?.data ?? {}, null, 2);
  if (Buffer.byteLength(data, 'utf8') > BACKUP_MAX_BYTES) throw new Error('Резервная копия слишком большая');
  const result = await dialog.showSaveDialog(win, {
    title: `Сохранить резервную копию ${APP_NAME}`,
    defaultPath: defaultName,
    filters: [{ name: 'JSON', extensions: ['json'] }]
  });
  if (result.canceled || !result.filePath) return { canceled: true };
  await fs.writeFile(result.filePath, data, 'utf8');
  return { canceled: false, filePath: result.filePath };
});

ipcMain.handle('file:open-json', async () => {
  const result = await dialog.showOpenDialog(win, {
    title: `Открыть резервную копию ${APP_NAME}`,
    properties: ['openFile'],
    filters: [{ name: 'JSON', extensions: ['json'] }]
  });
  if (result.canceled || !result.filePaths[0]) return { canceled: true };
  const stat = await fs.stat(result.filePaths[0]);
  if (stat.size > BACKUP_MAX_BYTES) throw new Error('Файл резервной копии слишком большой');
  const data = await fs.readFile(result.filePaths[0], 'utf8');
  return { canceled: false, filePath: result.filePaths[0], data };
});

ipcMain.handle('open-external', async (_event, url) => {
  if (!isSafeExternalUrl(url)) return false;
  await shell.openExternal(url);
  return true;
});

ipcMain.on('quit-app', () => app.quit());

app.on('window-all-closed', () => app.quit());
app.on('will-quit', () => globalShortcut.unregisterAll());
