import { ExportOptions } from '@/types';

export const ExportPreset = {
  Highest: 'highest',
  High: 'high',
  Small: 'small',
} as const;

export type ExportPreset = (typeof ExportPreset)[keyof typeof ExportPreset];

export const DEFAULT_EXPORT_PRESET: ExportPreset = ExportPreset.Highest;

export const EXPORT_PRESETS: Record<
  ExportPreset,
  {
    label: string;
    detail: string;
    options: Pick<ExportOptions, 'format' | 'quality' | 'scale' | 'colors'>;
  }
> = {
  [ExportPreset.Highest]: {
    label: 'Highest quality',
    detail: 'PNG 3x',
    options: { format: 'png', quality: 1, scale: 3 },
  },
  [ExportPreset.High]: {
    label: 'High quality',
    detail: 'PNG 2x',
    options: { format: 'png', quality: 1, scale: 2 },
  },
  [ExportPreset.Small]: {
    label: 'Small file',
    detail: 'PNG 2x, 256 colors',
    options: { format: 'png', quality: 1, scale: 2, colors: 256 },
  },
};

const STORAGE_KEY = 'frettar-export-preset';

const isExportPreset = (value: string | null): value is ExportPreset =>
  Object.values(ExportPreset).some(preset => preset === value);

export const loadExportPreset = (): ExportPreset => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return isExportPreset(stored) ? stored : DEFAULT_EXPORT_PRESET;
  } catch {
    return DEFAULT_EXPORT_PRESET;
  }
};

export const saveExportPreset = (preset: ExportPreset): void => {
  try {
    localStorage.setItem(STORAGE_KEY, preset);
  } catch {
    // Persisting the choice is best effort.
  }
};
