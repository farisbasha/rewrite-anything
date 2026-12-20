const { app, BrowserWindow, Menu } = require('electron');
const path = require('node:path');
app.whenReady().then(() => {
  if (process.env.SPIKE_MENU !== '1') Menu.setApplicationMenu(null);
  const w = new BrowserWindow({ width: 1280, height: 900, useContentSize: true, x: 0, y: 0, title: 'spike' });
  w.loadFile(path.join(__dirname, '..', 'page', 'index.html'));
});
app.on('window-all-closed', () => app.quit());
