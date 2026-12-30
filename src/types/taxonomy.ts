export interface TaxonNode {
  /** Taxon scientific name (e.g. "Firmicutes", "Faecalibacterium prausnitzii") */
  name: string;
  /** Taxonomic rank (e.g. "Domain", "Phylum", "Genus", "Species", "Unclassified") */
  rank: string;
  /**
   * Exclusive abundance / read count belonging directly to this node (excluding children),
   * ensuring d3.hierarchy().sum(d => d.value) never double-counts parent & child nodes.
   */
  value: number;
  /** Cumulative abundance / read count including all descendants (used for Tooltip & validation) */
  totalValue?: number;
  /** Optional NCBI Taxonomy ID (when present in Kraken2/Bracken reports) */
  taxId?: string;
  /** Child taxonomic nodes */
  children?: TaxonNode[];
}

export type TaxonomyFileFormat = 'kraken2' | 'metaphlan' | 'sample';

export type AbundanceUnit = 'reads' | 'percent';

export interface ParsedTaxonomyResult {
  root: TaxonNode;
  format: TaxonomyFileFormat;
  unit: AbundanceUnit;
  totalAbundance: number;
  nodeCount: number;
  fileName: string;
}

export type PaletteId = 'npg' | 'aaas' | 'lancet' | 'viridis';

export type PngBackground = 'white' | 'transparent';

export type LabelOrientation = 'radial' | 'tangential';
