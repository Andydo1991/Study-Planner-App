import { describe, expect, it } from 'vitest';
import {
  decodeSplannerArchive,
  encodeSplannerArchive,
  inspectSplannerHeader,
  isSplannerBuffer,
} from '../../src/core/backup/splannerCodec';

describe('splannerCodec encrypted .splanner format', () => {
  const samplePayload = {
    schemaVersion: 3,
    exportedAt: '2026-12-17T02:00:00.000Z',
    secretMarker: 'SECRET_STUDY_PLANNER_DATA_MARKER',
    items: [1, 2, 3],
  };

  it('encodes with SPLNR001 header, hides plaintext, uses unique salt/IV, and round-trips automatically', () => {
    const bufA = encodeSplannerArchive(samplePayload);
    const bufB = encodeSplannerArchive(samplePayload);

    expect(isSplannerBuffer(bufA)).toBe(true);
    expect(bufA.subarray(0, 8).toString('ascii')).toBe('SPLNR001');
    expect(inspectSplannerHeader(bufA)).toEqual({
      valid: true,
      version: 1,
      passwordProtected: false,
    });

    // Plaintext JSON strings must NOT appear in ciphertext
    expect(bufA.toString('utf8')).not.toContain('SECRET_STUDY_PLANNER_DATA_MARKER');
    expect(bufA.toString('utf8')).not.toContain('schemaVersion');

    // Fresh salt & IV mean two exports produce different bytes
    expect(bufA.equals(bufB)).toBe(false);

    const decoded = decodeSplannerArchive(bufA);
    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.data).toEqual(samplePayload);
    }
  });

  it('supports optional password protection and rejects missing or wrong passwords', () => {
    const encrypted = encodeSplannerArchive(samplePayload, 'MySecret!123');
    expect(inspectSplannerHeader(encrypted)).toEqual({
      valid: true,
      version: 1,
      passwordProtected: true,
    });

    const missingPwd = decodeSplannerArchive(encrypted);
    expect(missingPwd).toEqual({ ok: false, reason: 'PASSWORD_REQUIRED' });

    const wrongPwd = decodeSplannerArchive(encrypted, 'WrongPassword');
    expect(wrongPwd).toEqual({ ok: false, reason: 'WRONG_PASSWORD' });

    const rightPwd = decodeSplannerArchive(encrypted, 'MySecret!123');
    expect(rightPwd.ok).toBe(true);
    if (rightPwd.ok) {
      expect(rightPwd.data).toEqual(samplePayload);
    }
  });

  it('rejects tampered archives, unsupported versions, and non-splanner garbage', () => {
    expect(decodeSplannerArchive(Buffer.from('{"plain":"json"}'))).toEqual({
      ok: false,
      reason: 'INVALID_FORMAT',
    });

    const autoEncrypted = encodeSplannerArchive(samplePayload);
    const badVersion = Buffer.from(autoEncrypted);
    badVersion.writeUInt8(99, 8);
    expect(decodeSplannerArchive(badVersion)).toEqual({
      ok: false,
      reason: 'UNSUPPORTED_VERSION',
    });

    const tamperedBody = Buffer.from(autoEncrypted);
    tamperedBody[tamperedBody.length - 1]! ^= 0xff;
    expect(decodeSplannerArchive(tamperedBody)).toEqual({
      ok: false,
      reason: 'INVALID_FORMAT',
    });

    const pwdEncrypted = encodeSplannerArchive(samplePayload, 'pass');
    const tamperedHeader = Buffer.from(pwdEncrypted);
    tamperedHeader[15]! ^= 0xff;
    expect(decodeSplannerArchive(tamperedHeader, 'pass')).toEqual({
      ok: false,
      reason: 'WRONG_PASSWORD',
    });
  });
});
