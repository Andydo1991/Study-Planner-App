import type { CoreHandlerHooks } from './registerCoreHandlers';
import { registerCoreHandlers } from './registerCoreHandlers';
import type { SystemHandlerDeps } from './registerSystemHandlers';
import { registerSystemHandlers } from './registerSystemHandlers';

export function registerIpcHandlers(
  deps: SystemHandlerDeps,
  coreHooks: CoreHandlerHooks = {},
): void {
  if (deps.services) {
    registerCoreHandlers(deps.services, deps.logger, coreHooks);
  }
  registerSystemHandlers(deps);
}
