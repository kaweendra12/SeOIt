const { app, BrowserWindow, ipcMain, dialog, Menu, shell } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow = null;
let currentFilePath = null;
let isDirty = false;
let forceClose = false;

const APP_ROOT = path.resolve(__dirname, '..');
const ICON_PATH = path.join(APP_ROOT, 'build', 'icon.ico');
const HTML_PATH = path.join(APP_ROOT, 'SeOtesv2.html');
const RECENT_PATH = path.join(app.getPath('userData'), 'recent-projects.json');

function loadRecentFiles() {
  try {
    if (fs.existsSync(RECENT_PATH)) {
      const list = JSON.parse(fs.readFileSync(RECENT_PATH, 'utf8'));
      return Array.isArray(list) ? list.filter((p) => typeof p === 'string' && fs.existsSync(p)).slice(0, 8) : [];
    }
  } catch {}
  return [];
}

function saveRecentFile(filePath) {
  if (!filePath) return;
  try {
    const existing = loadRecentFiles().filter((p) => p !== filePath);
    existing.unshift(filePath);
    fs.writeFileSync(RECENT_PATH, JSON.stringify(existing.slice(0, 8), null, 2), 'utf8');
    buildMenu();
  } catch {}
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1024,
    minHeight: 680,
    title: 'SeOtes Studio',
    icon: fs.existsSync(ICON_PATH) ? ICON_PATH : undefined,
    backgroundColor: '#14121b',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: true,
      webSecurity: true
    }
  });

  mainWindow.loadFile(HTML_PATH);

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('close', (e) => {
    if (!forceClose && isDirty) {
      const choice = dialog.showMessageBoxSync(mainWindow, {
        type: 'warning',
        buttons: ['Save & Exit', 'Exit Without Saving', 'Cancel'],
        defaultId: 0,
        cancelId: 2,
        title: 'Unsaved Changes — SeOtes Studio',
        message: 'You have unsaved changes in your book project.',
        detail: 'Would you like to save your project before closing?'
      });
      if (choice === 2) {
        e.preventDefault();
      } else if (choice === 0) {
        e.preventDefault();
        mainWindow.webContents.send('menu:action', 'save-and-quit');
      }
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  buildMenu();
}

function sendMenuAction(action, payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('menu:action', action, payload);
  }
}

function buildMenu() {
  const recent = loadRecentFiles();
  const recentSubmenu = recent.length
    ? [
        ...recent.map((filePath) => ({
          label: path.basename(filePath),
          click: () => sendMenuAction('open-path', filePath)
        })),
        { type: 'separator' },
        {
          label: 'Clear Recent',
          click: () => {
            try { fs.writeFileSync(RECENT_PATH, '[]', 'utf8'); } catch {}
            buildMenu();
          }
        }
      ]
    : [{ label: '(No Recent Projects)', enabled: false }];

  const template = [
    {
      label: 'File',
      submenu: [
        { label: 'New Book Project', accelerator: 'CmdOrCtrl+N', click: () => sendMenuAction('new') },
        { label: 'Open Project…', accelerator: 'CmdOrCtrl+O', click: () => sendMenuAction('open') },
        { label: 'Open Recent', submenu: recentSubmenu },
        { type: 'separator' },
        { label: 'Save', accelerator: 'CmdOrCtrl+S', click: () => sendMenuAction('save') },
        { label: 'Save As…', accelerator: 'CmdOrCtrl+Shift+S', click: () => sendMenuAction('save-as') },
        { type: 'separator' },
        {
          label: 'Export',
          submenu: [
            { label: 'Export PDF (Print Ready)…', accelerator: 'CmdOrCtrl+P', click: () => sendMenuAction('export-pdf') },
            { label: 'Export Standalone Flippable HTML Book…', click: () => sendMenuAction('export-html') },
            { label: 'Export Word Document (.doc)…', click: () => sendMenuAction('export-doc') },
            { label: 'Export Markdown (.md)…', click: () => sendMenuAction('export-md') }
          ]
        },
        { type: 'separator' },
        { role: 'quit', label: 'Exit' }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { label: 'Undo', accelerator: 'CmdOrCtrl+Z', click: () => sendMenuAction('undo') },
        { label: 'Redo', accelerator: 'CmdOrCtrl+Y', click: () => sendMenuAction('redo') },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
        { type: 'separator' },
        { label: 'Find & Replace…', accelerator: 'CmdOrCtrl+F', click: () => sendMenuAction('find') }
      ]
    },
    {
      label: 'View',
      submenu: [
        { label: 'Write & Layout Studio', accelerator: 'CmdOrCtrl+1', click: () => sendMenuAction('mode-editor') },
        { label: 'Flippable Story Book Viewer', accelerator: 'F5', click: () => sendMenuAction('mode-viewer') },
        { label: 'Audio & BGM Studio', accelerator: 'CmdOrCtrl+3', click: () => sendMenuAction('mode-audio') },
        { type: 'separator' },
        { label: 'Toggle Facing Pages (Spreads)', click: () => sendMenuAction('toggle-spread') },
        { label: 'Toggle Guides & Bleed', click: () => sendMenuAction('toggle-guides') },
        { label: 'Toggle Focus Mode', accelerator: 'F11', click: () => sendMenuAction('toggle-focus') },
        { type: 'separator' },
        { role: 'reload' },
        { role: 'toggleDevTools' }
      ]
    },
    {
      label: 'Insert',
      submenu: [
        { label: 'New Blank Page', accelerator: 'CmdOrCtrl+Enter', click: () => sendMenuAction('add-page') },
        { label: 'New Chapter (Section Break)', click: () => sendMenuAction('add-chapter') },
        { label: 'Insert Image…', click: () => sendMenuAction('insert-image') },
        { label: 'Insert Page Number Token', click: () => sendMenuAction('insert-page-num') },
        { label: 'Edit Headers & Footers', click: () => sendMenuAction('edit-hf') }
      ]
    },
    {
      label: 'Book',
      submenu: [
        { label: 'Book Setup & Page Size…', click: () => sendMenuAction('book-setup') },
        { label: 'Launch Interactive Flipbook', accelerator: 'F5', click: () => sendMenuAction('mode-viewer') },
        { label: 'Play / Pause Narration', accelerator: 'CmdOrCtrl+Shift+P', click: () => sendMenuAction('toggle-narration') },
        { label: 'Mute / Unmute BGM', accelerator: 'CmdOrCtrl+Shift+M', click: () => sendMenuAction('toggle-bgm-mute') }
      ]
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'Keyboard Shortcuts',
          click: () => sendMenuAction('shortcuts')
        },
        {
          label: 'About SeOtes Studio',
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: 'About SeOtes Studio',
              message: 'SeOtes Studio v2.0',
              detail: 'Professional Text Editor, Word + InDesign Book Creator, and Flippable Story Book Viewer with Narration & Chapter-wise BGM.\n\n© 2026 SeOgGy — All Rights Reserved.'
            });
          }
        }
      ]
    }
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// IPC Handlers
ipcMain.handle('project:save', async (_evt, { json, suggestedName, forceDialog }) => {
  try {
    let targetPath = forceDialog ? null : currentFilePath;
    if (!targetPath) {
      const result = await dialog.showSaveDialog(mainWindow, {
        title: 'Save SeOtes Book Project',
        defaultPath: suggestedName || 'MyBook.seotes',
        filters: [
          { name: 'SeOtes Book Project (*.seotes)', extensions: ['seotes'] },
          { name: 'JSON File (*.json)', extensions: ['json'] }
        ]
      });
      if (result.canceled || !result.filePath) return { canceled: true };
      targetPath = result.filePath;
    }
    fs.writeFileSync(targetPath, json, 'utf8');
    currentFilePath = targetPath;
    isDirty = false;
    saveRecentFile(targetPath);
    return { ok: true, filePath: targetPath, fileName: path.basename(targetPath) };
  } catch (err) {
    return { ok: false, error: String(err.message || err) };
  }
});

