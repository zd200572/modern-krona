import type { TaxonNode } from '../types/taxonomy';

const METAPHLAN_PREFIX_MAP: Record<string, string> = {
  k__: 'Kingdom',
  p__: 'Phylum',
  c__: 'Class',
  o__: 'Order',
  f__: 'Family',
  g__: 'Genus',
  s__: 'Species',
  t__: 'Strain / SGB',
};

interface InternalMetaNode {
  name: string;
  rank: string;
  reportedTotal: number;
  childrenMap: Map<string, InternalMetaNode>;
}

const NUMERIC_RE = /^[-+]?\d*\.?\d+(?:[eE][-+]?\d+)?$/;

function parseTaxonToken(rawToken: string): { name: string; rank: string } {
  const token = rawToken.trim();
  if (token.toUpperCase() === 'UNCLASSIFIED' || token.toUpperCase() === 'UNKNOWN') {
    return { name: 'Unclassified', rank: 'Unclassified' };
  }
  const prefix = token.slice(0, 3).toLowerCase();
  if (METAPHLAN_PREFIX_MAP[prefix]) {
    const cleanName = token.slice(3).replace(/_/g, ' ').trim();
    return {
      name: cleanName || token,
      rank: METAPHLAN_PREFIX_MAP[prefix],
    };
  }
  return {
    name: token.replace(/_/g, ' '),
    rank: 'Clade',
  };
}

/**
 * Extract the relative abundance number from a MetaPhlAn row.
 * Supports 2-col (clade\tabundance), 3-col (clade\ttaxid\tabundance),
 * and 4-col MetaPhlAn 3/4 (clade\ttaxid\tabundance\tadditional_species).
 */
function extractAbundance(cols: string[]): number | null {
  // MetaPhlAn 3/4 4-column format: col[2] is relative_abundance
  if (cols.length >= 3 && NUMERIC_RE.test(cols[2].trim())) {
    const val = Number(cols[2].trim());
    if (Number.isFinite(val) && val >= 0) return val;
  }
  // Fallback: scan from the last column backward for the first numeric value
  for (let i = cols.length - 1; i >= 1; i--) {
    const cell = cols[i].trim();
    if (NUMERIC_RE.test(cell)) {
      const val = Number(cell);
      if (Number.isFinite(val) && val >= 0) return val;
    }
  }
  return null;
}

/**
 * Detect whether a text payload looks like a MetaPhlAn 3/4 taxonomy profile.
 */
export function isMetaPhlAnReport(content: string): boolean {
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  if (lines.length === 0) return false;

  let matched = 0;
  const sampleSize = Math.min(lines.length, 15);
  for (let i = 0; i < sampleSize; i++) {
    const cols = lines[i].split('\t');
    if (cols.length < 2) continue;
    const clade = cols[0].trim();
    if (
      clade.startsWith('k__') ||
      clade.includes('|p__') ||
      clade.includes('|g__') ||
      clade.toUpperCase() === 'UNCLASSIFIED'
    ) {
      if (extractAbundance(cols) !== null) {
        matched++;
      }
    }
  }
  return matched >= 1;
}

/**
 * Convert the internal trie into TaxonNode[], subtracting direct children's
 * reported totals from each parent so parent + child values NEVER double-count
 * or exceed 100%.
 */
function buildTaxonTree(node: InternalMetaNode, isRoot: boolean): TaxonNode {
  const childEntries = Array.from(node.childrenMap.values());

  if (childEntries.length === 0) {
    return {
      name: node.name,
      rank: node.rank,
      value: Number(node.reportedTotal.toFixed(6)),
      totalValue: Number(node.reportedTotal.toFixed(6)),
    };
  }

  const children = childEntries.map((child) => buildTaxonTree(child, false));
  const childrenReportedSum = childEntries.reduce(
    (sum, child) => sum + child.reportedTotal,
    0
  );
  const childrenComputedSum = children.reduce(
    (sum, child) => sum + (child.totalValue ?? child.value),
    0
  );

  // For non-root parents, keep only unassigned residual (if parent > sum(children))
  // Clamp tiny floating-point rounding noise (< 1e-4%) to 0.
  let ownExclusiveValue = 0;
  if (!isRoot && node.reportedTotal > childrenReportedSum + 1e-4) {
    ownExclusiveValue = Number((node.reportedTotal - childrenReportedSum).toFixed(6));
  }

  const totalValue = Number(
    Math.max(node.reportedTotal, ownExclusiveValue + childrenComputedSum).toFixed(6)
  );

  return {
    name: node.name,
    rank: node.rank,
    value: ownExclusiveValue,
    totalValue,
    children,
  };
}

/**
 * Parse a MetaPhlAn 3 / 4 profile (.txt / .tsv) into a clean TaxonNode tree.
 */
export function parseMetaPhlAnReport(content: string): TaxonNode {
  const lines = content.split(/\r?\n/);

  const rootInternal: InternalMetaNode = {
    name: 'Root',
    rank: 'Root',
    reportedTotal: 0,
    childrenMap: new Map(),
  };

  let parsedRows = 0;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const cols = trimmed.split('\t');
    if (cols.length < 2) continue;

    const cladePath = cols[0].trim();
    if (
      cladePath.toLowerCase() === 'clade_name' ||
      cladePath.toLowerCase() === 'id'
    ) {
      continue;
    }

    const abundance = extractAbundance(cols);
    if (abundance === null) continue;

    const parts = cladePath.split('|').filter((p) => p.trim().length > 0);
    if (parts.length === 0) continue;

    parsedRows++;
    let current = rootInternal;

    for (let i = 0; i < parts.length; i++) {
      const token = parts[i].trim();
      let child = current.childrenMap.get(token);
      if (!child) {
        const { name, rank } = parseTaxonToken(token);
        child = {
          name,
          rank,
          reportedTotal: 0,
          childrenMap: new Map(),
        };
        current.childrenMap.set(token, child);
      }
      if (i === parts.length - 1) {
        child.reportedTotal = abundance;
      }
      current = child;
    }
  }

  if (parsedRows === 0 || rootInternal.childrenMap.size === 0) {
    throw new Error('No valid MetaPhlAn 3/4 taxonomy rows found in the uploaded file.');
  }

  // Compute root reported total as sum of top-level clades (e.g. Bacteria + Archaea + Unclassified)
  let topSum = 0;
  for (const child of rootInternal.childrenMap.values()) {
    // If an intermediate row was missing from a leaf-only MetaPhlAn export, propagate totals up
    propagateMissingParentTotals(child);
    topSum += child.reportedTotal;
  }
  rootInternal.reportedTotal = topSum;

  return buildTaxonTree(rootInternal, true);
}

/**
 * In case a user uploads a leaf-only MetaPhlAn file (where k__/p__/c__ parent rows were stripped),
 * infer missing parent reportedTotal from children so hierarchy totals stay accurate.
 */
function propagateMissingParentTotals(node: InternalMetaNode): number {
  if (node.childrenMap.size === 0) {
    return node.reportedTotal;
  }
  let childSum = 0;
  for (const child of node.childrenMap.values()) {
    childSum += propagateMissingParentTotals(child);
  }
  if (node.reportedTotal === 0) {
    node.reportedTotal = childSum;
  }
  return node.reportedTotal;
}
