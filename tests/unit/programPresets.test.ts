import { describe, expect, it } from 'vitest';
import {
  getBundledPreset,
  listBundledPresets,
  resolveProgramPreset,
  validateCustomProgramJson,
} from '../../src/core/programs/programRegistry';
import { ProgramPresetSchema } from '../../src/shared/types/programs';

describe('programRegistry and bundled presets', () => {
  it('validates all bundled Tier 1 and Tier 2 presets against ProgramPresetSchema', () => {
    const presets = listBundledPresets();
    expect(presets.length).toBeGreaterThanOrEqual(18);
    for (const preset of presets) {
      expect(() => ProgramPresetSchema.parse(preset)).not.toThrow();
      expect(preset.gradeScales.some((s) => s.id === preset.defaultScaleId)).toBe(true);
    }

    // Verify expected picker order for top Tier 1 entries
    const first12 = presets.slice(0, 12).map((p) => p.id);
    expect(first12).toEqual([
      'vn-thpt',
      'cn-gaokao',
      'ib-dp',
      'uk-gcse',
      'uk-alevel',
      'cambridge-igcse',
      'cambridge-ial',
      'edexcel-igcse',
      'edexcel-ial',
      'uk-aqa-ocr',
      'us-highschool',
      'custom',
    ]);
  });

  it('resolves extends inheritance for exam boards and catches cycles', () => {
    const caieIal = getBundledPreset('cambridge-ial');
    const ukAlevel = getBundledPreset('uk-alevel');
    expect(caieIal).not.toBeNull();
    expect(ukAlevel).not.toBeNull();
    expect(caieIal?.gradeScales[0]?.id).toBe('alevel-a-e');
    expect(caieIal?.stages.map((s) => s.id)).toEqual(['as-level', 'a2-level']);

    const edexcelIgcse = getBundledPreset('edexcel-igcse');
    expect(edexcelIgcse?.gradeScales[0]?.id).toBe('gcse-9-1');

    // Cycle detection
    const rawMap = new Map<string, unknown>([
      ['a', { id: 'a', extends: 'b' }],
      ['b', { id: 'b', extends: 'a' }],
    ]);
    expect(() => resolveProgramPreset(rawMap.get('a'), rawMap)).toThrow(/Circular/);
  });

  it('validates custom program JSON overlays and full definitions cleanly', () => {
    const validOverlay = JSON.stringify({
      id: 'my-custom-vn',
      extends: 'vn-thpt',
      shortName: 'My VN',
      verified: false,
    });
    const okRes = validateCustomProgramJson(validOverlay);
    expect(okRes.ok).toBe(true);
    if (okRes.ok) {
      expect(okRes.data.shortName).toBe('My VN');
      expect(okRes.data.gradeScales[0]?.max).toBe(10);
    }

    const badJson = validateCustomProgramJson('{not valid json');
    expect(badJson.ok).toBe(false);

    const missingParent = validateCustomProgramJson(
      JSON.stringify({ id: 'broken', extends: 'non-existent-preset' }),
    );
    expect(missingParent.ok).toBe(false);
  });
});