ipcMain.handle('project:open', async (_evt, explicitPath) => {
  try {
    let targetPath = explicitPath;
    if (!targetPath) {
      const result = await dialog.showOpenDialog(mainWindow, {
        title: 'Open SeOtes Book Project',
        properties: ['openFile'],
        filters: [
          { name: 'SeOtes Book Project (*.seotes, *.json)', extensions: ['seotes', 'json'] }
        ]
      });
      if (result.canceled || !result.filePaths.length) return { canceled: true };
      targetPath = result.filePaths[0];
    }
    const content = fs.readFileSync(targetPath, 'utf8');
    currentFilePath = targetPath;
    isDirty = false;
    saveRecentFile(targetPath);
    return { ok: true, filePath: targetPath, fileName: path.basename(targetPath), content };
  } catch (err) {
    return { ok: false, error: String(err.message || err) };
  }
});

ipcMain.handle('project:new', async () => {
  currentFilePath = null;
  isDirty = false;
  return { ok: true };
});

ipcMain.handle('state:dirty', (_evt, { dirty, title }) => {
  isDirty = !!dirty;
  if (mainWindow && !mainWindow.isDestroyed() && title) {
    mainWindow.setTitle(title);
  }
  return { ok: true };
});

ipcMain.handle('app:force-quit', () => {
  forceClose = true;
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.close();
  return { ok: true };
});

