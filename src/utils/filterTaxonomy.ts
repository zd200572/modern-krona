import type { TaxonNode } from '../types/taxonomy';

export interface FilterResult {
  root: TaxonNode;
  totalAbundance: number;
  nodeCount: number;
  excludedAbundance: number;
  excludedNodeCount: number;
}

const COMMON_NOISE_PATTERNS = [
  'unclassified',
  'other',
  'others',
  'unknown',
  'unassigned',
  'homo sapiens',
  'eukaryota',
  'viruses',
];

function countSubtree(node: TaxonNode): { total: number; count: number } {
  let total = Math.max(0, node.value);
  let count = 1;
  if (node.children) {
    for (const child of node.children) {
      const sub = countSubtree(child);
      total += sub.total;
      count += sub.count;
    }
  }
  return { total, count };
}

/**
 * Find common noise / meta taxa (e.g. Unclassified, Other, Unknown, Homo sapiens)
 * actually present in the current dataset to surface as 1-click quick-exclude chips.
 */
export function detectQuickExcludeCandidates(root: TaxonNode): string[] {
  const found = new Map<string, string>(); // lower -> original display name

  const walk = (node: TaxonNode) => {
    const lower = node.name.trim().toLowerCase();
    if (
      COMMON_NOISE_PATTERNS.some((p) => lower === p || lower.startsWith(`${p} `)) &&
      !found.has(lower)
    ) {
      found.set(lower, node.name.trim());
    }
    if (node.children) {
      for (const child of node.children) walk(child);
    }
  };

  walk(root);
  return Array.from(found.values());
}

/**
 * Recursively prune any taxon whose name matches one of `excludedTaxa` (case-insensitive)
 * and recompute node `totalValue` bottom-up so remaining taxa re-normalize cleanly to 100%.
 */
export function filterTaxonomyTree(
  root: TaxonNode,
  excludedTaxa: string[]
): FilterResult {
  const excludedSet = new Set(
    excludedTaxa.map((t) => t.trim().toLowerCase()).filter(Boolean)
  );

  let excludedAbundance = 0;
  let excludedNodeCount = 0;

  const prune = (node: TaxonNode, isRoot: boolean): TaxonNode | null => {
    const lower = node.name.trim().toLowerCase();
    if (!isRoot && excludedSet.has(lower)) {
      const sub = countSubtree(node);
      excludedAbundance += sub.total;
      excludedNodeCount += sub.count;
      return null;
    }

    let keptChildren: TaxonNode[] | undefined;
    let childrenSum = 0;

    if (node.children && node.children.length > 0) {
      keptChildren = [];
      for (const child of node.children) {
        const res = prune(child, false);
        if (res) {
          keptChildren.push(res);
          childrenSum += res.totalValue ?? res.value;
        }
      }
      if (keptChildren.length === 0) {
        keptChildren = undefined;
      }
    }

    const ownValue = Math.max(0, node.value);
    const totalValue = ownValue + childrenSum;

    return {
      ...node,
      value: ownValue,
      totalValue,
      children: keptChildren,
    };
  };

  const filteredRoot = prune(root, true) ?? {
    name: root.name,
    rank: root.rank,
    value: 0,
    totalValue: 0,
  };

  const { total, count } = countSubtree(filteredRoot);

  return {
    root: filteredRoot,
    totalAbundance: total,
    nodeCount: count,
    excludedAbundance,
    excludedNodeCount,
  };
}
