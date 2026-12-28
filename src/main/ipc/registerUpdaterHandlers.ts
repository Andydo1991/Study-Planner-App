import { IPC_CHANNELS } from '../../shared/constants/ipcChannels';
import {
  CheckUpdatesSchema,
  OpenReleasePageSchema,
  VoidInputSchema,
} from '../../shared/schemas/ipcSchemas';
import { ok } from '../../shared/types/common';
import type { RotatingLogger } from '../logger/rotatingLogger';
import type { UpdateManager } from '../updater/updateManager';
import { registerValidatedHandler } from './ipcHelpers';

export interface UpdaterHandlerDeps {
  updateManager: UpdateManager;
  logger: RotatingLogger;
}

export function registerUpdaterHandlers(deps: UpdaterHandlerDeps): void {
  const { updateManager, logger } = deps;

  registerValidatedHandler(IPC_CHANNELS.UPDATES_GET_STATUS, VoidInputSchema, logger, () => {
    return ok(updateManager.getStatus());
  });

  registerValidatedHandler(IPC_CHANNELS.UPDATES_CHECK, CheckUpdatesSchema, logger, async (input) => {
    const manual = Boolean(input?.manual ?? true);
    return ok(await updateManager.checkForUpdates(manual));
  });

  registerValidatedHandler(IPC_CHANNELS.UPDATES_DOWNLOAD, VoidInputSchema, logger, async () => {
    return ok(await updateManager.downloadUpdate());
  });

  registerValidatedHandler(IPC_CHANNELS.UPDATES_CANCEL_DOWNLOAD, VoidInputSchema, logger, () => {
    return ok(updateManager.cancelDownload());
  });

  registerValidatedHandler(IPC_CHANNELS.UPDATES_INSTALL, VoidInputSchema, logger, async () => {
    return updateManager.installDownloaded();
  });

  registerValidatedHandler(
    IPC_CHANNELS.UPDATES_OPEN_RELEASE_PAGE,
    OpenReleasePageSchema,
    logger,
    async (input) => {
      return updateManager.openReleasePage(input?.url);
    },
  );

  registerValidatedHandler(IPC_CHANNELS.UPDATES_REVEAL_DOWNLOADED, VoidInputSchema, logger, () => {
    return updateManager.revealDownloaded();
  });
}
