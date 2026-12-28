import React, { useEffect, useRef, useState } from 'react';
import { analysisToGraph, GraphNode } from '../utils/analysisToGraph';

type ResumeIntelligenceMapProps = {
  analysis: {
    atsScore: number;
    strengths: string[];
    improvements: string[];
    matchedKeywords: string[];
    missingKeywords: string[];
    summary: string;
  };
  selectedNodeId?: string;
  onSkillSelect?: (skill: string) => void;
  onNodeSelect?: (node: GraphNode | null) => void;
};

const CATEGORY_COLORS: Record<
  string,
  { fill: string; stroke: string; glow: string; text: string; gradientStart: string; gradientEnd: string }
> = {
  resume:       { fill: '#7c3aed', stroke: '#c084fc', glow: 'rgba(168,85,247,0.5)', text: '#f3e8ff', gradientStart: '#9333ea', gradientEnd: '#581c87' },
  matched:      { fill: '#059669', stroke: '#34d399', glow: 'rgba(52,211,153,0.5)', text: '#d1fae5', gradientStart: '#10b981', gradientEnd: '#064e3b' },
  missing:      { fill: '#dc2626', stroke: '#f87171', glow: 'rgba(248,113,113,0.5)', text: '#fee2e2', gradientStart: '#ef4444', gradientEnd: '#7f1d1d' },
  strengths:    { fill: '#0284c7', stroke: '#38bdf8', glow: 'rgba(56,189,248,0.5)', text: '#e0f2fe', gradientStart: '#0ea5e9', gradientEnd: '#075985' },
  improvements: { fill: '#d97706', stroke: '#fbbf24', glow: 'rgba(251,191,36,0.5)', text: '#fef3c7', gradientStart: '#f59e0b', gradientEnd: '#78350f' },
};

function getColor(category: string) {
  return CATEGORY_COLORS[category] ?? { fill: '#52525b', stroke: '#a1a1aa', glow: 'rgba(161,161,170,0.4)', text: '#e4e4e7', gradientStart: '#71717a', gradientEnd: '#27272a' };
}

