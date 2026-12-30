import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { ChevronRight, Home, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import type {
  AbundanceUnit,
  LabelOrientation,
  PaletteId,
  TaxonNode,
} from '../types/taxonomy';
import {
  UNCLASSIFIED_COLOR,
  deriveChildColor,
  getBranchColor,
  getContrastingTextColor,
} from '../utils/palettes';

interface RectCoords {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

interface SunburstNode extends d3.HierarchyRectangularNode<TaxonNode> {
  current: RectCoords;
  target: RectCoords;
  uid: string;
  fillColor: string;
}

interface TooltipState {
  visible: boolean;
  x: number;
  y: number;
  name: string;
  rank: string;
  color: string;
  value: number;
  directValue: number;
  pctOfTotal: number;
  pctOfParent: number;
  parentName: string;
  taxId?: string;
}

export interface SunburstChartProps {
  data: TaxonNode;
  unit: AbundanceUnit;
  paletteId: PaletteId;
  maxDepth: number;
  labelFontSize: number;
  labelOrientation: LabelOrientation;
  searchQuery: string;
  onMatchCountChange?: (count: number) => void;
  onExcludeTaxon?: (taxonName: string) => void;
  onRestoreAll?: () => void;
  svgRef: React.RefObject<SVGSVGElement | null>;
}

const SVG_VIEW_SIZE = 900;
const HALF_VIEW = SVG_VIEW_SIZE / 2;
const MAX_RADIUS = 428;
const CENTER_RADIUS = 96;
const MIN_LABEL_ANGLE_RAD = 0.08;
const MIN_VIEW_SCALE = 0.5;
const MAX_VIEW_SCALE = 2.5;
const VIEW_SCALE_STEP = 0.2;

function formatAbundance(val: number, unit: AbundanceUnit): string {
  if (unit === 'percent') {
    return `${val < 0.01 && val > 0 ? val.toFixed(4) : val.toFixed(2)}%`;
  }
  return `${Math.round(val).toLocaleString()} reads`;
}

function formatPct(pct: number): string {
  if (pct >= 99.95) return '100%';
  if (pct < 0.01 && pct > 0) return '<0.01%';
  return `${pct.toFixed(2)}%`;
}

function truncateLabel(text: string, maxPx: number, fontSize: number): string {
  const approxCharWidth = fontSize * 0.56;
  const maxChars = Math.floor(maxPx / approxCharWidth);
  if (maxChars <= 2) return '';
  if (text.length <= maxChars) return text;
  return `${text.slice(0, Math.max(1, maxChars - 1))}…`;
}

function isItalicRank(rank: string): boolean {
  const r = rank.toLowerCase();
  return r === 'genus' || r === 'species' || r.startsWith('subspecies');
}

function getRingWidth(maxDepth: number): number {
  return (MAX_RADIUS - CENTER_RADIUS) / maxDepth;
}

function isArcVisible(coords: RectCoords, maxDepth: number): boolean {
  return (
    coords.y1 <= maxDepth + 1 &&
    coords.y0 >= 1 &&
    coords.x1 > coords.x0 + 0.0008
  );
}

function getAvailableLabelWidth(
  coords: RectCoords,
  ringWidth: number,
  orientation: LabelOrientation
): number {
  if (orientation === 'radial') {
    return Math.max(0, ringWidth - 10);
  }
  const angle = coords.x1 - coords.x0;
  const midR = CENTER_RADIUS + ((coords.y0 + coords.y1) / 2 - 1) * ringWidth;
  const outerR = CENTER_RADIUS + (coords.y1 - 1) * ringWidth;
  const secantSpan = 2 * Math.sqrt(Math.max(0, outerR * outerR - midR * midR));
  const arcSpan = midR * angle;
  return Math.max(0, Math.min(arcSpan, secantSpan) - 10);
}

function isLabelVisible(
  coords: RectCoords,
  maxDepth: number,
  labelFontSize: number,
  orientation: LabelOrientation
): boolean {
  if (coords.y1 > maxDepth + 1 || coords.y0 < 1) return false;
  const angle = coords.x1 - coords.x0;
  if (angle <= 0.0008) return false;
  const ringWidth = getRingWidth(maxDepth);

  if (orientation === 'radial') {
    if (angle <= MIN_LABEL_ANGLE_RAD) return false;
    const midR = CENTER_RADIUS + ((coords.y0 + coords.y1) / 2 - 1) * ringWidth;
    const chordLength = midR * angle;
    return chordLength >= labelFontSize * 1.15;
  }

  if (ringWidth < labelFontSize * 1.15) return false;
  const maxWidth = getAvailableLabelWidth(coords, ringWidth, 'tangential');
  return maxWidth >= labelFontSize * 1.7;
}

function getLabelTransform(
  coords: RectCoords,
  ringWidth: number,
  orientation: LabelOrientation
): string {
  const xDeg = (((coords.x0 + coords.x1) / 2) * 180) / Math.PI;
  const yR = CENTER_RADIUS + ((coords.y0 + coords.y1) / 2 - 1) * ringWidth;

  if (orientation === 'radial') {
    const flip = xDeg < 180 ? 0 : 180;
    return `rotate(${xDeg - 90}) translate(${yR},0) rotate(${flip})`;
  }

  const tangentRot = xDeg > 90 && xDeg < 270 ? -90 : 90;
  return `rotate(${xDeg - 90}) translate(${yR},0) rotate(${tangentRot})`;
}

function formatLabelText(
  name: string,
  coords: RectCoords,
  ringWidth: number,
  fontSize: number,
  orientation: LabelOrientation
): string {
  const maxWidth = getAvailableLabelWidth(coords, ringWidth, orientation);
  return truncateLabel(name, maxWidth, fontSize);
}

export const SunburstChart: React.FC<SunburstChartProps> = ({
  data,
  unit,
  paletteId,
  maxDepth,
  labelFontSize,
  labelOrientation,
  searchQuery,
  onMatchCountChange,
  onExcludeTaxon,
  onRestoreAll,
  svgRef,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const focusNodeRef = useRef<SunburstNode | null>(null);
  const zoomToNodeRef = useRef<((node: SunburstNode) => void) | null>(null);
  const labelOrientationRef = useRef<LabelOrientation>(labelOrientation);
  labelOrientationRef.current = labelOrientation;
  const onExcludeTaxonRef = useRef(onExcludeTaxon);
  onExcludeTaxonRef.current = onExcludeTaxon;
  const searchStateRef = useRef<{
    hasSearch: boolean;
    matchedUids: Set<string>;
    ancestorOfMatchUids: Set<string>;
  }>({
    hasSearch: false,
    matchedUids: new Set(),
    ancestorOfMatchUids: new Set(),
  });

  const [viewScale, setViewScale] = useState(1);
  const [breadcrumbs, setBreadcrumbs] = useState<SunburstNode[]>([]);
  const [focusSummary, setFocusSummary] = useState<{
    name: string;
    rank: string;
    pct: number;
    value: number;
    canZoomOut: boolean;
  }>({
    name: 'Root',
    rank: 'Root',
    pct: 100,
    value: 0,
    canZoomOut: false,
  });

  const [tooltip, setTooltip] = useState<TooltipState>({
    visible: false,
    x: 0,
    y: 0,
    name: '',
    rank: '',
    color: '#3C5488',
    value: 0,
    directValue: 0,
    pctOfTotal: 0,
    pctOfParent: 0,
    parentName: '',
  });

  // Build D3 hierarchy, partition layout, and hierarchical journal colors
  const rootNode = useMemo(() => {
    const hierarchy = d3
      .hierarchy<TaxonNode>(data)
      .sum((d) => Math.max(0, d.value))
      .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));

    const partition = d3
      .partition<TaxonNode>()
      .size([2 * Math.PI, hierarchy.height + 1]);

    const partitioned = partition(hierarchy) as SunburstNode;

    // Eliminate blank wedge/staircase gaps left by d3.partition when internal nodes
    // carry direct-assigned reads alongside children: keep each parent's true angular
    // width (clade abundance) and seamlessly span its children across [x0, x1].
    const stretchChildrenToParent = (parent: SunburstNode): void => {
      const children = parent.children as SunburstNode[] | undefined;
      if (!children || children.length === 0) return;

      const parentSpan = parent.x1 - parent.x0;
      const totalChildValue = children.reduce((acc, c) => acc + (c.value ?? 0), 0);

      if (parentSpan > 0 && totalChildValue > 0) {
        let cursor = parent.x0;
        for (const child of children) {
          const share = ((child.value ?? 0) / totalChildValue) * parentSpan;
          child.x0 = cursor;
          child.x1 = cursor + share;
          cursor = child.x1;
          stretchChildrenToParent(child);
        }
        // Snap final child's x1 to parent.x1 to prevent floating-point micro-gaps
        children[children.length - 1].x1 = parent.x1;
      }
    };
    stretchChildrenToParent(partitioned);

    const totalVal = partitioned.value || 1;

    // Smart major-branch color assignment:
    // If a single top-level domain (e.g., Bacteria) represents > 65% of the sample and has children,
    // assign distinct palette colors to its Phyla + any other non-Unclassified domains.
    const topChildren = (partitioned.children ?? []) as SunburstNode[];
    const dominantDomain = topChildren.find(
      (c) =>
        c.data.rank !== 'Unclassified' &&
        (c.value ?? 0) / totalVal > 0.65 &&
        (c.children?.length ?? 0) >= 2
    );

    const colorAnchors: SunburstNode[] = [];
    if (dominantDomain) {
      for (const child of topChildren) {
        if (child === dominantDomain) {
          for (const phylum of (child.children ?? []) as SunburstNode[]) {
            if (phylum.data.rank !== 'Unclassified') {
              colorAnchors.push(phylum);
            }
          }
        } else if (child.data.rank !== 'Unclassified') {
          colorAnchors.push(child);
        }
      }
    } else {
      for (const child of topChildren) {
        if (child.data.rank !== 'Unclassified') {
          colorAnchors.push(child);
        }
      }
    }

    const anchorColorMap = new Map<SunburstNode, string>();
    colorAnchors.forEach((anchor, idx) => {
      anchorColorMap.set(anchor, getBranchColor(paletteId, idx, colorAnchors.length));
    });

    partitioned.each((node) => {
      const n = node as SunburstNode;
      n.uid = n
        .ancestors()
        .reverse()
        .map((a) => `${a.depth}:${a.data.name}`)
        .join('/');

      n.current = { x0: n.x0, x1: n.x1, y0: n.y0, y1: n.y1 };
      n.target = { x0: n.x0, x1: n.x1, y0: n.y0, y1: n.y1 };

      if (n.depth === 0) {
        n.fillColor = '#FFFFFF';
        return;
      }

      if (
        n.data.rank === 'Unclassified' ||
        n.data.name.toLowerCase() === 'unclassified'
      ) {
        n.fillColor = UNCLASSIFIED_COLOR;
        return;
      }

      if (dominantDomain && n === dominantDomain) {
        n.fillColor = '#475569';
        return;
      }

      // Walk up ancestors to find assigned palette anchor
      let anchor: SunburstNode | null = null;
      let curr: SunburstNode | null = n;
      while (curr) {
        if (anchorColorMap.has(curr)) {
          anchor = curr;
          break;
        }
        curr = curr.parent as SunburstNode | null;
      }

      if (anchor) {
        const baseColor = anchorColorMap.get(anchor)!;
        const relDepth = Math.max(0, n.depth - anchor.depth);
        n.fillColor = deriveChildColor(baseColor, relDepth);
      } else {
        n.fillColor = '#94A3B8';
      }
    });

    return partitioned;
  }, [data, paletteId]);

  // Compute search matches & ancestor sets
  const { matchedUids, ancestorOfMatchUids, hasSearch } = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return {
        matchedUids: new Set<string>(),
        ancestorOfMatchUids: new Set<string>(),
        hasSearch: false,
      };
    }

    const matched = new Set<string>();
    const ancestors = new Set<string>();

    rootNode.descendants().forEach((d) => {
      if (d.depth === 0) return;
      const node = d as SunburstNode;
      if (node.data.name.toLowerCase().includes(q)) {
        matched.add(node.uid);
        let p = node.parent as SunburstNode | null;
        while (p && p.depth > 0) {
          ancestors.add(p.uid);
          p = p.parent as SunburstNode | null;
        }
      }
    });

    return {
      matchedUids: matched,
      ancestorOfMatchUids: ancestors,
      hasSearch: true,
    };
  }, [rootNode, searchQuery]);

  searchStateRef.current = { hasSearch, matchedUids, ancestorOfMatchUids };

  useEffect(() => {
    onMatchCountChange?.(hasSearch ? matchedUids.size : -1);
  }, [hasSearch, matchedUids.size, onMatchCountChange]);

  // Render and update D3 Sunburst
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    const totalSampleVal = rootNode.value || 1;
    const ringWidth = getRingWidth(maxDepth);
    const initialOrientation = labelOrientationRef.current;

    // Reset focus to root when dataset/palette/depth rebuilds
    focusNodeRef.current = rootNode;
    setBreadcrumbs([rootNode]);
    setFocusSummary({
      name: rootNode.data.name,
      rank: rootNode.data.rank,
      pct: 100,
      value: totalSampleVal,
      canZoomOut: false,
    });

    const arcGenerator = d3
      .arc<RectCoords>()
      .startAngle((d) => d.x0)
      .endAngle((d) => d.x1)
      .padAngle(0)
      .innerRadius((d) => CENTER_RADIUS + Math.max(0, d.y0 - 1) * ringWidth)
      .outerRadius((d) =>
        Math.max(
          CENTER_RADIUS + Math.max(0, d.y0 - 1) * ringWidth,
          CENTER_RADIUS + Math.min(maxDepth, d.y1 - 1) * ringWidth
        )
      );

    const g = svg.append('g').attr('class', 'sunburst-root');

    const descendants = rootNode.descendants().slice(1) as SunburstNode[];

    // Render arcs
    const pathSelection = g
      .append('g')
      .attr('class', 'sunburst-arcs')
      .selectAll<SVGPathElement, SunburstNode>('path')
      .data(descendants, (d) => d.uid)
      .join('path')
      .attr('fill', (d) => d.fillColor)
      .attr('stroke', '#FFFFFF')
      .attr('stroke-width', 1)
      .attr('fill-opacity', (d) => (isArcVisible(d.current, maxDepth) ? 0.96 : 0))
      .attr('pointer-events', (d) => (isArcVisible(d.current, maxDepth) ? 'auto' : 'none'))
      .attr('d', (d) => arcGenerator(d.current) ?? '')
      .style('cursor', 'pointer')
      .on('click', (_event, d) => {
        zoomToNode(d);
      })
      .on('contextmenu', (event: MouseEvent, d) => {
        if (!onExcludeTaxonRef.current) return;
        event.preventDefault();
        setTooltip((prev) => ({ ...prev, visible: false }));
        onExcludeTaxonRef.current(d.data.name);
      })
      .on('mouseenter', function (event: MouseEvent, d) {
        d3.select(this)
          .attr('stroke', '#0F172A')
          .attr('stroke-width', 1.4);

        const nodeVal = d.value ?? 0;
        const parentVal = d.parent?.value || totalSampleVal;
        const rect = containerRef.current?.getBoundingClientRect();
        const relX = rect ? event.clientX - rect.left : event.clientX;
        const relY = rect ? event.clientY - rect.top : event.clientY;

        setTooltip({
          visible: true,
          x: relX,
          y: relY,
          name: d.data.name,
          rank: d.data.rank,
          color: d.fillColor,
          value: nodeVal,
          directValue: d.data.value,
          pctOfTotal: (nodeVal / totalSampleVal) * 100,
          pctOfParent: (nodeVal / parentVal) * 100,
          parentName: d.parent?.data.name ?? 'Root',
          taxId: d.data.taxId,
        });
      })
      .on('mousemove', (event: MouseEvent) => {
        const rect = containerRef.current?.getBoundingClientRect();
        const relX = rect ? event.clientX - rect.left : event.clientX;
        const relY = rect ? event.clientY - rect.top : event.clientY;
        setTooltip((prev) => (prev.visible ? { ...prev, x: relX, y: relY } : prev));
      })
      .on('mouseleave', function (_event, d) {
        const s = searchStateRef.current;
        const isMatched = s.hasSearch && s.matchedUids.has(d.uid);
        d3.select(this)
          .attr('stroke', isMatched ? '#0F172A' : '#FFFFFF')
          .attr('stroke-width', isMatched ? 1.5 : 1);
        setTooltip((prev) => ({ ...prev, visible: false }));
      });

    // Render radial labels with smart non-overlapping visibility & ellipsis truncation
    const labelSelection = g
      .append('g')
      .attr('class', 'sunburst-labels')
      .attr('pointer-events', 'none')
      .attr('text-anchor', 'middle')
      .style('user-select', 'none')
      .selectAll<SVGTextElement, SunburstNode>('text')
      .data(descendants, (d) => d.uid)
      .join('text')
      .attr('dy', '0.35em')
      .attr('font-size', `${labelFontSize}px`)
      .attr('font-weight', (d) => (d.depth <= 2 ? 600 : 500))
      .attr('font-style', (d) => (isItalicRank(d.data.rank) ? 'italic' : 'normal'))
      .attr('fill', (d) => getContrastingTextColor(d.fillColor))
      .attr('fill-opacity', (d) =>
        isLabelVisible(d.current, maxDepth, labelFontSize, initialOrientation) ? 0.95 : 0
      )
      .attr('transform', (d) => getLabelTransform(d.current, ringWidth, initialOrientation))
      .text((d) =>
        formatLabelText(d.data.name, d.current, ringWidth, labelFontSize, initialOrientation)
      );

    // Center interactive hub circle (click to zoom up one level)
    const centerGroup = g
      .append('g')
      .attr('class', 'sunburst-center')
      .style('cursor', 'pointer')
      .on('click', () => {
        const currentFocus = focusNodeRef.current;
        if (currentFocus && currentFocus.parent) {
          zoomToNode(currentFocus.parent as SunburstNode);
        }
      });

    centerGroup
      .append('circle')
      .attr('r', CENTER_RADIUS - 3)
      .attr('fill', '#FFFFFF')
      .attr('stroke', '#E2E8F0')
      .attr('stroke-width', 1.5);

    const centerRankText = centerGroup
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('y', -22)
      .attr('font-size', '10px')
      .attr('font-weight', 600)
      .attr('letter-spacing', '0.08em')
      .attr('fill', '#64748B')
      .text(rootNode.data.rank.toUpperCase());

    const centerNameText = centerGroup
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('y', 2)
      .attr('font-size', '15px')
      .attr('font-weight', 700)
      .attr('fill', '#0F172A')
      .text(truncateLabel(rootNode.data.name, CENTER_RADIUS * 1.65, 15));

    const centerPctText = centerGroup
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('y', 22)
      .attr('font-size', '12px')
      .attr('font-weight', 500)
      .attr('fill', '#475569')
      .text('100%');

    const centerHintText = centerGroup
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('y', 42)
      .attr('font-size', '9.5px')
      .attr('font-weight', 500)
      .attr('fill', '#94A3B8')
      .text('');

    function zoomToNode(p: SunburstNode): void {
      focusNodeRef.current = p;
      const ancestors = p.ancestors().reverse() as SunburstNode[];
      setBreadcrumbs(ancestors);

      const pVal = p.value ?? 0;
      const pPct = (pVal / totalSampleVal) * 100;
      const canUp = Boolean(p.parent);

      setFocusSummary({
        name: p.data.name,
        rank: p.data.rank,
        pct: pPct,
        value: pVal,
        canZoomOut: canUp,
      });

      // Update center SVG labels (included in SVG/PNG export!)
      centerRankText.text(p.data.rank.toUpperCase());
      centerNameText
        .attr('font-style', isItalicRank(p.data.rank) ? 'italic' : 'normal')
        .text(truncateLabel(p.data.name, CENTER_RADIUS * 1.68, 14) || p.data.name.slice(0, 10));
      centerPctText.text(formatPct(pPct));
      centerHintText.text(canUp ? 'Click to zoom out' : '');

      rootNode.each((d) => {
        const node = d as SunburstNode;
        const span = Math.max(p.x1 - p.x0, 1e-9);
        node.target = {
          x0: Math.max(0, Math.min(1, (node.x0 - p.x0) / span)) * 2 * Math.PI,
          x1: Math.max(0, Math.min(1, (node.x1 - p.x0) / span)) * 2 * Math.PI,
          y0: Math.max(0, node.y0 - p.depth),
          y1: Math.max(0, node.y1 - p.depth),
        };
      });

      const t = g
        .transition()
        .duration(650)
        .ease(d3.easeCubicInOut) as unknown as d3.Transition<
        d3.BaseType,
        unknown,
        null,
        undefined
      >;

      pathSelection
        .transition(t)
        .tween('data', (d) => {
          const i = d3.interpolate(d.current, d.target);
          return (time: number) => {
            d.current = i(time);
          };
        })
        .filter(function (d) {
          const currOpacity = Number(this.getAttribute('fill-opacity') || 0);
          return currOpacity > 0 || isArcVisible(d.target, maxDepth);
        })
        .attr('fill-opacity', (d) => {
          if (!isArcVisible(d.target, maxDepth)) return 0;
          const s = searchStateRef.current;
          if (!s.hasSearch) return 0.96;
          if (s.matchedUids.has(d.uid)) return 1;
          if (s.ancestorOfMatchUids.has(d.uid)) return 0.45;
          return 0.14;
        })
        .attr('pointer-events', (d) => (isArcVisible(d.target, maxDepth) ? 'auto' : 'none'))
        .attrTween('d', (d) => () => arcGenerator(d.current) ?? '');

      const currentOrientation = labelOrientationRef.current;

      labelSelection
        .filter(function (d) {
          const currOpacity = Number(this.getAttribute('fill-opacity') || 0);
          return (
            currOpacity > 0 ||
            isLabelVisible(d.target, maxDepth, labelFontSize, currentOrientation)
          );
        })
        .text((d) =>
          formatLabelText(d.data.name, d.target, ringWidth, labelFontSize, currentOrientation)
        )
        .transition(t)
        .attr('fill-opacity', (d) => {
          if (!isLabelVisible(d.target, maxDepth, labelFontSize, currentOrientation)) return 0;
          const s = searchStateRef.current;
          if (!s.hasSearch) return 0.95;
          if (s.matchedUids.has(d.uid)) return 1;
          return 0.2;
        })
        .attrTween('transform', (d) => () =>
          getLabelTransform(d.current, ringWidth, currentOrientation)
        );
    }

    zoomToNodeRef.current = zoomToNode;
  }, [rootNode, maxDepth, labelFontSize, svgRef]);

  // Smoothly update label orientation (radial vs tangential) without resetting zoom
  useEffect(() => {
    labelOrientationRef.current = labelOrientation;
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const svg = d3.select(svgEl);
    const ringWidth = getRingWidth(maxDepth);

    svg
      .selectAll<SVGTextElement, SunburstNode>('.sunburst-labels text')
      .text((d) =>
        formatLabelText(d.data.name, d.current, ringWidth, labelFontSize, labelOrientation)
      )
      .transition()
      .duration(280)
      .ease(d3.easeCubicInOut)
      .attr('transform', (d) => getLabelTransform(d.current, ringWidth, labelOrientation))
      .attr('fill-opacity', (d) => {
        if (!isLabelVisible(d.current, maxDepth, labelFontSize, labelOrientation)) return 0;
        const s = searchStateRef.current;
        if (!s.hasSearch) return 0.95;
        if (s.matchedUids.has(d.uid)) return 1;
        return 0.2;
      });
  }, [labelOrientation, maxDepth, labelFontSize, svgRef]);

  // Apply real-time search highlighting smoothly without resetting zoom state
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const svg = d3.select(svgEl);
    const currentOrientation = labelOrientationRef.current;

    svg
      .selectAll<SVGPathElement, SunburstNode>('.sunburst-arcs path')
      .transition()
      .duration(220)
      .attr('fill-opacity', (d) => {
        if (!isArcVisible(d.current, maxDepth)) return 0;
        if (!hasSearch) return 0.96;
        if (matchedUids.has(d.uid)) return 1;
        if (ancestorOfMatchUids.has(d.uid)) return 0.45;
        return 0.14;
      })
      .attr('stroke', (d) => (hasSearch && matchedUids.has(d.uid) ? '#0F172A' : '#FFFFFF'))
      .attr('stroke-width', (d) => (hasSearch && matchedUids.has(d.uid) ? 1.5 : 1));

    svg
      .selectAll<SVGTextElement, SunburstNode>('.sunburst-labels text')
      .transition()
      .duration(220)
      .attr('fill-opacity', (d) => {
        if (!isLabelVisible(d.current, maxDepth, labelFontSize, currentOrientation)) return 0;
        if (!hasSearch) return 0.95;
        if (matchedUids.has(d.uid)) return 1;
        return 0.2;
      });
  }, [hasSearch, matchedUids, ancestorOfMatchUids, maxDepth, labelFontSize, svgRef]);

  // Keep tooltip clamped within container bounds
  const tooltipStyle = useMemo<React.CSSProperties>(() => {
    const containerWidth = containerRef.current?.clientWidth ?? 800;
    const containerHeight = containerRef.current?.clientHeight ?? 700;
    const cardW = 264;
    const cardH = 175;
    const offset = 16;

    const left =
      tooltip.x + offset + cardW > containerWidth
        ? Math.max(8, tooltip.x - cardW - offset)
        : tooltip.x + offset;
    const top =
      tooltip.y + offset + cardH > containerHeight
        ? Math.max(8, tooltip.y - cardH - offset)
        : tooltip.y + offset;

    return { left, top };
  }, [tooltip.x, tooltip.y]);

  return (
    <div
      ref={containerRef}
      className="relative flex flex-col w-full h-full bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden"
    >
      {/* Top Breadcrumb Navigation Bar */}
      <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-slate-100 bg-slate-50/60 min-h-[50px]">
        <nav
          aria-label="Taxonomy breadcrumb"
          className="flex items-center flex-wrap gap-1 text-xs"
        >
          {breadcrumbs.map((node, idx) => {
            const isLast = idx === breadcrumbs.length - 1;
            return (
              <React.Fragment key={node.uid}>
                {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
                <button
                  type="button"
                  onClick={() => zoomToNodeRef.current?.(node)}
                  className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md transition-colors cursor-pointer ${
                    isLast
                      ? 'bg-slate-900 text-white font-medium shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 font-medium'
                  }`}
                >
                  {idx === 0 && <Home className="w-3 h-3" />}
                  {idx > 0 && (
                    <span
                      className="w-2 h-2 rounded-full shrink-0 border border-black/10"
                      style={{ backgroundColor: node.fillColor }}
                    />
                  )}
                  <span className={isItalicRank(node.data.rank) ? 'italic' : ''}>
                    {node.data.name}
                  </span>
                </button>
              </React.Fragment>
            );
          })}
        </nav>

        {focusSummary.canZoomOut && (
          <button
            type="button"
            onClick={() => zoomToNodeRef.current?.(rootNode)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:border-slate-300 rounded-md transition-colors shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Reset Zoom
          </button>
        )}
      </div>

      {/* Main SVG Stage */}
      <div className="relative flex-1 overflow-auto min-h-[480px]">
        <div className="min-w-full min-h-full flex items-center justify-center p-3 sm:p-5">
          {(rootNode.value ?? 0) <= 0 ? (
            <div className="text-center max-w-xs space-y-3 py-12">
              <p className="text-sm font-semibold text-slate-800">
                All taxa are currently excluded
              </p>
              <p className="text-xs text-slate-500">
                Restore one or more excluded taxa to view the sunburst chart.
              </p>
              {onRestoreAll && (
                <button
                  type="button"
                  onClick={onRestoreAll}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restore All Taxa
                </button>
              )}
            </div>
          ) : (
            <div
              className="shrink-0 transition-all duration-200 ease-out"
              style={{
                width: `${Math.round(680 * viewScale)}px`,
                height: `${Math.round(680 * viewScale)}px`,
                maxWidth: viewScale <= 1 ? '100%' : undefined,
              }}
            >
              <svg
                ref={svgRef}
                viewBox={`${-HALF_VIEW} ${-HALF_VIEW} ${SVG_VIEW_SIZE} ${SVG_VIEW_SIZE}`}
                className="w-full h-full select-none"
                role="img"
                aria-label="Interactive taxonomic abundance sunburst chart"
              />
            </div>
          )}
        </div>

        {/* Floating Canvas Zoom Controls */}
        {(rootNode.value ?? 0) > 0 && (
          <div className="sticky bottom-3 left-full mr-3 mb-1 w-fit inline-flex items-center gap-0.5 rounded-xl bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-md p-1 z-10">
            <button
              type="button"
              onClick={() =>
                setViewScale((s) =>
                  Math.max(MIN_VIEW_SCALE, Number((s - VIEW_SCALE_STEP).toFixed(2)))
                )
              }
              disabled={viewScale <= MIN_VIEW_SCALE}
              title="Zoom out"
              aria-label="Zoom out"
              className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-35 disabled:hover:bg-transparent transition-colors cursor-pointer"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewScale(1)}
              title="Reset to 100%"
              className="px-2 py-1 rounded-lg text-[11px] font-mono font-semibold text-slate-700 hover:bg-slate-100 transition-colors min-w-[46px] text-center cursor-pointer"
            >
              {Math.round(viewScale * 100)}%
            </button>
            <button
              type="button"
              onClick={() =>
                setViewScale((s) =>
                  Math.min(MAX_VIEW_SCALE, Number((s + VIEW_SCALE_STEP).toFixed(2)))
                )
              }
              disabled={viewScale >= MAX_VIEW_SCALE}
              title="Zoom in"
              aria-label="Zoom in"
              className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-35 disabled:hover:bg-transparent transition-colors cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Subtle Footer Legend Hint */}
      <div className="px-5 py-2.5 border-t border-slate-100 bg-slate-50/40 flex items-center justify-between text-[11px] text-slate-500">
        <span>
          Focus:{' '}
          <strong className="text-slate-700 font-semibold">{focusSummary.name}</strong> (
          {formatAbundance(focusSummary.value, unit)})
        </span>
        <span className="hidden sm:inline">
          Click to zoom · Center to zoom out · Right-click sector to exclude
        </span>
      </div>

      {/* Floating Editorial Tooltip */}
      {tooltip.visible && (
        <div
          style={tooltipStyle}
          className="pointer-events-none absolute z-30 w-[264px] rounded-xl bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-xl p-3.5 text-slate-900"
        >
          <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-100">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-3 h-3 rounded-sm shrink-0 border border-black/10 mt-0.5"
                style={{ backgroundColor: tooltip.color }}
              />
              <div className="min-w-0">
                <div
                  className={`text-sm font-semibold text-slate-900 leading-snug break-words ${
                    isItalicRank(tooltip.rank) ? 'italic' : ''
                  }`}
                >
                  {tooltip.name}
                </div>
                {tooltip.taxId && (
                  <div className="text-[10px] font-mono text-slate-400">
                    TaxID: {tooltip.taxId}
                  </div>
                )}
              </div>
            </div>
            <span className="px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-slate-100 text-slate-600 rounded shrink-0">
              {tooltip.rank}
            </span>
          </div>

          <div className="mt-2.5 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Share of sample</span>
              <span className="font-mono font-semibold text-slate-900">
                {formatPct(tooltip.pctOfTotal)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500 truncate">
                Share of {tooltip.parentName}
              </span>
              <span className="font-mono font-medium text-slate-700 shrink-0">
                {formatPct(tooltip.pctOfParent)}
              </span>
            </div>
            <div className="flex items-center justify-between pt-1 border-t border-slate-100">
              <span className="text-slate-500">Clade abundance</span>
              <span className="font-mono font-medium text-slate-800">
                {formatAbundance(tooltip.value, unit)}
              </span>
            </div>
            {tooltip.directValue > 0 && tooltip.directValue < tooltip.value && (
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400">Direct assigned</span>
                <span className="font-mono text-slate-500">
                  {formatAbundance(tooltip.directValue, unit)}
                </span>
              </div>
            )}
            {onExcludeTaxon && (
              <div className="pt-1.5 border-t border-slate-100 text-[10px] text-slate-400">
                Right-click sector to exclude this taxon
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
