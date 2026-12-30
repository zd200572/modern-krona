# ModernKrona

**A modern, publication-grade interactive Zoomable Sunburst visualizer for metagenomic taxonomic abundance.**

Built with **Vite + React + TypeScript + Tailwind CSS + D3.js**, ModernKrona reimagines classic Krona charts with clean *Nature/Cell*-style editorial aesthetics, smooth animations, interactive filtering, and 100% local browser-side processing.








---

## Key Features

- **100% Client-Side & Privacy-First** — All taxonomy file parsing, filtering, and rendering run locally in your browser with zero backend dependencies.
- **Auto-Detecting Bioinformatics Parsers**
  - **Kraken2 / Bracken (`.kreport`, `.txt`, `.tsv`)**: Stack-based hierarchy reconstruction from 6-column tab-delimited reports using direct-assigned reads (`col 3`) to prevent double-counting.
  - **MetaPhlAn 3 / 4 (`.txt`, `.tsv`)**: Supports standard 2-, 3-, and 4-column profiles while ignoring `#` comments and computing parent-child residuals so totals never exceed 100%.
  - **Built-in Demo Dataset**: Automatically loads a realistic healthy human gut microbiome profile (109 taxa across *Firmicutes*, *Bacteroidota*, *Actinobacteriota*, *Proteobacteria*, *Verrucomicrobiota*, *Archaea*, and *Unclassified*) for instant exploration.
- **Smooth Zoomable Sunburst (D3.js)**
  - Click any sector to smoothly zoom in; click the center hub to step up one level, or jump directly via the top breadcrumb bar.
  - Floating canvas zoom toolbar (`50%–250%`) for inspecting dense outer rings.
  - Smart non-overlapping labels with switchable **Radial** and **Tangential** orientations, automatic angle/space threshold filtering, dynamic ellipsis truncation, and biologically accurate italics for *Genus* and *Species* ranks.
  - Rich floating tooltips displaying taxon name, rank, TaxID (when available), share of total sample, share of parent clade, and raw clade/direct abundance.
- **Real-Time Search & Taxon Exclusion**
  - Instant search highlighting that dims non-matching sectors and displays live match counts.
  - Exclude any taxon (e.g. `Unclassified`, `Other`, `Homo sapiens`) via the sidebar input, one-click quick-hide chips, or **right-clicking any sector** directly on the chart. Remaining taxa automatically re-normalize to 100%, with one-click restore at any time.
- **Journal Palettes & Publication-Grade Export**
  - 4 curated palettes: **Nature NPG**, **Science AAAS**, **The Lancet**, and **Viridis**, with smooth lightness/saturation stepping across taxonomic depths and automatic contrast-aware label colors.
  - Adjustable visible ring depth (`3–7`), label font size (`9–15px`), and label orientation (`Radial` / `Tangential`).
  - **Export SVG**: Clones the SVG with inlined fonts (`Inter` / `Arial`) and computed styles for lossless editing in Adobe Illustrator and Inkscape.
  - **Export PNG (3x)**: High-resolution `2880 × 2880 px` (300 DPI grade) export with selectable pure-white or transparent background.
  - **Export PDF**: Zero-dependency client-side 300+ DPI single-page PDF (`8 × 8 in` figure layout) ready for manuscripts and presentations.

## Quick Start

### Prerequisites

- [Node.js](https://www.google.com/search?q=https%3A%2F%2Fnodejs.org%2F) `>= 18` (tested on Node `v24`)
- `npm` `>= 9`

### Installation & Development

```bash
git clone https://github.com/<your-username>/modern-krona.git
cd modern-krona
npm install
npm run dev
```

Open the local URL printed by Vite (default: `http://localhost:5173`).

### Production Build

```bash
npm run build
npm run preview
```

## Supported Input Formats

### 1. Kraken2 / Bracken Report (`.kreport` / `.txt`)

Standard 6-column tab-delimited format (`%`, `clade_reads`, `direct_reads`, `rank_code`, `taxid`, `indented_name`):

```tsv
2.00	200	200	U	0	unclassified
98.00	9800	100	R	1	root
97.00	9700	200	D	2	  Bacteria
60.00	6000	500	P	1239	    Firmicutes
55.00	5500	5500	S	853	      Faecalibacterium prausnitzii
```

### 2. MetaPhlAn 3 / 4 Profile (`.txt` / `.tsv`)

Comment lines starting with `#` and header rows are skipped automatically. Both 2-column and 4-column formats are supported:

```tsv
#mpa_vOct22_CHOCOPhlAnSGB_202212
clade_name	NCBI_tax_id	relative_abundance	additional_species
k__Bacteria	2	98.5	
k__Bacteria|p__Firmicutes	2|1239	58.5	
k__Bacteria|p__Firmicutes|g__Faecalibacterium|s__Faecalibacterium_prausnitzii	2|1239|216851|853	55.0	
UNCLASSIFIED	-1	1.5	
```

## Project Structure

```text
modern-krona/
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
└── src/
    ├── App.tsx                       # Main layout, state & telemetry header
    ├── main.tsx                      # React entry point
    ├── index.css                     # Tailwind CSS v4 styles
    ├── types/
    │   └── taxonomy.ts               # Unified TaxonNode & app types
    ├── parsers/
    │   ├── index.ts                  # Auto-detection parser entry
    │   ├── krakenParser.ts           # Kraken2 / Bracken stack-based parser
    │   ├── metaphlanParser.ts        # MetaPhlAn 3/4 pipe-path parser
    │   └── sampleData.ts             # Built-in healthy gut microbiome demo
    ├── components/
    │   ├── SunburstChart.tsx         # D3.js Zoomable Sunburst, breadcrumbs & tooltip
    │   └── ControlPanel.tsx          # Upload, search, exclude, palettes & export UI
    └── utils/
        ├── palettes.ts               # NPG, AAAS, Lancet, Viridis & contrast helpers
        ├── filterTaxonomy.ts         # Recursive taxon exclusion & renormalization
        └── exportSvg.ts              # Inlined SVG, 3x PNG & zero-dep PDF exporters
```

## Tech Stack

- **Framework**: React 19 + TypeScript + Vite 6
- **Visualization**: D3.js v7 (`d3.hierarchy`, `d3.partition`, `d3.arc`, `d3.transition`)
- **Styling**: Tailwind CSS v4 + Lucide Icons

## License

[MIT](https://www.google.com/search?q=LICENSE)
