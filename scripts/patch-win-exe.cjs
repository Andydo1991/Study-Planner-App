'use strict';

const fs = require('node:fs');
const { createRequire } = require('node:module');
const path = require('node:path');

function loadResEdit() {
  const ebReq = createRequire(require.resolve('electron-builder'));
  const abReq = createRequire(ebReq.resolve('app-builder-lib'));
  return abReq('resedit');
}

function parseVersionParts(versionStr) {
  const core = String(versionStr || '1.0.0').split('-')[0];
  const nums = core.split('.').map((part) => {
    const parsed = Number.parseInt(part, 10);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  });
  return [nums[0] ?? 1, nums[1] ?? 0, nums[2] ?? 0, nums[3] ?? 0];
}

/**
 * electron-builder afterPack hook.
 * Embeds the app icon and PE version metadata into Study Planner.exe even when
 * win.signAndEditExecutable is false (to avoid unsigned winCodeSign symlink errors).
 */
module.exports = async function afterPack(context) {
  if (context.electronPlatformName !== 'win32') {
    return;
  }

  // Skip custom resedit patching when Authenticode code signing is active so signatures stay valid.
  const winOptions = context.packager.platformSpecificBuildOptions;
  if (process.env.CSC_LINK || winOptions?.signAndEditExecutable === true) {
    console.log('patch-win-exe: skipping resedit patching because Windows signing is enabled.');
    return;
  }

  const appInfo = context.packager.appInfo;
  const exeName = `${appInfo.productFilename}.exe`;
  const exePath = path.join(context.appOutDir, exeName);
  const iconPath = path.resolve(__dirname, '..', 'build', 'icons', 'icon.ico');

  if (!fs.existsSync(exePath)) {
    throw new Error(`patch-win-exe: executable not found at ${exePath}`);
  }
  if (!fs.existsSync(iconPath)) {
    throw new Error(`patch-win-exe: icon not found at ${iconPath}`);
  }

  const ResEdit = loadResEdit();
  const exe = ResEdit.NtExecutable.from(fs.readFileSync(exePath), { ignoreCert: true });
  const res = ResEdit.NtExecutableResource.from(exe);

  // Embed all icon sizes from build/icons/icon.ico into the main icon group
  const iconFile = ResEdit.Data.IconFile.from(fs.readFileSync(iconPath));
  const groups = ResEdit.Resource.IconGroupEntry.fromEntries(res.entries);
  const iconGroupId = groups[0]?.id ?? 1;
  const iconLang = groups[0]?.lang ?? 1033;

  ResEdit.Resource.IconGroupEntry.replaceIconsForResource(
    res.entries,
    iconGroupId,
    iconLang,
    iconFile.icons.map((item) => item.data),
  );

  // Update PE VersionInfo strings so Windows displays Study Planner metadata
  const viList = ResEdit.Resource.VersionInfo.fromEntries(res.entries);
  if (viList.length > 0) {
    const vi = viList[0];
    const langObj = vi.getAllLanguagesForStringValues()[0] ?? { lang: 1033, codepage: 1200 };
    const [maj, min, pat, bld] = parseVersionParts(appInfo.version);

    vi.setFileVersion(maj, min, pat, bld, langObj.lang);
    vi.setProductVersion(maj, min, pat, bld, langObj.lang);

    const stringValues = {
      FileDescription: appInfo.description || appInfo.productName,
      ProductName: appInfo.productName,
      LegalCopyright: appInfo.copyright || '',
      InternalName: appInfo.productFilename,
      OriginalFilename: exeName,
    };
    if (appInfo.companyName) {
      stringValues.CompanyName = appInfo.companyName;
    }

    vi.setStringValues(langObj, stringValues);
    vi.outputToResourceEntries(res.entries);
  }

  res.outputResource(exe);
  fs.writeFileSync(exePath, Buffer.from(exe.generate()));
  console.log(`patch-win-exe: embedded icon and version metadata into ${exePath}`);
};
