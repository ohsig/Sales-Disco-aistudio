import { describe, it, expect } from 'vitest';
import { PRESET_ICPS, PresetICP } from '../../services/presets';
import { ICPConfig } from '../../types';

describe('ICP Presets Configuration', () => {
  describe('Presets Array', () => {
    it('exports PRESET_ICPS as a non-empty array', () => {
      expect(PRESET_ICPS).toBeDefined();
      expect(Array.isArray(PRESET_ICPS)).toBe(true);
      expect(PRESET_ICPS.length).toBeGreaterThan(0);
    });

    it('contains at least 10 preset ICPs', () => {
      expect(PRESET_ICPS.length).toBeGreaterThanOrEqual(10);
    });
  });

  describe('Preset Structure Validation', () => {
    it.each(PRESET_ICPS)('preset "$name" has valid structure', (preset: PresetICP) => {
      // Top-level preset properties
      expect(preset).toHaveProperty('name');
      expect(preset).toHaveProperty('config');
      expect(typeof preset.name).toBe('string');
      expect(preset.name.length).toBeGreaterThan(0);
    });

    it.each(PRESET_ICPS)('preset "$name" config has all required ICPConfig fields', (preset: PresetICP) => {
      const config: ICPConfig = preset.config;

      // Required string fields - must exist and be non-empty
      const requiredStringFields: (keyof ICPConfig)[] = [
        'name',
        'role',
        'companyType',
        'industry',
        'painPoints',
        'tone',
        'voice',
      ];

      requiredStringFields.forEach((field) => {
        expect(config[field]).toBeDefined();
        expect(typeof config[field]).toBe('string');
        expect((config[field] as string).trim().length).toBeGreaterThan(0);
      });
    });

    it.each(PRESET_ICPS)('preset "$name" has valid voice option', (preset: PresetICP) => {
      const validVoices = ['Puck', 'Charon', 'Kore', 'Zephyr', 'Fenrir'];
      expect(validVoices).toContain(preset.config.voice);
    });

    it.each(PRESET_ICPS)('preset "$name" has valid accent if specified', (preset: PresetICP) => {
      const validAccents = [
        'Standard / Neutral',
        'Indian',
        'British (RP)',
        'American (New York)',
        'American (Southern)',
        'American (Texas)',
        'Australian',
        'French Canadian',
        'German',
        'Spanish',
      ];

      if (preset.config.accent) {
        expect(validAccents).toContain(preset.config.accent);
      }
    });
  });

  describe('Optional Fields Validation', () => {
    it.each(PRESET_ICPS)('preset "$name" lexicon is array of strings if present', (preset: PresetICP) => {
      if (preset.config.lexicon) {
        expect(Array.isArray(preset.config.lexicon)).toBe(true);
        preset.config.lexicon.forEach((item) => {
          expect(typeof item).toBe('string');
          expect(item.trim().length).toBeGreaterThan(0);
        });
      }
    });

    it.each(PRESET_ICPS)('preset "$name" objectionLibrary is array of strings if present', (preset: PresetICP) => {
      if (preset.config.objectionLibrary) {
        expect(Array.isArray(preset.config.objectionLibrary)).toBe(true);
        preset.config.objectionLibrary.forEach((item) => {
          expect(typeof item).toBe('string');
          expect(item.trim().length).toBeGreaterThan(0);
        });
      }
    });

    it.each(PRESET_ICPS)('preset "$name" successPath is non-empty string if present', (preset: PresetICP) => {
      if (preset.config.successPath) {
        expect(typeof preset.config.successPath).toBe('string');
        expect(preset.config.successPath.trim().length).toBeGreaterThan(0);
      }
    });
  });

  describe('Data Quality', () => {
    it('all preset names are unique', () => {
      const names = PRESET_ICPS.map((p) => p.name);
      const uniqueNames = new Set(names);
      expect(uniqueNames.size).toBe(names.length);
    });

    it('all ICP persona names are unique', () => {
      const personaNames = PRESET_ICPS.map((p) => p.config.name);
      const uniquePersonaNames = new Set(personaNames);
      expect(uniquePersonaNames.size).toBe(personaNames.length);
    });

    it('pain points contain meaningful content (minimum 20 characters)', () => {
      PRESET_ICPS.forEach((preset) => {
        expect(preset.config.painPoints.length).toBeGreaterThanOrEqual(20);
      });
    });

    it('each preset has at least 2 objections', () => {
      PRESET_ICPS.forEach((preset) => {
        if (preset.config.objectionLibrary) {
          expect(preset.config.objectionLibrary.length).toBeGreaterThanOrEqual(2);
        }
      });
    });
  });
});
