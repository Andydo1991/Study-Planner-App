import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { BrowserWindow, nativeTheme, screen } from 'electron';
import { hardenWindowNavigation } from './csp';

interface WindowState {
  width: number;
  height: number;
  x?: number;
  y?: number;
  isMaximized?: boolean;
}

const DEFAULT_WINDOW_STATE: WindowState = {
  width: 1180,
  height: 780,
};

function loadWindowState(statePath: string): WindowState {
  try {
    if (!existsSync(statePath)) return DEFAULT_WINDOW_STATE;
    const raw = JSON.parse(readFileSync(statePath, 'utf8')) as Partial<WindowState>;
    const width = typeof raw.width === 'number' && raw.width >= 680 ? raw.width : 1180;
    const height = typeof raw.height === 'number' && raw.height >= 480 ? raw.height : 780;
    const state: WindowState = { width, height };
    if (typeof raw.x === 'number' && typeof raw.y === 'number') {
      const displays = screen.getAllDisplays();
      const visibleOnAny = displays.some(
        (d) =>
          raw.x! >= d.bounds.x - 100 &&
          raw.x! < d.bounds.x + d.bounds.width &&
          raw.y! >= d.bounds.y - 100 &&
          raw.y! < d.bounds.y + d.bounds.height,
      );
      if (visibleOnAny) {
        state.x = raw.x;
        state.y = raw.y;
      }
    }
    if (typeof raw.isMaximized === 'boolean') {
      state.isMaximized = raw.isMaximized;
    }
    return state;
  } catch {
    return DEFAULT_WINDOW_STATE;
  }
}

function saveWindowState(statePath: string, win: BrowserWindow): void {
  try {
    const isMaximized = win.isMaximized();
    const bounds = isMaximized ? win.getNormalBounds() : win.getBounds();
    const payload: WindowState = {
      width: bounds.width,
      height: bounds.height,
      x: bounds.x,
      y: bounds.y,
      isMaximized,
    };
    writeFileSync(statePath, JSON.stringify(payload), 'utf8');
  } catch {
    // Ignore persistence error on shutdown
  }
}

export function getTitleBarOverlay(isDark: boolean): Electron.TitleBarOverlayOptions {
  return isDark
    ? { color: '#00000000', symbolColor: '#f2efe8', height: 36 }
    : { color: '#00000000', symbolColor: '#1e1b16', height: 36 };
}

export function applyWindowTitleBarTheme(
  win: BrowserWindow | null,
  theme: 'light' | 'dark' | 'system',
): void {
  if (!win || win.isDestroyed() || process.platform === 'darwin') return;
  if (typeof win.setTitleBarOverlay !== 'function') return;
  const isDark = theme === 'dark' || (theme === 'system' && nativeTheme.shouldUseDarkColors);
  try {
    win.setTitleBarOverlay(getTitleBarOverlay(isDark));
  } catch {
    // Ignore on window types/platforms without overlay support
  }
}

export interface CreateMainWindowOptions {
  userDataPath: string;
  startMinimized: boolean;
  backgroundColor: string;
  isDark?: boolean | undefined;
  additionalArguments: string[];
  iconPath?: string;
  onCloseAttempt: (event: Electron.Event, win: BrowserWindow) => void;
}

export function createMainWindow(opts: CreateMainWindowOptions): BrowserWindow {
  const statePath = join(opts.userDataPath, 'window-state.json');
  const state = loadWindowState(statePath);

  const isMac = process.platform === 'darwin';
  const win = new BrowserWindow({
    width: state.width,
    height: state.height,
    ...(state.x !== undefined && state.y !== undefined ? { x: state.x, y: state.y } : {}),
    minWidth: 760,
    minHeight: 540,
    show: false,
    autoHideMenuBar: true,
    ...(isMac
      ? {
          titleBarStyle: 'hiddenInset' as const,
          trafficLightPosition: { x: 14, y: 10 },
        }
      : {
          titleBarStyle: 'hidden' as const,
          titleBarOverlay: getTitleBarOverlay(Boolean(opts.isDark)),
        }),
    backgroundColor: opts.backgroundColor,
    title: 'Study Planner',
    ...(opts.iconPath && existsSync(opts.iconPath) ? { icon: opts.iconPath } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      additionalArguments: opts.additionalArguments,
    },
  });
  if (!isMac) {
    win.setMenuBarVisibility(false);
  }

  win.once('ready-to-show', () => {
    if (!opts.startMinimized) {
      if (state.isMaximized) {
        win.maximize();
      }
      win.show();
    }
  });

  hardenWindowNavigation(win);

  const persist = () => saveWindowState(statePath, win);
  win.on('resized', persist);
  win.on('moved', persist);
  win.on('close', (e) => {
    persist();
    opts.onCloseAttempt(e, win);
  });

  if (process.env['ELECTRON_RENDERER_URL']) {
    void win.loadURL(process.env['ELECTRON_RENDERER_URL']);
  } else {
    void win.loadFile(join(__dirname, '../renderer/index.html'));
  }

  return win;
}