export const ResumeIntelligenceMap: React.FC<ResumeIntelligenceMapProps> = ({
  analysis,
  selectedNodeId,
  onSkillSelect,
  onNodeSelect,
}) => {
  const [hoverNodeId, setHoverNodeId] = useState<string | null>(null);

  const mapRef = useRef<HTMLDivElement>(null);
  const previousSelection = useRef<string | undefined>(undefined);

  useEffect(() => {
    const previousId = previousSelection.current;
    previousSelection.current = selectedNodeId;
    if (!previousId || selectedNodeId) return;

    // The drawer may have stayed open while the list and graph swapped visibility.
    const targets = mapRef.current?.querySelectorAll<HTMLButtonElement | SVGGElement>(
      `[data-node-id="${CSS.escape(previousId)}"]`,
    );
    targets?.forEach((target) => {
      if (target.getClientRects().length) target.focus();
    });
  }, [selectedNodeId]);

  const { nodes, links } = analysisToGraph(analysis);

  const width = 980;
  const height = 650;
  const cx = width / 2;
  const cy = height / 2;

  // Separate node types
  const categoryNodes = nodes.filter((n) => n.id !== 'resume' && !n.id.includes('-'));
  const itemNodes = nodes.filter((n) => n.id.includes('-'));

  // Position categories evenly around center
  const categoryRadius = 220;
  const positioned: Record<string, { x: number; y: number; dirX: number; dirY: number }> = {};
  positioned['resume'] = { x: cx, y: cy, dirX: 0, dirY: 0 };

  // Offset so first category lands at top-center
  const angleOffset = -Math.PI / 2;
  categoryNodes.forEach((cat, i) => {
    const angle = angleOffset + (i / categoryNodes.length) * 2 * Math.PI;
    const dirX = Math.cos(angle);
    const dirY = Math.sin(angle);
    positioned[cat.id] = {
      x: cx + categoryRadius * dirX,
      y: cy + categoryRadius * dirY,
      dirX,
      dirY,
    };
  });

  // Position items in a wide arc around their parent category
  const itemDirMap: Record<string, { dirX: number; dirY: number }> = {};

  categoryNodes.forEach((cat) => {
    const children = itemNodes.filter((n) => n.category === cat.id);
    if (children.length === 0) return;

    const parentPos = positioned[cat.id];
    const awayAngle = Math.atan2(parentPos.y - cy, parentPos.x - cx);
    const spread = Math.min(Math.PI * 0.95, children.length * 0.42);
    const startAngle = awayAngle - spread / 2;
    const step = children.length > 1 ? spread / (children.length - 1) : 0;
    const itemDist = 95;

    children.forEach((item, idx) => {
      const angle = startAngle + idx * step;
      const dirX = Math.cos(angle);
      const dirY = Math.sin(angle);
      positioned[item.id] = {
        x: parentPos.x + itemDist * dirX,
        y: parentPos.y + itemDist * dirY,
        dirX,
        dirY,
      };
      itemDirMap[item.id] = { dirX, dirY };
    });
  });

  const isHighlighted = (nodeId: string) => {
    if (!selectedNodeId) return false;
    if (nodeId === selectedNodeId) return true;
    return links.some(
      (l) =>
        (l.source === selectedNodeId && l.target === nodeId) ||
        (l.target === selectedNodeId && l.source === nodeId),
    );
  };

  const handleNodeClick = (node: GraphNode) => {
    if (selectedNodeId === node.id) {
      onNodeSelect?.(null);
    } else {
      onNodeSelect?.(node);
      if (onSkillSelect && (node.category === 'matched' || node.category === 'missing')) {
        onSkillSelect(node.label);
      }
    }
  };

  const nodeLabel = (node: GraphNode) => {
    if (node.id === 'resume') return `${node.label} · ATS ${analysis.atsScore}/100`;
    if (node.id === node.category) return node.label;
    if (node.id.endsWith('-more')) return `${node.category}: ${node.label}`;
    return node.info ?? node.label;
  };

  return (
    <div ref={mapRef} className="@container">
      <div className="grid gap-2 p-4 @min-[900px]:hidden">
        {nodes.map((node) => (
          <button
            key={node.id}
            data-node-id={node.id}
            type="button"
            aria-label={nodeLabel(node)}
            aria-haspopup="dialog"
            onClick={() => handleNodeClick(node)}
            className={`flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-violet-300 ${
              node.id === node.category ? 'bg-white/5 font-semibold' : 'pl-7 text-sm text-zinc-200'
            }`}
          >
            <span
              className="size-3 shrink-0 rounded-full"
              style={{ backgroundColor: getColor(node.category).stroke }}
            />
            <span className="wrap-anywhere">
              {node.id === 'resume' ? nodeLabel(node) : node.label}
            </span>
          </button>
        ))}
      </div>
      <svg
        viewBox={`0 -60 ${width} ${height + 120}`}
        className="mx-auto hidden w-full max-w-[1100px] select-none @min-[900px]:block"
      >
        <defs>
          <radialGradient id="center-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.22" />
            <stop offset="60%" stopColor="#7c3aed" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#7c3aed" stopOpacity="0" />
          </radialGradient>

          {Object.entries(CATEGORY_COLORS).map(([catKey, col]) => (
            <radialGradient
              key={catKey}
              id={`sphere-grad-${catKey}`}
              cx="35%"
              cy="35%"
              r="65%"
            >
              <stop offset="0%" stopColor={col.stroke} stopOpacity="1" />
              <stop offset="45%" stopColor={col.gradientStart} stopOpacity="0.95" />
              <stop offset="100%" stopColor={col.gradientEnd} stopOpacity="1" />
            </radialGradient>
          ))}
        </defs>

        <circle cx={cx} cy={cy} r={230} fill="url(#center-glow)" />

        {/* Links */}
        {links.map((link, i) => {
          const src = positioned[link.source];
          const tgt = positioned[link.target];
          if (!src || !tgt) return null;

          const active =
            selectedNodeId &&
            isHighlighted(link.source) &&
            isHighlighted(link.target);
          const isCategoryLink = link.type === 'contains';

          return (
            <line
              key={i}
              x1={src.x}
              y1={src.y}
              x2={tgt.x}
              y2={tgt.y}
              stroke={active ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.1)'}
              strokeWidth={isCategoryLink ? (active ? 2 : 1.2) : (active ? 1.5 : 0.8)}
              strokeDasharray={isCategoryLink ? undefined : '4 3'}
              className="transition-all duration-300"
            />
          );
        })}

        {/* Nodes */}
        {nodes.map((node) => {
          const pos = positioned[node.id];
          if (!pos) return null;

          const isCenter = node.id === 'resume';
          const isCategory = !isCenter && !node.id.includes('-');
          const active = selectedNodeId ? isHighlighted(node.id) : false;
          const hovered = hoverNodeId === node.id;
          const dimmed = selectedNodeId && !active && !hovered;
          const color = getColor(node.category);

          // Sleek, balanced radii
          const baseRadius = isCenter ? 38 : isCategory ? 22 : 14;
          const r = active || hovered ? baseRadius + 3 : baseRadius;

          // Smart direction-based text offsets
          let labelX = 0;
          let labelY = 0;
          let textAnchor: 'start' | 'middle' | 'end' = 'middle';
          let dominantBaseline: 'auto' | 'central' | 'hanging' = 'central';

          if (isCenter) {
            labelX = 0;
            labelY = r + 18;
            textAnchor = 'middle';
            dominantBaseline = 'hanging';
          } else if (isCategory) {
            // Category text is pushed INWARD toward center so it never hits child arc
            labelX = -pos.dirX * (r + 18);
            labelY = -pos.dirY * (r + 18);
            textAnchor = pos.dirX > 0.4 ? 'end' : pos.dirX < -0.4 ? 'start' : 'middle';
            dominantBaseline = pos.dirY > 0.4 ? 'auto' : pos.dirY < -0.4 ? 'hanging' : 'central';
          } else {
            // Child item text is pushed OUTWARD away from category node
            const itemDir = itemDirMap[node.id] || { dirX: 0, dirY: 1 };
            labelX = itemDir.dirX * (r + 14);
            labelY = itemDir.dirY * (r + 14);
            textAnchor = itemDir.dirX > 0.3 ? 'start' : itemDir.dirX < -0.3 ? 'end' : 'middle';
            dominantBaseline = itemDir.dirY > 0.3 ? 'hanging' : itemDir.dirY < -0.3 ? 'auto' : 'central';
          }

          return (
            <g
              key={node.id}
              transform={`translate(${pos.x},${pos.y})`}
              onMouseEnter={() => setHoverNodeId(node.id)}
              onMouseLeave={() => setHoverNodeId(null)}
              onClick={() => handleNodeClick(node)}
              data-node-id={node.id}
              role="button"
              tabIndex={0}
              aria-label={nodeLabel(node)}
              aria-haspopup="dialog"
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  if (!event.repeat) handleNodeClick(node);
                }
              }}
              className="group cursor-pointer focus-visible:opacity-100! focus-visible:outline-none"
              style={{
                opacity: dimmed ? 0.22 : 1,
                transition: 'transform 0.25s ease-out, opacity 0.25s ease-out',
              }}
            >
              <circle
                r={r + 6}
                fill="none"
                stroke="white"
                strokeWidth={3}
                className="hidden group-focus-visible:block"
              />
              {/* Outer Glow Halo on Hover / Active */}
              {(active || hovered) && (
                <circle
                  r={r + 8}
                  fill="none"
                  stroke={color.stroke}
                  strokeWidth={1.5}
                  opacity={0.5}
                  className="animate-pulse"
                />
              )}

              {/* Ambient Aura */}
              <circle
                r={r + 3}
                fill={color.glow}
                opacity={active || hovered ? 0.7 : 0.35}
                style={{ filter: 'blur(5px)', transition: 'all 0.25s' }}
              />

              {/* Sphere Circle */}
              <circle
                r={r}
                fill={`url(#sphere-grad-${node.category})`}
                stroke={color.stroke}
                strokeWidth={active || hovered ? 2.5 : 1.5}
                style={{
                  filter: active || hovered ? `drop-shadow(0 0 10px ${color.glow})` : `drop-shadow(0 3px 6px rgba(0,0,0,0.5))`,
                  transition: 'all 0.25s ease-out',
                }}
              />

              {/* Center ATS score inside RESUME node */}
              {isCenter && (
                <g className="pointer-events-none select-none">
                  <text
                    y={-3}
                    textAnchor="middle"
                    dominantBaseline="central"
                    className="fill-white text-[13px] font-black tracking-wider"
                  >
                    {analysis.atsScore}
                  </text>
                  <text
                    y={11}
                    textAnchor="middle"
                    dominantBaseline="central"
                    className="fill-violet-200 text-[8px] font-bold tracking-widest uppercase"
                  >
                    ATS
                  </text>
                </g>
              )}

              {/* Label positioned away from collisions */}
              <text
                x={labelX}
                y={labelY}
                textAnchor={textAnchor}
                dominantBaseline={dominantBaseline}
                className={`pointer-events-none select-none font-semibold transition-all duration-200 ${
                  isCenter
                    ? 'text-[12px] fill-violet-200 font-bold'
                    : isCategory
                      ? 'text-[12px] fill-zinc-100 font-bold'
                      : 'text-[10px] fill-zinc-300 font-medium'
                }`}
                style={{
                  textShadow: '0 2px 4px rgba(0,0,0,0.9)',
                }}
              >
                {node.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
