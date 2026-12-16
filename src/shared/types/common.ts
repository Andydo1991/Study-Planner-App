export type AppErrorCode =
  'VALIDATION_ERROR' | 'NOT_FOUND' | 'CONFLICT' | 'DB_CORRUPTED' | 'DB_ERROR' | 'INTERNAL_ERROR';

export interface AppError {
  code: AppErrorCode;
  messageKey: string;
  params?: Record<string, string | number>;
  details?: string[];
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: AppError };

export function ok<T>(data: T): Result<T> {
  return { ok: true, data };
}

export function err<T = never>(
  code: AppErrorCode,
  messageKey: string,
  params?: Record<string, string | number>,
  details?: string[],
): Result<T> {
  const error: AppError = { code, messageKey };
  if (params !== undefined) error.params = params;
  if (details !== undefined) error.details = details;
  return { ok: false, error };
}