ipcMain.handle('media:pick-audio', async (_evt, title) => {
  try {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: title || 'Import Audio File',
      properties: ['openFile'],
      filters: [{ name: 'Audio Files', extensions: ['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac', 'webm'] }]
    });
    if (result.canceled || !result.filePaths.length) return { canceled: true };
    const fp = result.filePaths[0];
    const ext = path.extname(fp).toLowerCase().replace('.', '');
    const mimeMap = {
      mp3: 'audio/mpeg',
      wav: 'audio/wav',
      ogg: 'audio/ogg',
      m4a: 'audio/mp4',
      aac: 'audio/aac',
      flac: 'audio/flac',
      webm: 'audio/webm'
    };
    const stat = fs.statSync(fp);
    if (stat.size > 40 * 1024 * 1024) {
      return { ok: false, error: 'Audio file is larger than 40 MB. Please use a compressed MP3/OGG for embedded projects.' };
    }
    const buf = fs.readFileSync(fp);
    const dataUrl = `data:${mimeMap[ext] || 'audio/mpeg'};base64,${buf.toString('base64')}`;
    return { ok: true, name: path.basename(fp), dataUrl, size: stat.size };
  } catch (err) {
    return { ok: false, error: String(err.message || err) };
  }
});

ipcMain.handle('media:pick-image', async () => {
  try {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Insert Image',
      properties: ['openFile'],
      filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'] }]
    });
    if (result.canceled || !result.filePaths.length) return { canceled: true };
    const fp = result.filePaths[0];
    const ext = path.extname(fp).toLowerCase().replace('.', '');
    const mimeMap = {
      png: 'image/png',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      webp: 'image/webp',
      gif: 'image/gif',
      svg: 'image/svg+xml'
    };
    const buf = fs.readFileSync(fp);
    const dataUrl = `data:${mimeMap[ext] || 'image/png'};base64,${buf.toString('base64')}`;
    return { ok: true, name: path.basename(fp), dataUrl };
  } catch (err) {
    return { ok: false, error: String(err.message || err) };
  }
});

ipcMain.handle('export:file', async (_evt, { defaultName, filters, content, encoding }) => {
  try {
    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'Export File',
      defaultPath: defaultName,
      filters: filters || [{ name: 'All Files', extensions: ['*'] }]
    });
    if (result.canceled || !result.filePath) return { canceled: true };
    fs.writeFileSync(result.filePath, content, encoding || 'utf8');
    return { ok: true, filePath: result.filePath, fileName: path.basename(result.filePath) };
  } catch (err) {
    return { ok: false, error: String(err.message || err) };
  }
});

ipcMain.handle('export:pdf', async (_evt, { html, defaultName, widthIn, heightIn, landscape }) => {
  let pdfWin = null;
  try {
    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'Export Print-Ready PDF',
      defaultPath: defaultName || 'Book.pdf',
      filters: [{ name: 'PDF Document (*.pdf)', extensions: ['pdf'] }]
    });
    if (result.canceled || !result.filePath) return { canceled: true };

    pdfWin = new BrowserWindow({
      show: false,
      webPreferences: {
        offscreen: false,
        contextIsolation: true
      }
    });

    const tmpHtml = path.join(app.getPath('temp'), `seotes-pdf-${Date.now()}.html`);
    fs.writeFileSync(tmpHtml, html, 'utf8');
    await pdfWin.loadFile(tmpHtml);

    await new Promise((r) => setTimeout(r, 350));

    const pdfData = await pdfWin.webContents.printToPDF({
      printBackground: true,
      preferCSSPageSize: true,
      pageSize: {
        width: Number(widthIn) || 8.27,
        height: Number(heightIn) || 11.69
      },
      landscape: !!landscape,
      margins: {
        top: 0,
        bottom: 0,
        left: 0,
        right: 0
      }
    });

    fs.writeFileSync(result.filePath, pdfData);
    try { fs.unlinkSync(tmpHtml); } catch {}
    pdfWin.destroy();
    pdfWin = null;

    shell.showItemInFolder(result.filePath);
    return { ok: true, filePath: result.filePath, fileName: path.basename(result.filePath) };
  } catch (err) {
    if (pdfWin && !pdfWin.isDestroyed()) pdfWin.destroy();
    return { ok: false, error: String(err.message || err) };
  }
});

ipcMain.handle('app:get-recent', () => loadRecentFiles());

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
