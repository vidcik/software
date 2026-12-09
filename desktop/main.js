'use strict';
/* ELECTRA · aplicación de escritorio.
   Carga el mismo index.html que la versión web, dentro de una ventana endurecida:
   sin Node en la página, aislamiento de contexto, sandbox, sin red, sin ventanas nuevas y sin permisos. */
const { app, BrowserWindow, Menu, session, shell } = require('electron');
const path = require('path');

// El sandbox global solo se omite al probar como root en el contenedor de pruebas (nunca en la app empaquetada).
if (app.isPackaged || process.env.ELECTRA_TEST_NOSANDBOX !== '1') app.enableSandbox();
const lock = app.requestSingleInstanceLock();
if (!lock) app.quit();

const INDEX = path.join(__dirname, 'app', 'index.html');
let win;

function crear() {
  win = new BrowserWindow({
    width: 1360, height: 860, minWidth: 900, minHeight: 600, backgroundColor: '#0b1220', show: false, title: 'ELECTRA',
    webPreferences: {
      contextIsolation: true, nodeIntegration: false, nodeIntegrationInWorker: false, nodeIntegrationInSubFrames: false,
      sandbox: true, webSecurity: true, allowRunningInsecureContent: false, webviewTag: false, spellcheck: false,
      devTools: !app.isPackaged
    }
  });
  win.once('ready-to-show', () => win.show());
  win.loadFile(INDEX);
  // Nunca abrir ventanas nuevas ni navegar fuera de la aplicación.
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file://')) e.preventDefault(); });
  win.webContents.on('will-attach-webview', e => e.preventDefault());
}

app.whenReady().then(() => {
  const ses = session.defaultSession;
  // Sin permisos (cámara, ubicación, notificaciones…) y sin ninguna solicitud de red.
  ses.setPermissionRequestHandler((_wc, _perm, cb) => cb(false));
  ses.setPermissionCheckHandler(() => false);
  ses.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*', 'ftp://*/*'] }, (_d, cb) => cb({ cancel: true }));
  // Cabecera de política de contenido adicional a la del propio HTML.
  ses.webRequest.onHeadersReceived((d, cb) => cb({ responseHeaders: { ...d.responseHeaders, 'Content-Security-Policy': ["default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; base-uri 'none'; form-action 'none'"] } }));
  const plantilla = [
    { label: 'Archivo', submenu: [{ role: 'quit', label: 'Salir' }] },
    { label: 'Edición', submenu: [{ role: 'undo', label: 'Deshacer' }, { role: 'redo', label: 'Rehacer' }, { type: 'separator' }, { role: 'cut', label: 'Cortar' }, { role: 'copy', label: 'Copiar' }, { role: 'paste', label: 'Pegar' }, { role: 'selectAll', label: 'Seleccionar todo' }] },
    { label: 'Ver', submenu: [{ role: 'resetZoom', label: 'Tamaño normal' }, { role: 'zoomIn', label: 'Acercar' }, { role: 'zoomOut', label: 'Alejar' }, { role: 'togglefullscreen', label: 'Pantalla completa' }] }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(plantilla));
  crear();
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) crear(); });
});
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('web-contents-created', (_e, c) => { c.on('will-attach-webview', ev => ev.preventDefault()); });
