import React, { useRef, useState } from 'react';
import {
  Download,
  EyeOff,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Palette,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Upload,
  X,
} from 'lucide-react';
import type {
  LabelOrientation,
  PaletteId,
  PngBackground,
  TaxonomyFileFormat,
} from '../types/taxonomy';
import { JOURNAL_PALETTES } from '../utils/palettes';

export interface ControlPanelProps {
  fileName: string;
  format: TaxonomyFileFormat;
  errorMsg: string | null;
  onFileLoaded: (content: string, fileName: string) => void;
  onLoadSample: () => void;
  paletteId: PaletteId;
  onPaletteChange: (id: PaletteId) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  matchCount: number;
  excludedTaxa: string[];
  quickExcludeCandidates: string[];
  excludedPct: number;
  onExcludeTaxon: (taxonName: string) => void;
  onRestoreTaxon: (taxonName: string) => void;
  onRestoreAllExcluded: () => void;
  maxDepth: number;
  onMaxDepthChange: (depth: number) => void;
  labelFontSize: number;
  onLabelFontSizeChange: (size: number) => void;
  labelOrientation: LabelOrientation;
  onLabelOrientationChange: (orientation: LabelOrientation) => void;
  pngBackground: PngBackground;
  onPngBackgroundChange: (bg: PngBackground) => void;
  onExportSvg: () => void;
  onExportPng: () => void;
  onExportPdf: () => void;
  isExportingPng: boolean;
  isExportingPdf: boolean;
}

const PALETTE_LIST = Object.values(JOURNAL_PALETTES);

