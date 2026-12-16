import { app, type BrowserWindow } from 'electron';

export function acquireSingleInstanceLock(getMainWindow: () => BrowserWindow | null): boolean {
  const gotLock = app.requestSingleInstanceLock();
  if (!gotLock) {
    app.quit();
    return false;
  }

  app.on('second-instance', () => {
    const win = getMainWindow();
    if (win) {
      if (win.isMinimized()) {
        win.restore();
      }
      if (!win.isVisible()) {
        win.show();
      }
      win.focus();
    }
  });

  return true;
}
