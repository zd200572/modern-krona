import { useCallback, useMemo, useRef, useState } from 'react';
import { Dna, ShieldCheck } from 'lucide-react';
import type {
  LabelOrientation,
  PaletteId,
  ParsedTaxonomyResult,
  PngBackground,
} from './types/taxonomy';
import { getSampleDataset, parseTaxonomyFile } from './parsers';
import { SunburstChart } from './components/SunburstChart';
import { ControlPanel } from './components/ControlPanel';
import { exportPdfFile, exportPngFile, exportSvgFile } from './utils/exportSvg';
import {
  detectQuickExcludeCandidates,
  filterTaxonomyTree,
} from './utils/filterTaxonomy';

export function App() {
  const [dataset, setDataset] = useState<ParsedTaxonomyResult>(() => getSampleDataset());
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [paletteId, setPaletteId] = useState<PaletteId>('npg');
  const [searchQuery, setSearchQuery] = useState('');
  const [matchCount, setMatchCount] = useState(-1);
  const [excludedTaxa, setExcludedTaxa] = useState<string[]>([]);
  const [maxDepth, setMaxDepth] = useState(5);
  const [labelFontSize, setLabelFontSize] = useState(11);
  const [labelOrientation, setLabelOrientation] = useState<LabelOrientation>('radial');
  const [pngBackground, setPngBackground] = useState<PngBackground>('white');
  const [isExportingPng, setIsExportingPng] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const svgRef = useRef<SVGSVGElement | null>(null);

  const quickExcludeCandidates = useMemo(
    () => detectQuickExcludeCandidates(dataset.root),
    [dataset.root]
  );

  const filtered = useMemo(
    () => filterTaxonomyTree(dataset.root, excludedTaxa),
    [dataset.root, excludedTaxa]
  );

  const excludedPct =
    dataset.totalAbundance > 0
      ? (filtered.excludedAbundance / dataset.totalAbundance) * 100
      : 0;

  const handleFileLoaded = useCallback((content: string, fileName: string) => {
    try {
      const parsed = parseTaxonomyFile(content, fileName);
      setDataset(parsed);
      setErrorMsg(null);
      setSearchQuery('');
      setExcludedTaxa([]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to parse taxonomy report.');
    }
  }, []);

  const handleLoadSample = useCallback(() => {
    setDataset(getSampleDataset());
    setErrorMsg(null);
    setSearchQuery('');
    setExcludedTaxa([]);
  }, []);

  const handleExcludeTaxon = useCallback((taxonName: string) => {
    const clean = taxonName.trim();
    if (!clean) return;
    setExcludedTaxa((prev) => {
      if (prev.some((item) => item.toLowerCase() === clean.toLowerCase())) {
        return prev;
      }
      return [...prev, clean];
    });
  }, []);

  const handleRestoreTaxon = useCallback((taxonName: string) => {
    const lower = taxonName.trim().toLowerCase();
    setExcludedTaxa((prev) => prev.filter((item) => item.toLowerCase() !== lower));
  }, []);

  const handleRestoreAllExcluded = useCallback(() => {
    setExcludedTaxa([]);
  }, []);

  const handleExportSvg = useCallback(() => {
    if (!svgRef.current) return;
    exportSvgFile(svgRef.current, dataset.fileName);
  }, [dataset.fileName]);

  const handleExportPng = useCallback(async () => {
    if (!svgRef.current) return;
    setIsExportingPng(true);
    try {
      await exportPngFile(svgRef.current, dataset.fileName, pngBackground, 3);
    } finally {
      setIsExportingPng(false);
    }
  }, [dataset.fileName, pngBackground]);

  const handleExportPdf = useCallback(async () => {
    if (!svgRef.current) return;
    setIsExportingPdf(true);
    try {
      await exportPdfFile(svgRef.current, dataset.fileName, 3);
    } finally {
      setIsExportingPdf(false);
    }
  }, [dataset.fileName]);

  const formattedTotal =
    dataset.unit === 'percent'
      ? `${filtered.totalAbundance.toFixed(1)}%`
      : Math.round(filtered.totalAbundance).toLocaleString();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Editorial Top Header */}
      <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shadow-xs">
              <Dna className="w-4.5 h-4.5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-slate-900">
                  ModernKrona
                </h1>
                <span className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-slate-100 text-slate-600 rounded">
                  Metagenomics
                </span>
              </div>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                Publication-grade interactive taxonomic abundance sunburst
              </p>
            </div>
          </div>

          {/* Sample Telemetry Strip */}
          <div className="flex items-center gap-4 sm:gap-6 text-xs">
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wider text-slate-400 font-medium">
                {dataset.unit === 'percent' ? 'Active Abundance' : 'Active Reads'}
              </div>
              <div className="font-mono font-semibold text-slate-900">{formattedTotal}</div>
            </div>
            <div className="h-6 w-px bg-slate-200 hidden sm:block" />
            <div className="text-right hidden sm:block">
              <div className="text-[10px] uppercase tracking-wider text-slate-400 font-medium">
                Taxa Nodes
              </div>
              <div className="font-mono font-semibold text-slate-900">
                {filtered.nodeCount.toLocaleString()}
              </div>
            </div>
            <div className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[11px] font-medium">
              <ShieldCheck className="w-3.5 h-3.5" />
              Client-Side Only
            </div>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5 flex flex-col lg:flex-row gap-5">
        <div className="flex-1 min-w-0">
          <SunburstChart
            data={filtered.root}
            unit={dataset.unit}
            paletteId={paletteId}
            maxDepth={maxDepth}
            labelFontSize={labelFontSize}
            labelOrientation={labelOrientation}
            searchQuery={searchQuery}
            onMatchCountChange={setMatchCount}
            onExcludeTaxon={handleExcludeTaxon}
            onRestoreAll={handleRestoreAllExcluded}
            svgRef={svgRef}
          />
        </div>

        <ControlPanel
          fileName={dataset.fileName}
          format={dataset.format}
          errorMsg={errorMsg}
          onFileLoaded={handleFileLoaded}
          onLoadSample={handleLoadSample}
          paletteId={paletteId}
          onPaletteChange={setPaletteId}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          matchCount={matchCount}
          excludedTaxa={excludedTaxa}
          quickExcludeCandidates={quickExcludeCandidates}
          excludedPct={excludedPct}
          onExcludeTaxon={handleExcludeTaxon}
          onRestoreTaxon={handleRestoreTaxon}
          onRestoreAllExcluded={handleRestoreAllExcluded}
          maxDepth={maxDepth}
          onMaxDepthChange={setMaxDepth}
          labelFontSize={labelFontSize}
          onLabelFontSizeChange={setLabelFontSize}
          labelOrientation={labelOrientation}
          onLabelOrientationChange={setLabelOrientation}
          pngBackground={pngBackground}
          onPngBackgroundChange={setPngBackground}
          onExportSvg={handleExportSvg}
          onExportPng={handleExportPng}
          onExportPdf={handleExportPdf}
          isExportingPng={isExportingPng}
          isExportingPdf={isExportingPdf}
        />
      </main>
    </div>
  );
}

export default App;
