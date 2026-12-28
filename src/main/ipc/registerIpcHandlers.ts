import type { CoreHandlerHooks } from './registerCoreHandlers';
import { registerCoreHandlers } from './registerCoreHandlers';
import { registerLibraryHandlers, type LibraryHandlerDeps } from './registerLibraryHandlers';
import type { SystemHandlerDeps } from './registerSystemHandlers';
import { registerSystemHandlers } from './registerSystemHandlers';
import { registerUpdaterHandlers, type UpdaterHandlerDeps } from './registerUpdaterHandlers';

export function registerIpcHandlers(
  deps: SystemHandlerDeps,
  coreHooks: CoreHandlerHooks = {},
  libraryDeps?: LibraryHandlerDeps | undefined,
  updaterDeps?: UpdaterHandlerDeps | undefined,
): void {
  if (deps.services) {
    registerCoreHandlers(deps.services, deps.logger, coreHooks);
  }
  if (libraryDeps) {
    registerLibraryHandlers(libraryDeps);
  }
  if (updaterDeps) {
    registerUpdaterHandlers(updaterDeps);
  }
  registerSystemHandlers(deps);
}
