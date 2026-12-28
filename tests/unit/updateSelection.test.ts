import { describe, expect, it } from 'vitest';
import {
  compareSemver,
  findChecksumAssetUrl,
  isNewerVersion,
  parseSemver,
  parseSha256Sums,
  selectAssetForPlatform,
  selectBestRelease,
  type RawGithubAsset,
  type RawGithubRelease,
} from '../../src/core/updates/releaseSelection';

const SAMPLE_ASSETS: RawGithubAsset[] = [
  {
    name: 'Study-Planner-1.4.0-win-x64.exe',
    browser_download_url: 'https://github.com/Andydo1991/Study-Planner-App/releases/download/v1.4.0/Study-Planner-1.4.0-win-x64.exe',
    size: 95_000_000,
  },
  {
    name: 'Study-Planner-1.4.0-win-x64.zip',
    browser_download_url: 'https://github.com/Andydo1991/Study-Planner-App/releases/download/v1.4.0/Study-Planner-1.4.0-win-x64.zip',
    size: 110_000_000,
  },
  {
    name: 'Study-Planner-1.4.0-win-arm64.exe',
    browser_download_url: 'https://github.com/Andydo1991/Study-Planner-App/releases/download/v1.4.0/Study-Planner-1.4.0-win-arm64.exe',
    size: 92_000_000,
  },
  {
    name: 'Study-Planner-1.4.0-mac-universal.dmg',
    browser_download_url: 'https://github.com/Andydo1991/Study-Planner-App/releases/download/v1.4.0/Study-Planner-1.4.0-mac-universal.dmg',
    size: 160_000_000,
  },
  {
    name: 'Study-Planner-1.4.0-mac-arm64.dmg',
    browser_download_url: 'https://github.com/Andydo1991/Study-Planner-App/releases/download/v1.4.0/Study-Planner-1.4.0-mac-arm64.dmg',
    size: 98_000_000,
  },
  {
    name: 'study-planner-1.4.0-linux-x64.deb',
    browser_download_url: 'https://github.com/Andydo1991/Study-Planner-App/releases/download/v1.4.0/study-planner-1.4.0-linux-x64.deb',
    size: 88_000_000,
  },
  {
    name: 'study-planner-1.4.0-linux-x64.rpm',
    browser_download_url: 'https://github.com/Andydo1991/Study-Planner-App/releases/download/v1.4.0/study-planner-1.4.0-linux-x64.rpm',
    size: 89_000_000,
  },
  {
    name: 'study-planner-1.4.0-linux-arm64.deb',
    browser_download_url: 'https://github.com/Andydo1991/Study-Planner-App/releases/download/v1.4.0/study-planner-1.4.0-linux-arm64.deb',
    size: 86_000_000,
  },
  {
    name: 'SHA256SUMS.txt',
    browser_download_url: 'https://github.com/Andydo1991/Study-Planner-App/releases/download/v1.4.0/SHA256SUMS.txt',
    size: 1024,
  },
];

