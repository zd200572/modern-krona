import * as d3 from 'd3';
import type { PaletteId } from '../types/taxonomy';

export interface JournalPalette {
  id: PaletteId;
  name: string;
  subtitle: string;
  colors: string[];
  isContinuous?: boolean;
}

export const JOURNAL_PALETTES: Record<PaletteId, JournalPalette> = {
  npg: {
    id: 'npg',
    name: 'Nature NPG',
    subtitle: 'Nature Publishing Group',
    colors: [
      '#E64B35',
      '#4DBBD5',
      '#00A087',
      '#3C5488',
      '#F39B7F',
      '#8491B4',
      '#91D1C2',
      '#DC0000',
      '#7E6148',
      '#B09C85',
    ],
  },
  aaas: {
    id: 'aaas',
    name: 'Science AAAS',
    subtitle: 'AAAS / Science Magazine',
    colors: [
      '#3B4992',
      '#EE0000',
      '#008B45',
      '#631879',
      '#008280',
      '#BB0021',
      '#5F559B',
      '#A20056',
      '#808180',
      '#1B1919',
    ],
  },
  lancet: {
    id: 'lancet',
    name: 'The Lancet',
    subtitle: 'Lancet Oncology & Medicine',
    colors: [
      '#00468B',
      '#ED0000',
      '#42B540',
      '#0099B4',
      '#925E9F',
      '#FDAF91',
      '#AD002A',
      '#ADB6B6',
      '#1B1919',
    ],
  },
  viridis: {
    id: 'viridis',
    name: 'Viridis',
    subtitle: 'Perceptually Uniform Sequential',
    colors: [
      '#440154',
      '#482878',
      '#3E4A89',
      '#31688E',
      '#26828E',
      '#1F9E89',
      '#35B779',
      '#6DCD59',
      '#B4DE2C',
      '#FDE725',
    ],
    isContinuous: true,
  },
};

export const UNCLASSIFIED_COLOR = '#CBD5E1';

/**
 * Sample a base branch color for index `idx` out of `total` branches.
 */
export function getBranchColor(paletteId: PaletteId, idx: number, total: number): string {
  const palette = JOURNAL_PALETTES[paletteId];
  if (palette.isContinuous) {
    const t = total <= 1 ? 0.5 : 0.08 + (idx / Math.max(total - 1, 1)) * 0.82;
    return d3.interpolateViridis(t);
  }
  return palette.colors[idx % palette.colors.length];
}

/**
 * Lighten and gently desaturate a base branch color as taxonomic depth increases,
 * producing clean, high-legibility rings suitable for publication figures.
 */
export function deriveChildColor(baseHex: string, relativeDepth: number): string {
  if (relativeDepth <= 0) return baseHex;
  const hsl = d3.hsl(baseHex);
  // Smoothly step lightness toward soft tint and slightly temper saturation
  const lightnessBoost = Math.min(0.42, relativeDepth * 0.075);
  const satScale = Math.max(0.55, 1 - relativeDepth * 0.08);
  hsl.l = Math.min(0.92, hsl.l + (1 - hsl.l) * lightnessBoost);
  hsl.s = Math.max(0.12, hsl.s * satScale);
  return hsl.formatHex();
}

/**
 * Choose crisp dark or white text color based on WCAG relative luminance of fill hex.
 */
export function getContrastingTextColor(fillHex: string): string {
  const rgb = d3.rgb(fillHex);
  const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  return luminance > 0.62 ? '#0F172A' : '#FFFFFF';
}
