import type { TaxonNode } from '../types/taxonomy';

const KRAKEN_RANK_MAP: Record<string, string> = {
  U: 'Unclassified',
  R: 'Root',
  D: 'Domain',
  K: 'Kingdom',
  P: 'Phylum',
  C: 'Class',
  O: 'Order',
  F: 'Family',
  G: 'Genus',
  S: 'Species',
};

function mapKrakenRank(code: string): string {
  const clean = code.trim().toUpperCase();
  if (KRAKEN_RANK_MAP[clean]) return KRAKEN_RANK_MAP[clean];
  const base = clean.charAt(0);
  if (KRAKEN_RANK_MAP[base]) {
    return `${KRAKEN_RANK_MAP[base]} (${clean})`;
  }
  return clean || 'Clade';
}

interface StackEntry {
  indent: number;
  node: TaxonNode;
}

/**
 * Detect whether a text payload looks like a Kraken2 / Bracken 6-column TSV report.
 */
export function isKrakenReport(content: string): boolean {
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0 && !l.trimStart().startsWith('#'));

  if (lines.length === 0) return false;

  let matched = 0;
  const sampleSize = Math.min(lines.length, 10);
  for (let i = 0; i < sampleSize; i++) {
    const cols = lines[i].split('\t');
    if (cols.length >= 6) {
      const pct = Number(cols[0].trim());
      const cladeReads = Number(cols[1].trim());
      const directReads = Number(cols[2].trim());
      const rank = cols[3].trim();
      if (
        Number.isFinite(pct) &&
        Number.isFinite(cladeReads) &&
        Number.isFinite(directReads) &&
        /^[URDKPCOFGS][0-9]*$/i.test(rank)
      ) {
        matched++;
      }
    }
  }
  return matched >= Math.max(1, Math.floor(sampleSize * 0.6));
}

/**
 * Recursively clean up nodes and ensure leaf/residual values are consistent
 * when reports have zeroed direct reads (e.g. certain Bracken summaries).
 */
function normalizeTreeValues(node: TaxonNode, allDirectZero: boolean): number {
  if (!node.children || node.children.length === 0) {
    delete node.children;
    if (node.value === 0 && (node.totalValue ?? 0) > 0) {
      node.value = node.totalValue!;
    }
    return node.value;
  }

  let childrenCladeSum = 0;
  for (const child of node.children) {
    childrenCladeSum += normalizeTreeValues(child, allDirectZero);
  }

  if (allDirectZero && node.value === 0 && (node.totalValue ?? 0) > childrenCladeSum) {
    node.value = Math.max(0, (node.totalValue ?? 0) - childrenCladeSum);
  }

  const computedTotal = node.value + childrenCladeSum;
  node.totalValue = Math.max(node.totalValue ?? 0, computedTotal);
  return computedTotal;
}

/**
 * Parse a Kraken2 / Bracken report (.kreport / .txt) using a stack based on
 * column 6 leading spaces. Uses column 3 (direct reads) as `node.value` so
 * d3.hierarchy().sum() never double-counts clade reads.
 */
export function parseKrakenReport(content: string): TaxonNode {
  const lines = content.split(/\r?\n/);
  const stack: StackEntry[] = [];
  const topLevelNodes: TaxonNode[] = [];

  let anyDirectNonZero = false;
  let parsedRows = 0;

  for (const rawLine of lines) {
    if (!rawLine.trim() || rawLine.trimStart().startsWith('#')) continue;

    const cols = rawLine.split('\t');
    if (cols.length < 6) continue;

    const cladeReads = Number(cols[1].trim());
    const directReads = Number(cols[2].trim());
    const rankCode = cols[3].trim();
    const taxId = cols[4].trim();
    // Preserve leading spaces in column 6 (join remaining cols just in case a name had a tab)
    const rawName = cols.slice(5).join('\t');
    const trimmedName = rawName.trim();

    if (!Number.isFinite(cladeReads) || !Number.isFinite(directReads) || !trimmedName) {
      continue;
    }

    parsedRows++;
    if (directReads > 0) anyDirectNonZero = true;

    const indent = rawName.length - rawName.trimStart().length;

    const node: TaxonNode = {
      name: trimmedName,
      rank: mapKrakenRank(rankCode),
      value: Math.max(0, directReads),
      totalValue: Math.max(0, cladeReads),
      taxId: taxId || undefined,
    };

    while (stack.length > 0 && stack[stack.length - 1].indent >= indent) {
      stack.pop();
    }

    if (stack.length === 0) {
      topLevelNodes.push(node);
    } else {
      const parent = stack[stack.length - 1].node;
      if (!parent.children) parent.children = [];
      parent.children.push(node);
    }

    stack.push({ indent, node });
  }

  if (parsedRows === 0 || topLevelNodes.length === 0) {
    throw new Error('No valid Kraken2 / Bracken rows found in the uploaded file.');
  }

  let root: TaxonNode;

  if (topLevelNodes.length === 1) {
    root = topLevelNodes[0];
    if (root.rank === 'Root') {
      root.name = 'Root';
    }
  } else {
    // Standard Kraken2 output has `unclassified` (U) and `root` (R) at indent 0.
    // Merge `root`'s children alongside `unclassified` under a single clean Root node
    // so the innermost ring immediately shows Domains + Unclassified.
    const krakenRootIdx = topLevelNodes.findIndex(
      (n) => n.rank === 'Root' || n.name.toLowerCase() === 'root'
    );

    if (krakenRootIdx !== -1) {
      const krakenRoot = topLevelNodes[krakenRootIdx];
      const others = topLevelNodes.filter((_, i) => i !== krakenRootIdx);
      const mergedChildren = [...(krakenRoot.children ?? []), ...others];
      const total =
        (krakenRoot.totalValue ?? 0) +
        others.reduce((acc, item) => acc + (item.totalValue ?? item.value), 0);

      root = {
        name: 'Root',
        rank: 'Root',
        value: krakenRoot.value,
        totalValue: total,
        taxId: krakenRoot.taxId,
        children: mergedChildren,
      };
    } else {
      const total = topLevelNodes.reduce(
        (acc, item) => acc + (item.totalValue ?? item.value),
        0
      );
      root = {
        name: 'Root',
        rank: 'Root',
        value: 0,
        totalValue: total,
        children: topLevelNodes,
      };
    }
  }

  normalizeTreeValues(root, !anyDirectNonZero);
  return root;
}
