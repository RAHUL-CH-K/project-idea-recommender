import { useMemo, useState } from 'react';
import { ZoomIn, ZoomOut } from 'lucide-react';
import type { ProjectRecommendation } from '../types/index.ts';

interface GraphNode {
  id: string;
  label: string;
  kind: 'project' | 'skill-matched' | 'skill-missing' | 'tech' | 'related';
  x: number;
  y: number;
  projectId?: string;
}

interface ProjectIntelligenceGraphProps {
  project: ProjectRecommendation;
  allProjects: ProjectRecommendation[];
  onOpenProject: (projectId: string) => void;
}

export function ProjectIntelligenceGraph({
  project,
  allProjects,
  onOpenProject,
}: ProjectIntelligenceGraphProps) {
  const [filter, setFilter] = useState<'all' | 'skills' | 'tech' | 'related'>('all');
  const [zoom, setZoom] = useState<number>(1);
  const [selectedNodeId, setSelectedNodeId] = useState<string>('center');

  const relatedProjects = useMemo(() => {
    const projectTech = new Set(project.technologies.map((t) => t.toLowerCase()));
    return allProjects
      .filter((p) => p.id !== project.id)
      .map((p) => {
        const overlap = p.technologies.filter((t) =>
          projectTech.has(t.toLowerCase()),
        ).length;
        const sameDomain = p.domain === project.domain ? 2 : 0;
        return { project: p, score: overlap + sameDomain };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((item) => item.project);
  }, [project, allProjects]);

  const nodes = useMemo<GraphNode[]>(() => {
    const list: GraphNode[] = [
      {
        id: 'center',
        label: project.title.length > 26 ? `${project.title.slice(0, 24)}…` : project.title,
        kind: 'project',
        x: 320,
        y: 170,
      },
    ];

    if (filter === 'all' || filter === 'skills') {
      const skills = project.requiredSkills.slice(0, 5);
      skills.forEach((skill, idx) => {
        const matched = project.matchedSkills.includes(skill);
        const angle = -Math.PI * 0.85 + (idx / Math.max(1, skills.length - 1)) * Math.PI * 0.7;
        list.push({
          id: `skill-${skill}`,
          label: skill,
          kind: matched ? 'skill-matched' : 'skill-missing',
          x: 320 + Math.cos(angle) * 185,
          y: 170 + Math.sin(angle) * 125,
        });
      });
    }

    if (filter === 'all' || filter === 'tech') {
      const techs = project.technologies.slice(0, 4);
      techs.forEach((tech, idx) => {
        const angle = Math.PI * 0.15 + (idx / Math.max(1, techs.length - 1)) * Math.PI * 0.65;
        list.push({
          id: `tech-${tech}`,
          label: tech,
          kind: 'tech',
          x: 320 + Math.cos(angle) * 195,
          y: 170 + Math.sin(angle) * 125,
        });
      });
    }

    if (filter === 'all' || filter === 'related') {
      relatedProjects.forEach((rel, idx) => {
        const yPos = 75 + idx * 95;
        list.push({
          id: `rel-${rel.id}`,
          label: rel.title.length > 22 ? `${rel.title.slice(0, 20)}…` : rel.title,
          kind: 'related',
          x: 545,
          y: yPos,
          projectId: rel.id,
        });
      });
    }

    return list;
  }, [project, relatedProjects, filter]);

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) ?? nodes[0];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'skills', 'tech', 'related'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-lg border px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                filter === tab
                  ? 'border-violet-500/40 bg-violet-500/15 text-white'
                  : 'border-white/[0.08] bg-[#0B0B10] text-zinc-400 hover:text-white'
              }`}
            >
              {tab === 'all' ? 'All Nodes' : tab}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Zoom out graph"
            onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.1).toFixed(2))))}
            className="rounded-lg border border-white/[0.08] bg-[#0B0B10] p-1.5 text-zinc-400 hover:text-white"
          >
            <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <span className="font-mono text-[11px] text-zinc-400">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            aria-label="Zoom in graph"
            onClick={() => setZoom((z) => Math.min(1.25, Number((z + 0.1).toFixed(2))))}
            className="rounded-lg border border-white/[0.08] bg-[#0B0B10] p-1.5 text-zinc-400 hover:text-white"
          >
            <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Interactive SVG Graph */}
      <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#08080C] p-3">
        <svg
          viewBox="0 0 640 340"
          role="img"
          aria-label={`Project relationship graph for ${project.title}`}
          className="h-64 w-full select-none sm:h-72"
        >
          <g transform={`translate(320 170) scale(${zoom}) translate(-320 -170)`}>
            {nodes
              .filter((n) => n.id !== 'center')
              .map((node) => (
                <line
                  key={`edge-${node.id}`}
                  x1={320}
                  y1={170}
                  x2={node.x}
                  y2={node.y}
                  stroke={
                    node.kind === 'skill-matched'
                      ? 'rgba(16,185,129,0.4)'
                      : node.kind === 'skill-missing'
                        ? 'rgba(245,158,11,0.4)'
                        : node.kind === 'related'
                          ? 'rgba(59,130,246,0.4)'
                          : 'rgba(139,92,246,0.35)'
                  }
                  strokeWidth={selectedNode.id === node.id ? 2 : 1.2}
                />
              ))}

            {nodes.map((node) => {
              const isCenter = node.id === 'center';
              const isSelected = selectedNode.id === node.id;
              const fill = isCenter
                ? '#1E1B4B'
                : node.kind === 'skill-matched'
                  ? '#064E3B'
                  : node.kind === 'skill-missing'
                    ? '#451A03'
                    : node.kind === 'related'
                      ? '#172554'
                      : '#181824';
              const stroke = isSelected
                ? '#FFFFFF'
                : node.kind === 'skill-matched'
                  ? '#10B981'
                  : node.kind === 'skill-missing'
                    ? '#F59E0B'
                    : node.kind === 'related'
                      ? '#60A5FA'
                      : '#8B5CF6';

              return (
                <g
                  key={node.id}
                  onClick={() => {
                    setSelectedNodeId(node.id);
                    if (node.projectId) {
                      onOpenProject(node.projectId);
                    }
                  }}
                  className="cursor-pointer"
                >
                  <rect
                    x={node.x - (isCenter ? 84 : 62)}
                    y={node.y - 16}
                    width={isCenter ? 168 : 124}
                    height={32}
                    rx={10}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={isSelected ? 1.8 : 1}
                  />
                  <text
                    x={node.x}
                    y={node.y + 4}
                    textAnchor="middle"
                    fill="#F4F4F5"
                    fontSize={isCenter ? 11 : 10}
                    fontWeight={isCenter ? 600 : 500}
                  >
                    {node.label}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* Accessible Legend & Keyboard-Accessible Related Project List */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] text-zinc-400">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400" /> Matched Skill
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-400" /> Missing Skill
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-violet-400" /> Stack Tech
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-blue-400" /> Related Project (click to open)
          </span>
        </div>
        {relatedProjects.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {relatedProjects.map((rel) => (
              <button
                key={rel.id}
                type="button"
                onClick={() => onOpenProject(rel.id)}
                className="rounded-md border border-white/[0.08] bg-[#0B0B10] px-2.5 py-1 text-[11px] text-blue-300 hover:border-blue-400/50 hover:text-white"
              >
                Open: {rel.title}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
