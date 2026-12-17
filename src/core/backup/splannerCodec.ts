import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto';
import { gunzipSync, gzipSync } from 'node:zlib';

const MAGIC = Buffer.from('SPLNR001', 'ascii'); // 8 bytes
const FORMAT_VERSION = 1;
const FLAG_NONE = 0x00;
const FLAG_PASSWORD_PROTECTED = 0x01;

const SALT_LEN = 16;
const IV_LEN = 12;
const TAG_LEN = 16;
const AAD_END = MAGIC.length + 2 + SALT_LEN + IV_LEN; // 8 + 2 + 16 + 12 = 38
const HEADER_LEN = AAD_END + TAG_LEN; // 38 + 16 = 54

// Domain-separated internal key base for automatic app-level encryption (offline)
const APP_DOMAIN_KEY = 'study-planner.splanner.v1::offline-archive-domain-key';
const SCRYPT_OPTS = { N: 16384, r: 8, p: 1 } as const;

export interface SplannerHeaderInfo {
  valid: boolean;
  version?: number;
  passwordProtected?: boolean;
}

export type DecodeSplannerResult =
  | { ok: true; data: unknown }
  | {
      ok: false;
      reason: 'INVALID_FORMAT' | 'UNSUPPORTED_VERSION' | 'PASSWORD_REQUIRED' | 'WRONG_PASSWORD';
    };

function deriveKey(salt: Buffer, password?: string): Buffer {
  const keyMaterial =
    password && password.length > 0 ? `${APP_DOMAIN_KEY}::pwd::${password}` : APP_DOMAIN_KEY;
  return scryptSync(keyMaterial, salt, 32, SCRYPT_OPTS);
}

export function isSplannerBuffer(buf: Buffer): boolean {
  return buf.length >= MAGIC.length && buf.subarray(0, MAGIC.length).equals(MAGIC);
}

export function inspectSplannerHeader(buf: Buffer): SplannerHeaderInfo {
  if (!isSplannerBuffer(buf) || buf.length < HEADER_LEN) {
    return { valid: false };
  }
  const version = buf.readUInt8(8);
  const flags = buf.readUInt8(9);
  if ((flags & ~FLAG_PASSWORD_PROTECTED) !== 0) {
    return { valid: false, version };
  }
  return {
    valid: true,
    version,
    passwordProtected: (flags & FLAG_PASSWORD_PROTECTED) !== 0,
  };
}

export function encodeSplannerArchive(payload: unknown, password?: string): Buffer {
  const hasPassword = Boolean(password && password.length > 0);
  const flags = hasPassword ? FLAG_PASSWORD_PROTECTED : FLAG_NONE;
  const salt = randomBytes(SALT_LEN);
  const iv = randomBytes(IV_LEN);

  const headerPrefix = Buffer.alloc(AAD_END);
  MAGIC.copy(headerPrefix, 0);
  headerPrefix.writeUInt8(FORMAT_VERSION, 8);
  headerPrefix.writeUInt8(flags, 9);
  salt.copy(headerPrefix, 10);
  iv.copy(headerPrefix, 26);

  const jsonBytes = Buffer.from(JSON.stringify(payload), 'utf8');
  const compressed = gzipSync(jsonBytes, { level: 9 });

  const key = deriveKey(salt, hasPassword ? password : undefined);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(headerPrefix);
  const encrypted = Buffer.concat([cipher.update(compressed), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return Buffer.concat([headerPrefix, authTag, encrypted]);
}

export function decodeSplannerArchive(buf: Buffer, password?: string): DecodeSplannerResult {
  const info = inspectSplannerHeader(buf);
  if (!info.valid) {
    return { ok: false, reason: 'INVALID_FORMAT' };
  }
  if (info.version !== FORMAT_VERSION) {
    return { ok: false, reason: 'UNSUPPORTED_VERSION' };
  }
  if (info.passwordProtected && (!password || password.length === 0)) {
    return { ok: false, reason: 'PASSWORD_REQUIRED' };
  }

  const aad = buf.subarray(0, AAD_END);
  const salt = buf.subarray(10, 26);
  const iv = buf.subarray(26, 38);
  const authTag = buf.subarray(38, HEADER_LEN);
  const ciphertext = buf.subarray(HEADER_LEN);

  let compressed: Buffer;
  try {
    const key = deriveKey(salt, info.passwordProtected ? password : undefined);
    const decipher = createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAAD(aad);
    decipher.setAuthTag(authTag);
    compressed = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  } catch {
    return {
      ok: false,
      reason: info.passwordProtected ? 'WRONG_PASSWORD' : 'INVALID_FORMAT',
    };
  }

  try {
    const plain = gunzipSync(compressed).toString('utf8');
    return { ok: true, data: JSON.parse(plain) as unknown };
  } catch {
    return { ok: false, reason: 'INVALID_FORMAT' };
  }
}