export const ControlPanel: React.FC<ControlPanelProps> = ({
  fileName,
  format,
  errorMsg,
  onFileLoaded,
  onLoadSample,
  paletteId,
  onPaletteChange,
  searchQuery,
  onSearchChange,
  matchCount,
  excludedTaxa,
  quickExcludeCandidates,
  excludedPct,
  onExcludeTaxon,
  onRestoreTaxon,
  onRestoreAllExcluded,
  maxDepth,
  onMaxDepthChange,
  labelFontSize,
  onLabelFontSizeChange,
  labelOrientation,
  onLabelOrientationChange,
  pngBackground,
  onPngBackgroundChange,
  onExportSvg,
  onExportPng,
  onExportPdf,
  isExportingPng,
  isExportingPdf,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [excludeInput, setExcludeInput] = useState('');

  const handleFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      onFileLoaded(text, file.name);
    };
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleAddExclude = (e?: React.FormEvent) => {
    e?.preventDefault();
    const parts = excludeInput
      .split(/[,，\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;
    parts.forEach((name) => onExcludeTaxon(name));
    setExcludeInput('');
  };

  const excludedLowerSet = new Set(excludedTaxa.map((t) => t.toLowerCase()));
  const availableQuickCandidates = quickExcludeCandidates.filter(
    (c) => !excludedLowerSet.has(c.toLowerCase())
  );

  return (
    <aside className="w-full lg:w-[340px] shrink-0 flex flex-col gap-4">
      {/* Data Input Card */}
      <section className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Taxonomy Report</span>
          </div>
          {format !== 'sample' && (
            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Demo Sample
            </button>
          )}
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`group relative rounded-xl border-2 border-dashed px-4 py-5 text-center transition-all cursor-pointer ${
            isDragging
              ? 'border-slate-900 bg-slate-100/80'
              : 'border-slate-200 hover:border-slate-400 hover:bg-slate-50/70'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".kreport,.txt,.tsv,.report"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
              e.target.value = '';
            }}
          />
          <Upload className="w-5 h-5 mx-auto mb-2 text-slate-400 group-hover:text-slate-700 transition-colors" />
          <p className="text-xs font-medium text-slate-700">
            Drop Kraken2 / MetaPhlAn report here
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Supports <span className="font-mono">.kreport</span>,{' '}
            <span className="font-mono">.txt</span>, <span className="font-mono">.tsv</span> · 100% local
          </p>
        </div>

        <div className="mt-2.5 flex items-center justify-between text-[11px] px-1">
          <span className="text-slate-500 truncate max-w-[205px]" title={fileName}>
            Active: <span className="font-medium text-slate-700">{fileName}</span>
          </span>
          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-mono text-[10px] uppercase shrink-0">
            {format === 'kraken2'
              ? 'Kraken2'
              : format === 'metaphlan'
                ? 'MetaPhlAn'
                : 'Gut Demo'}
          </span>
        </div>

        {errorMsg && (
          <div className="mt-3 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
            {errorMsg}
          </div>
        )}
      </section>

      {/* Search, Exclude & Filter Card */}
      <section className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 space-y-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Filter & Layout</span>
        </div>

        {/* Taxon Search */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="taxon-search" className="text-xs font-medium text-slate-700">
              Highlight Taxon
            </label>
            {matchCount >= 0 && (
              <span
                className={`text-[11px] font-mono ${
                  matchCount > 0 ? 'text-emerald-700 font-medium' : 'text-amber-600'
                }`}
              >
                {matchCount} {matchCount === 1 ? 'match' : 'matches'}
              </span>
            )}
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="taxon-search"
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="e.g. Bacteroides, Faecalibacterium..."
              className="w-full pl-8 pr-8 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-slate-900 focus:outline-none transition-colors placeholder:text-slate-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Exclude Taxa */}
        <div className="pt-3 border-t border-slate-100">
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="exclude-taxon-input"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700"
            >
              <EyeOff className="w-3.5 h-3.5 text-slate-400" />
              Exclude Taxa
            </label>
            {excludedTaxa.length > 0 && (
              <button
                type="button"
                onClick={onRestoreAllExcluded}
                className="text-[11px] font-medium text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
              >
                Restore all
              </button>
            )}
          </div>

          <form onSubmit={handleAddExclude} className="flex gap-1.5">
            <input
              id="exclude-taxon-input"
              type="text"
              value={excludeInput}
              onChange={(e) => setExcludeInput(e.target.value)}
              placeholder="e.g. Other, Unclassified..."
              className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-slate-900 focus:outline-none transition-colors placeholder:text-slate-400"
            />
            <button
              type="submit"
              disabled={!excludeInput.trim()}
              aria-label="Add excluded taxon"
              className="inline-flex items-center justify-center px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-medium transition-colors cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </form>

          {/* Quick-exclude suggestions detected in dataset */}
          {availableQuickCandidates.length > 0 && (
            <div className="mt-2 flex items-center flex-wrap gap-1.5">
              <span className="text-[10px] text-slate-400">Quick hide:</span>
              {availableQuickCandidates.slice(0, 4).map((candidate) => (
                <button
                  key={candidate}
                  type="button"
                  onClick={() => onExcludeTaxon(candidate)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 text-[11px] font-medium transition-colors cursor-pointer"
                >
                  <EyeOff className="w-2.5 h-2.5" />
                  {candidate}
                </button>
              ))}
            </div>
          )}

          {/* Active excluded pills */}
          {excludedTaxa.length > 0 && (
            <div className="mt-2 space-y-1.5">
              <div className="flex flex-wrap gap-1.5">
                {excludedTaxa.map((taxon) => (
                  <span
                    key={taxon}
                    className="inline-flex items-center gap-1 pl-2 pr-1.5 py-0.5 rounded-md bg-rose-50 border border-rose-200/80 text-rose-700 text-[11px] font-medium"
                  >
                    <span>{taxon}</span>
                    <button
                      type="button"
                      onClick={() => onRestoreTaxon(taxon)}
                      aria-label={`Restore ${taxon}`}
                      className="text-rose-400 hover:text-rose-700 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
              {excludedPct > 0 && (
                <p className="text-[10px] text-slate-400">
                  Removed <span className="font-mono font-medium text-slate-600">{excludedPct.toFixed(2)}%</span> of original abundance · remaining re-normalized to 100%
                </p>
              )}
            </div>
          )}
        </div>

        {/* Max Depth Slider */}
        <div className="pt-3 border-t border-slate-100">
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="depth-slider" className="text-xs font-medium text-slate-700">
              Visible Rings (Depth)
            </label>
            <span className="text-xs font-mono font-semibold text-slate-900">
              {maxDepth}
            </span>
          </div>
          <input
            id="depth-slider"
            type="range"
            min={3}
            max={7}
            step={1}
            value={maxDepth}
            onChange={(e) => onMaxDepthChange(Number(e.target.value))}
            className="w-full h-1.5 bg-slate-200 rounded-lg cursor-pointer"
          />
          <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-0.5">
            <span>3</span>
            <span>4</span>
            <span>5</span>
            <span>6</span>
            <span>7</span>
          </div>
        </div>

        {/* Label Font Size Slider */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="font-slider" className="text-xs font-medium text-slate-700">
              Label Font Size
            </label>
            <span className="text-xs font-mono font-semibold text-slate-900">
              {labelFontSize}px
            </span>
          </div>
          <input
            id="font-slider"
            type="range"
            min={9}
            max={15}
            step={1}
            value={labelFontSize}
            onChange={(e) => onLabelFontSizeChange(Number(e.target.value))}
            className="w-full h-1.5 bg-slate-200 rounded-lg cursor-pointer"
          />
        </div>

        {/* Label Orientation Toggle */}
        <div className="flex items-center justify-between text-xs bg-slate-50 rounded-lg p-1 border border-slate-200/70">
          <span className="text-[11px] text-slate-500 pl-2">Label Orientation</span>
          <div className="flex gap-1">
            {(
              [
                { id: 'radial', label: 'Radial', title: 'Radial (along radius)' },
                {
                  id: 'tangential',
                  label: 'Tangential',
                  title: 'Tangential (perpendicular to radius)',
                },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                title={opt.title}
                onClick={() => onLabelOrientationChange(opt.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                  labelOrientation === opt.id
                    ? 'bg-white text-slate-900 shadow-2xs border border-slate-200'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Journal Color Palette Card */}
      <section className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
          <Palette className="w-3.5 h-3.5" />
          <span>Journal Palette</span>
        </div>

        <div className="grid grid-cols-1 gap-2">
          {PALETTE_LIST.map((palette) => {
            const selected = palette.id === paletteId;
            return (
              <button
                key={palette.id}
                type="button"
                onClick={() => onPaletteChange(palette.id)}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  selected
                    ? 'border-slate-900 bg-slate-900/[0.03] ring-1 ring-slate-900/10'
                    : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/70'
                }`}
              >
                <div>
                  <div className="text-xs font-semibold text-slate-900">{palette.name}</div>
                  <div className="text-[10px] text-slate-500">{palette.subtitle}</div>
                </div>
                <div className="flex items-center gap-0.5">
                  {palette.colors.slice(0, 5).map((hex) => (
                    <span
                      key={hex}
                      className="w-3.5 h-3.5 rounded-xs border border-black/10"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Publication-Grade Export Card */}
      <section className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <Download className="w-3.5 h-3.5" />
            <span>Publication Export</span>
          </div>
          <span className="text-[10px] font-mono text-slate-400">AI / 300 DPI</span>
        </div>

        <div className="flex items-center justify-between text-xs bg-slate-50 rounded-lg p-1 border border-slate-200/70">
          <span className="text-[11px] text-slate-500 pl-2">PNG Background</span>
          <div className="flex gap-1">
            {(['white', 'transparent'] as PngBackground[]).map((bg) => (
              <button
                key={bg}
                type="button"
                onClick={() => onPngBackgroundChange(bg)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium capitalize transition-colors cursor-pointer ${
                  pngBackground === bg
                    ? 'bg-white text-slate-900 shadow-2xs border border-slate-200'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {bg}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={onExportSvg}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            SVG
          </button>
          <button
            type="button"
            onClick={onExportPng}
            disabled={isExportingPng}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5 shrink-0" />
            {isExportingPng ? '…' : 'PNG'}
          </button>
          <button
            type="button"
            onClick={onExportPdf}
            disabled={isExportingPdf}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 shrink-0" />
            {isExportingPdf ? '…' : 'PDF'}
          </button>
        </div>
      </section>
    </aside>
  );
};