describe('releaseSelection pure update logic', () => {
  it('parses and compares SemVer 2.0.0 versions accurately', () => {
    expect(parseSemver('v1.3.1-rc.2')).toEqual({
      major: 1,
      minor: 3,
      patch: 1,
      prerelease: ['rc', '2'],
    });
    expect(parseSemver('not-a-version')).toBeNull();

    expect(compareSemver('1.3.1', '1.3.1-rc.2')).toBeGreaterThan(0);
    expect(compareSemver('1.3.1-rc.10', '1.3.1-rc.2')).toBeGreaterThan(0);
    expect(compareSemver('v1.4.0', '1.3.9')).toBeGreaterThan(0);
    expect(compareSemver('1.3.1-alpha.1', '1.3.1-beta.1')).toBeLessThan(0);
    expect(compareSemver('1.4.0+build.12', 'v1.4.0')).toBe(0);

    expect(isNewerVersion('v1.4.0', '1.3.1-rc.2')).toBe(true);
    expect(isNewerVersion('1.3.1', '1.3.1-rc.2')).toBe(true);
    expect(isNewerVersion('1.3.1-rc.2', '1.3.1-rc.2')).toBe(false);
    expect(isNewerVersion('1.2.9', '1.3.0')).toBe(false);
  });

  it('filters drafts and prereleases according to policy', () => {
    const releases: RawGithubRelease[] = [
      {
        tag_name: 'v2.0.0',
        draft: true,
        prerelease: false,
        html_url: 'https://github.com/Andydo1991/Study-Planner-App/releases/tag/v2.0.0',
        assets: SAMPLE_ASSETS,
      },
      {
        tag_name: 'v1.5.0-beta.1',
        draft: false,
        prerelease: true,
        name: '1.5.0 Beta 1',
        body: 'Beta features',
        html_url: 'https://github.com/Andydo1991/Study-Planner-App/releases/tag/v1.5.0-beta.1',
        assets: SAMPLE_ASSETS,
      },
      {
        tag_name: 'v1.4.0',
        draft: false,
        prerelease: false,
        name: '1.4.0 Stable',
        body: 'Stable release notes',
        html_url: 'https://github.com/Andydo1991/Study-Planner-App/releases/tag/v1.4.0',
        assets: SAMPLE_ASSETS,
      },
    ];

    const stableOnly = selectBestRelease(releases, '1.3.1-rc.2', {
      includePrereleases: false,
      platform: 'win32',
      arch: 'x64',
    });
    expect(stableOnly?.version).toBe('1.4.0');
    expect(stableOnly?.prerelease).toBe(false);
    expect(stableOnly?.asset?.name).toBe('Study-Planner-1.4.0-win-x64.exe');
    expect(stableOnly?.checksumUrl).toContain('SHA256SUMS.txt');

    const withPre = selectBestRelease(releases, '1.3.1-rc.2', {
      includePrereleases: true,
      platform: 'win32',
      arch: 'x64',
    });
    expect(withPre?.version).toBe('1.5.0-beta.1');
    expect(withPre?.prerelease).toBe(true);

    const upToDate = selectBestRelease(releases, '1.4.0', {
      includePrereleases: false,
      platform: 'win32',
      arch: 'x64',
    });
    expect(upToDate).toBeNull();
  });

  it('selects best platform/arch assets with sensible fallbacks', () => {
    expect(selectAssetForPlatform(SAMPLE_ASSETS, 'win32', 'x64')?.name).toBe(
      'Study-Planner-1.4.0-win-x64.exe',
    );
    expect(selectAssetForPlatform(SAMPLE_ASSETS, 'win32', 'arm64')?.name).toBe(
      'Study-Planner-1.4.0-win-arm64.exe',
    );
    expect(selectAssetForPlatform(SAMPLE_ASSETS, 'darwin', 'arm64')?.name).toBe(
      'Study-Planner-1.4.0-mac-arm64.dmg',
    );
    // x64 Mac falls back to universal .dmg when mac-x64.dmg is absent
    expect(selectAssetForPlatform(SAMPLE_ASSETS, 'darwin', 'x64')?.name).toBe(
      'Study-Planner-1.4.0-mac-universal.dmg',
    );
    expect(selectAssetForPlatform(SAMPLE_ASSETS, 'linux', 'x64', 'deb')?.name).toBe(
      'study-planner-1.4.0-linux-x64.deb',
    );
    expect(selectAssetForPlatform(SAMPLE_ASSETS, 'linux', 'x64', 'rpm')?.name).toBe(
      'study-planner-1.4.0-linux-x64.rpm',
    );
    // arm64 Linux falls back to .deb when .rpm is absent
    expect(selectAssetForPlatform(SAMPLE_ASSETS, 'linux', 'arm64', 'rpm')?.name).toBe(
      'study-planner-1.4.0-linux-arm64.deb',
    );

    // Real electron-builder Debian/RPM artifact names (amd64, x86_64, aarch64)
    const distroLinuxAssets: RawGithubAsset[] = [
      {
        name: 'study-planner-1.4.0-linux-amd64.deb',
        browser_download_url: 'https://github.com/Andydo1991/Study-Planner-App/releases/download/v1.4.0/study-planner-1.4.0-linux-amd64.deb',
        size: 120_000_000,
      },
      {
        name: 'study-planner-1.4.0-linux-x86_64.rpm',
        browser_download_url: 'https://github.com/Andydo1991/Study-Planner-App/releases/download/v1.4.0/study-planner-1.4.0-linux-x86_64.rpm',
        size: 100_000_000,
      },
      {
        name: 'study-planner-1.4.0-linux-arm64.deb',
        browser_download_url: 'https://github.com/Andydo1991/Study-Planner-App/releases/download/v1.4.0/study-planner-1.4.0-linux-arm64.deb',
        size: 115_000_000,
      },
      {
        name: 'study-planner-1.4.0-linux-aarch64.rpm',
        browser_download_url: 'https://github.com/Andydo1991/Study-Planner-App/releases/download/v1.4.0/study-planner-1.4.0-linux-aarch64.rpm',
        size: 92_000_000,
      },
    ];
    expect(selectAssetForPlatform(distroLinuxAssets, 'linux', 'x64', 'deb')?.name).toBe(
      'study-planner-1.4.0-linux-amd64.deb',
    );
    expect(selectAssetForPlatform(distroLinuxAssets, 'linux', 'x64', 'rpm')?.name).toBe(
      'study-planner-1.4.0-linux-x86_64.rpm',
    );
    expect(selectAssetForPlatform(distroLinuxAssets, 'linux', 'arm64', 'deb')?.name).toBe(
      'study-planner-1.4.0-linux-arm64.deb',
    );
    expect(selectAssetForPlatform(distroLinuxAssets, 'linux', 'arm64', 'rpm')?.name).toBe(
      'study-planner-1.4.0-linux-aarch64.rpm',
    );
  });

  it('finds checksum asset URL and parses SHA256SUMS.txt lines', () => {
    expect(findChecksumAssetUrl(SAMPLE_ASSETS)).toContain('SHA256SUMS.txt');

    const hashA = 'a'.repeat(64);
    const hashB = 'B'.repeat(64);
    const parsed = parseSha256Sums(
      [
        '# generated checksums',
        `${hashA}  Study-Planner-1.4.0-win-x64.exe`,
        `${hashB} *release-assets/Study-Planner-1.4.0-mac-arm64.dmg`,
        'invalid line',
      ].join('\n'),
    );
    expect(parsed).toEqual({
      'Study-Planner-1.4.0-win-x64.exe': hashA,
      'Study-Planner-1.4.0-mac-arm64.dmg': hashB.toLowerCase(),
    });
  });
});
