import type { ParsedTaxonomyResult, TaxonNode } from '../types/taxonomy';
import { isKrakenReport, parseKrakenReport } from './krakenParser';
import { isMetaPhlAnReport, parseMetaPhlAnReport } from './metaphlanParser';

function countTreeStats(node: TaxonNode): { total: number; count: number } {
  let total = node.value;
  let count = 1;
  if (node.children) {
    for (const child of node.children) {
      const sub = countTreeStats(child);
      total += sub.total;
      count += sub.count;
    }
  }
  return { total, count };
}

/**
 * Automatically detect report format (Kraken2/Bracken vs MetaPhlAn 3/4)
 * and parse into the unified TaxonNode hierarchy.
 */
export function parseTaxonomyFile(
  content: string,
  fileName = 'uploaded_report.txt'
): ParsedTaxonomyResult {
  const trimmed = content.trim();
  if (!trimmed) {
    throw new Error('The uploaded file is empty.');
  }

  if (isKrakenReport(trimmed)) {
    const root = parseKrakenReport(trimmed);
    const { total, count } = countTreeStats(root);
    return {
      root,
      format: 'kraken2',
      unit: 'reads',
      totalAbundance: total,
      nodeCount: count,
      fileName,
    };
  }

  if (isMetaPhlAnReport(trimmed)) {
    const root = parseMetaPhlAnReport(trimmed);
    const { total, count } = countTreeStats(root);
    return {
      root,
      format: 'metaphlan',
      unit: 'percent',
      totalAbundance: total,
      nodeCount: count,
      fileName,
    };
  }

  throw new Error(
    'Unrecognized taxonomy report format. Please upload a standard Kraken2/Bracken (.kreport / 6-column TSV) or MetaPhlAn 3/4 (.txt) file.'
  );
}

export { getSampleDataset } from './sampleData';
