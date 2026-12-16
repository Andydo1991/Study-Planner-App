import { ipcMain } from 'electron';
import type { ZodType, ZodTypeDef } from 'zod';
import { err, ok, type Result } from '../../shared/types/common';
import type { RotatingLogger } from '../logger/rotatingLogger';

export function validateIpcPayload<TOutput>(
  schema: ZodType<TOutput, ZodTypeDef, unknown>,
  raw: unknown,
): Result<TOutput> {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const details = parsed.error.issues.map(
      (issue) => `${issue.path.join('.') || 'root'}: ${issue.message}`,
    );
    return err('VALIDATION_ERROR', 'errors:validation.invalidInput', undefined, details);
  }
  return ok(parsed.data);
}

export function registerValidatedHandler<TInput, TResult>(
  channel: string,
  schema: ZodType<TInput, ZodTypeDef, unknown>,
  logger: RotatingLogger,
  handler: (input: TInput) => Promise<Result<TResult>> | Result<TResult>,
): void {
  ipcMain.removeHandler(channel);
  ipcMain.handle(channel, async (_event, rawPayload: unknown) => {
    const validated = validateIpcPayload(schema, rawPayload);
    if (!validated.ok) {
      logger.warn('ipc', `Validation failed on ${channel}`, { details: validated.error.details });
      return validated;
    }
    try {
      return await handler(validated.data);
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      logger.error('ipc', `Unhandled error on ${channel}: ${msg}`);
      return err('INTERNAL_ERROR', 'errors:common.internalError');
    }
  });
}
