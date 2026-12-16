import { session, type BrowserWindow } from 'electron';

export const STRICT_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

export function installSecurityPolicies(): void {
  const ses = session.defaultSession;

  ses.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [STRICT_CSP],
      },
    });
  });

  // Defense-in-depth: block all outbound http/https/ws requests except local electron-vite dev server
  ses.webRequest.onBeforeRequest((details, callback) => {
    const url = details.url;
    const isLocalFile =
      url.startsWith('file://') || url.startsWith('devtools://') || url.startsWith('data:');
    const devOrigin = process.env['ELECTRON_RENDERER_URL'];
    const isDevServer = Boolean(devOrigin && url.startsWith(devOrigin));
    callback({ cancel: !(isLocalFile || isDevServer) });
  });
}

export function hardenWindowNavigation(win: BrowserWindow): void {
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event, targetUrl) => {
    const devOrigin = process.env['ELECTRON_RENDERER_URL'];
    const allowed =
      targetUrl.startsWith('file://') || Boolean(devOrigin && targetUrl.startsWith(devOrigin));
    if (!allowed) {
      event.preventDefault();
    }
  });
}
