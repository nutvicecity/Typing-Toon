// Typing Toon — หน้าต่างโปร่งใสมุมจอ + ดักการกดแป้นทั้งระบบ (เฉพาะ "ตำแหน่งปุ่ม" เพื่อใช้ทำแอนิเมชัน ไม่มีการบันทึกหรือส่งข้อความที่พิมพ์ไปไหน)
const { app, BrowserWindow, screen, Tray, Menu, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');

let uIOhook = null;
let codeToName = {};
try {
  const lib = require('uiohook-napi');
  uIOhook = lib.uIOhook;
  for (const [name, code] of Object.entries(lib.UiohookKey)) {
    if (!(code in codeToName)) codeToName[code] = name;
  }
} catch (err) {
  console.error('โหลด uiohook-napi ไม่สำเร็จ — ตัวการ์ตูนจะไม่ตอบสนองการพิมพ์นอกหน้าต่าง', err);
}

const SIZES = {
  small: { width: 200, height: 180, label: 'เล็ก' },
  medium: { width: 260, height: 235, label: 'กลาง' },
  large: { width: 340, height: 305, label: 'ใหญ่' },
};
const MARGIN = 12;

const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');
let settings = { size: 'medium', x: null, y: null, alwaysOnTop: true, openAtLogin: false };

function loadSettings() {
  try {
    settings = { ...settings, ...JSON.parse(fs.readFileSync(settingsFile(), 'utf8')) };
  } catch (_) { /* ครั้งแรก ยังไม่มีไฟล์ */ }
  if (!SIZES[settings.size]) settings.size = 'medium';
}
function saveSettings() {
  try { fs.writeFileSync(settingsFile(), JSON.stringify(settings, null, 2)); } catch (_) {}
}

let win = null;
let tray = null;
let moveMode = false;

// ค่าเริ่มต้น: มุมขวาล่างของจอหลัก เหนือทาสก์บาร์ (ตรงกรอบสี่เหลี่ยมแดง)
function defaultBounds() {
  const { width, height } = SIZES[settings.size];
  const wa = screen.getPrimaryDisplay().workArea;
  return { width, height, x: wa.x + wa.width - width - MARGIN, y: wa.y + wa.height - height - 2 };
}

function computeBounds() {
  const { width, height } = SIZES[settings.size];
  if (settings.x != null && settings.y != null) {
    const b = { x: settings.x, y: settings.y, width, height };
    const onScreen = screen.getAllDisplays().some(d => {
      const a = d.workArea;
      return b.x + width / 2 >= a.x && b.x + width / 2 <= a.x + a.width &&
             b.y + height / 2 >= a.y && b.y + height / 2 <= a.y + a.height;
    });
    if (onScreen) return b;
  }
  return defaultBounds();
}

function createWindow() {
  const b = computeBounds();
  win = new BrowserWindow({
    ...b,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    hasShadow: false,
    focusable: false,
    alwaysOnTop: settings.alwaysOnTop,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });
  if (settings.alwaysOnTop) win.setAlwaysOnTop(true, 'screen-saver');
  win.setIgnoreMouseEvents(true, { forward: true });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.once('ready-to-show', () => win.showInactive());

  win.on('moved', () => {
    const [x, y] = win.getPosition();
    settings.x = x; settings.y = y;
    saveSettings();
  });
  win.on('closed', () => { win = null; });
}

function setMoveMode(on) {
  moveMode = on;
  if (!win) return;
  win.setFocusable(on);
  win.setIgnoreMouseEvents(!on, { forward: true });
  win.webContents.send('move-mode', on);
  if (on) win.focus();
  buildTrayMenu();
}

function applySize(size) {
  settings.size = size;
  const { width, height } = SIZES[size];
  if (win) {
    // ยึดมุมขวาล่างไว้ที่เดิม
    const [x, y] = win.getPosition();
    const [ow, oh] = win.getSize();
    win.setBounds({ x: x + ow - width, y: y + oh - height, width, height });
    const [nx, ny] = win.getPosition();
    settings.x = nx; settings.y = ny;
  }
  saveSettings();
  buildTrayMenu();
}

function resetPosition() {
  settings.x = null; settings.y = null;
  if (win) win.setBounds(defaultBounds());
  saveSettings();
}

function makeTrayIcon() {
  const img = nativeImage.createFromPath(path.join(__dirname, '..', 'assets', 'icon.png'));
  return img.isEmpty() ? img : img.resize({ width: 16, height: 16 });
}

function buildTrayMenu() {
  if (!tray) return;
  const menu = Menu.buildFromTemplate([
    { label: 'Typing Toon', enabled: false },
    { type: 'separator' },
    { label: 'โหมดย้ายตำแหน่ง (ลากตัวการ์ตูนได้)', type: 'checkbox', checked: moveMode, click: m => setMoveMode(m.checked) },
    { label: 'กลับไปมุมขวาล่าง', click: resetPosition },
    {
      label: 'ขนาด',
      submenu: Object.entries(SIZES).map(([key, s]) => ({
        label: s.label, type: 'radio', checked: settings.size === key, click: () => applySize(key),
      })),
    },
    {
      label: 'อยู่บนสุดเสมอ', type: 'checkbox', checked: settings.alwaysOnTop,
      click: m => {
        settings.alwaysOnTop = m.checked; saveSettings();
        if (win) win.setAlwaysOnTop(m.checked, 'screen-saver');
      },
    },
    {
      label: 'เปิดอัตโนมัติเมื่อเปิดเครื่อง', type: 'checkbox', checked: settings.openAtLogin,
      click: m => {
        settings.openAtLogin = m.checked; saveSettings();
        app.setLoginItemSettings({ openAtLogin: m.checked });
      },
    },
    { type: 'separator' },
    { label: 'ซ่อน / แสดง', click: () => { if (win) win.isVisible() ? win.hide() : win.showInactive(); } },
    { label: 'ออก', click: () => app.quit() },
  ]);
  tray.setContextMenu(menu);
}

function startKeyHook() {
  if (!uIOhook) return;
  const send = (type, e) => {
    if (!win || win.isDestroyed()) return;
    win.webContents.send('key', { type, key: codeToName[e.keycode] || 'Unknown' });
  };
  uIOhook.on('keydown', e => send('down', e));
  uIOhook.on('keyup', e => send('up', e));
  uIOhook.start();
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => { if (win) win.showInactive(); });
  app.whenReady().then(() => {
    loadSettings();
    createWindow();
    tray = new Tray(makeTrayIcon());
    tray.setToolTip('Typing Toon');
    tray.on('click', () => { if (win) win.isVisible() ? win.hide() : win.showInactive(); });
    buildTrayMenu();
    startKeyHook();
    screen.on('display-metrics-changed', () => { if (win && settings.x == null) win.setBounds(defaultBounds()); });
  });
  app.on('will-quit', () => { try { uIOhook && uIOhook.stop(); } catch (_) {} });
  app.on('window-all-closed', () => app.quit());
}
