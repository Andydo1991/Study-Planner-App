import type { CoreHandlerHooks } from './registerCoreHandlers';
import { registerCoreHandlers } from './registerCoreHandlers';
import { registerLibraryHandlers, type LibraryHandlerDeps } from './registerLibraryHandlers';
import type { SystemHandlerDeps } from './registerSystemHandlers';
import { registerSystemHandlers } from './registerSystemHandlers';

export function registerIpcHandlers(
  deps: SystemHandlerDeps,
  coreHooks: CoreHandlerHooks = {},
  libraryDeps?: LibraryHandlerDeps | undefined,
): void {
  if (deps.services) {
    registerCoreHandlers(deps.services, deps.logger, coreHooks);
  }
  if (libraryDeps) {
    registerLibraryHandlers(libraryDeps);
  }
  registerSystemHandlers(deps);
}
