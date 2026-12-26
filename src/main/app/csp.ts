import { app, session, type BrowserWindow } from 'electron';

export const STRICT_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' data: blob:",
  "font-src 'self'",
  "worker-src 'self' blob:",
  "connect-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

function buildDevCsp(devOrigin: string): string {
  const wsOrigin = devOrigin.replace(/^http/, 'ws');
  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "media-src 'self' data: blob:",
    "font-src 'self'",
    "worker-src 'self' blob:",
    `connect-src 'self' ${devOrigin} ${wsOrigin}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
}

export function installSecurityPolicies(): void {
  const ses = session.defaultSession;

  ses.webRequest.onHeadersReceived((details, callback) => {
    const devOrigin = !app.isPackaged ? process.env['ELECTRON_RENDERER_URL'] : undefined;
    const isAppResource =
      details.url.startsWith('file://') || Boolean(devOrigin && details.url.startsWith(devOrigin));
    if (!isAppResource) {
      callback(details.responseHeaders ? { responseHeaders: details.responseHeaders } : {});
      return;
    }
    const csp = devOrigin ? buildDevCsp(devOrigin) : STRICT_CSP;
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [csp],
      },
    });
  });

  // Defense-in-depth: block all outbound requests except local files and Vite dev server/HMR
  ses.webRequest.onBeforeRequest((details, callback) => {
    const url = details.url;
    const isLocalFile =
      url.startsWith('file://') ||
      url.startsWith('devtools://') ||
      url.startsWith('data:') ||
      url.startsWith('blob:');
    const devOrigin = !app.isPackaged ? process.env['ELECTRON_RENDERER_URL'] : undefined;
    const wsOrigin = devOrigin ? devOrigin.replace(/^http/, 'ws') : undefined;
    const isDevServer = Boolean(
      (devOrigin && url.startsWith(devOrigin)) || (wsOrigin && url.startsWith(wsOrigin)),
    );
    callback({ cancel: !(isLocalFile || isDevServer) });
  });
}

export function hardenWindowNavigation(win: BrowserWindow): void {
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event, targetUrl) => {
    const devOrigin = !app.isPackaged ? process.env['ELECTRON_RENDERER_URL'] : undefined;
    const allowed =
      targetUrl.startsWith('file://') || Boolean(devOrigin && targetUrl.startsWith(devOrigin));
    if (!allowed) {
      event.preventDefault();
    }
  });
}
