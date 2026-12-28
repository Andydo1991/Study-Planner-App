import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { app, Notification, systemPreferences } from 'electron';
import type { i18n as I18nInstance } from 'i18next';
import type { PlannedNotification } from '../../core/scheduler/computeDueNotifications';
import type { NotificationStatusDto } from '../../shared/types/api';
import type { AppScreen, FocusBlockedEventDto, FocusMode } from '../../shared/types/dto';
import type { RotatingLogger } from '../logger/rotatingLogger';

export interface NativeNotifierDeps {
  i18n: I18nInstance;
  logger: RotatingLogger;
  getSoundEnabled: () => boolean;
  getSnoozeMinutes: () => number;
  onNavigate: (route: AppScreen, entityId?: string) => void;
  onMarkDone: (reminderId: string, entityId?: string) => void;
  onSnooze: (reminderId: string, minutes: number) => void;
}

export function resolveIconPath(fileName: string): string {
  const packaged = join(process.resourcesPath, 'icons', fileName);
  if (app.isPackaged && existsSync(packaged)) {
    return packaged;
  }
  const appPathIcon = join(app.getAppPath(), 'build', 'icons', fileName);
  if (existsSync(appPathIcon)) {
    return appPathIcon;
  }
  return join(__dirname, '../../build/icons', fileName);
}

export class NativeNotifier {
  constructor(private readonly deps: NativeNotifierDeps) {}

  getStatus(hasTray: boolean): NotificationStatusDto {
    const supported = Notification.isSupported();
    let permissionStatus: NotificationStatusDto['permissionStatus'] = supported
      ? 'unknown'
      : 'denied';
    if (supported && process.platform === 'darwin') {
      // macOS provides getNotificationSettings on newer Electron or defaults to unknown/granted
      const sp = systemPreferences as unknown as {
        getNotificationSettings?: () => { authorizationStatus?: string };
      };
      const auth = sp.getNotificationSettings?.().authorizationStatus;
      if (auth === 'authorized') permissionStatus = 'granted';
      else if (auth === 'denied') permissionStatus = 'denied';
    } else if (supported) {
      permissionStatus = 'granted';
    }
    return { supported, permissionStatus, hasTray };
  }

  showPlanned(plan: PlannedNotification): boolean {
    if (!Notification.isSupported()) {
      return false;
    }
    const { t } = this.deps.i18n;
    const title = t(plan.titleKey, plan.bodyParams);
    const body = t(plan.bodyKey, plan.bodyParams);
    const iconFile = resolveIconPath('icon.png');
    const snoozeMins = this.deps.getSnoozeMinutes();
    const supportsActions =
      plan.kind === 'single' && (process.platform === 'darwin' || process.platform === 'linux');

    const notification = new Notification({
      title,
      body,
      silent: !this.deps.getSoundEnabled(),
      ...(existsSync(iconFile) ? { icon: iconFile } : {}),
      ...(supportsActions
        ? {
            actions: [
              { type: 'button', text: t('notifications:actions.markDone') },
              {
                type: 'button',
                text: t('notifications:actions.snooze', { minutes: snoozeMins }),
              },
            ],
          }
        : {}),
    });

    notification.on('click', () => {
      this.deps.onNavigate(plan.route, plan.entityId);
    });

    if (supportsActions && plan.reminderIds[0]) {
      const reminderId = plan.reminderIds[0];
      notification.on('action', (_event, index) => {
        if (index === 0) {
          this.deps.onMarkDone(reminderId, plan.entityId);
        } else if (index === 1) {
          this.deps.onSnooze(reminderId, snoozeMins);
        }
      });
    }

    notification.show();
    return true;
  }

  showFocusComplete(mode: FocusMode): void {
    if (!Notification.isSupported()) return;
    const { t } = this.deps.i18n;
    const isWork = mode === 'work';
    const title = t(
      isWork ? 'notifications:focus.workCompleteTitle' : 'notifications:focus.breakCompleteTitle',
    );
    const body = t(
      isWork ? 'notifications:focus.workCompleteBody' : 'notifications:focus.breakCompleteBody',
    );
    const n = new Notification({
      title,
      body,
      silent: !this.deps.getSoundEnabled(),
    });
    n.on('click', () => this.deps.onNavigate('focus'));
    n.show();
  }

  showFocusBlocked(event: FocusBlockedEventDto): void {
    if (!Notification.isSupported()) return;
    const { t } = this.deps.i18n;
    const iconFile = resolveIconPath('icon.png');
    const title = t('notifications:focus.blockedTitle');
    const body =
      event.kind === 'website'
        ? t('notifications:focus.blockedSiteBody', { target: event.target })
        : t('notifications:focus.blockedAppBody', { target: event.target });
    const n = new Notification({
      title,
      body,
      silent: true,
      ...(existsSync(iconFile) ? { icon: iconFile } : {}),
    });
    n.on('click', () => this.deps.onNavigate('focus'));
    n.show();
  }

  showUpdateAvailable(version: string, onOpenUpdates: () => void): void {
    if (!Notification.isSupported()) return;
    const { t } = this.deps.i18n;
    const iconFile = resolveIconPath('icon.png');
    const n = new Notification({
      title: t('notifications:update.availableTitle'),
      body: t('notifications:update.availableBody', { version }),
      silent: !this.deps.getSoundEnabled(),
      ...(existsSync(iconFile) ? { icon: iconFile } : {}),
    });
    n.on('click', () => onOpenUpdates());
    n.show();
  }

  sendTest(hasTray: boolean): { delivered: boolean; permissionStatus: string } {
    const status = this.getStatus(hasTray);
    if (!status.supported) {
      return { delivered: false, permissionStatus: status.permissionStatus };
    }
    try {
      const { t } = this.deps.i18n;
      const iconFile = resolveIconPath('icon.png');
      const n = new Notification({
        title: t('notifications:test.title'),
        body: t('notifications:test.body'),
        silent: !this.deps.getSoundEnabled(),
        ...(existsSync(iconFile) ? { icon: iconFile } : {}),
      });
      n.show();
      return { delivered: true, permissionStatus: status.permissionStatus };
    } catch (error) {
      this.deps.logger.error(
        'notifications',
        `Test notification failed: ${error instanceof Error ? error.message : String(error)}`,
      );
      return { delivered: false, permissionStatus: status.permissionStatus };
    }
  }
}
