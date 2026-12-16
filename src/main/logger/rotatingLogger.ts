import { appendFileSync, existsSync, mkdirSync, renameSync, statSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';

export type LogLevel = 'info' | 'warn' | 'error';

export class RotatingLogger {
  private readonly maxBytes = 5 * 1024 * 1024;
  private readonly maxFiles = 3;
  private readonly logFilePath: string;

  constructor(private readonly logsDir: string) {
    mkdirSync(logsDir, { recursive: true });
    this.logFilePath = join(logsDir, 'app.log');
  }

  info(scope: string, message: string, meta?: Record<string, unknown>): void {
    this.write('info', scope, message, meta);
  }

  warn(scope: string, message: string, meta?: Record<string, unknown>): void {
    this.write('warn', scope, message, meta);
  }

  error(scope: string, message: string, meta?: Record<string, unknown>): void {
    this.write('error', scope, message, meta);
  }

  private write(
    level: LogLevel,
    scope: string,
    message: string,
    meta?: Record<string, unknown>,
  ): void {
    try {
      this.rotateIfNeeded();
      const line = JSON.stringify({
        timestamp: new Date().toISOString(),
        level,
        scope,
        message,
        ...(meta ? { meta } : {}),
      });
      appendFileSync(this.logFilePath, `${line}\n`, 'utf8');
    } catch {
      // Avoid crashing main process if disk logging fails
    }
  }

  private rotateIfNeeded(): void {
    if (!existsSync(this.logFilePath)) return;
    const size = statSync(this.logFilePath).size;
    if (size < this.maxBytes) return;

    const oldest = join(this.logsDir, `app.${this.maxFiles}.log`);
    if (existsSync(oldest)) unlinkSync(oldest);

    for (let i = this.maxFiles - 1; i >= 1; i--) {
      const src = join(this.logsDir, `app.${i}.log`);
      const dst = join(this.logsDir, `app.${i + 1}.log`);
      if (existsSync(src)) renameSync(src, dst);
    }
    renameSync(this.logFilePath, join(this.logsDir, 'app.1.log'));
  }
}
