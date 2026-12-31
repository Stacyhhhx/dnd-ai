'use client';

import React, { useState } from 'react';
import {
  Map,
  Compass,
  ScrollText,
  Users,
  CheckCircle2,
  Circle,
  Lock,
  Navigation,
  Flag,
  Swords,
  HelpCircle,
  Sparkles,
} from 'lucide-react';
import type { EventMilestone, MapNode, NpcRecord, QuestItem } from '@/types/dnd';

interface SandboxMapPanelProps {
  mapNodes: MapNode[];
  quests: QuestItem[];
  npcs: NpcRecord[];
  eventNodes: EventMilestone[];
  inCombat: boolean;
  disabled: boolean;
  onTravelToNode: (node: MapNode) => void;
}

type RightTab = 'map' | 'quests' | 'npcs';

export function SandboxMapPanel({
  mapNodes,
  quests,
  npcs,
  eventNodes,
  inCombat,
  disabled,
  onTravelToNode,
}: SandboxMapPanelProps) {
  const [tab, setTab] = useState<RightTab>('map');
  const currentNode = mapNodes.find((n) => n.status === 'current') ?? mapNodes[0];
  const [selectedId, setSelectedId] = useState<string | null>(currentNode?.id ?? null);

  const selectedNode = mapNodes.find((n) => n.id === selectedId) ?? currentNode;
  const canTravelSelected =
    Boolean(selectedNode) &&
    selectedNode?.status !== 'current' &&
    selectedNode?.status !== 'locked' &&
    !inCombat &&
    !disabled &&
    (currentNode?.connectedTo.includes(selectedNode!.id) || selectedNode?.status === 'visited');

  // Deduplicate edges
  const edges: Array<{ from: MapNode; to: MapNode; key: string; locked: boolean }> = [];
  const seen = new Set<string>();
  for (const node of mapNodes) {
    for (const targetId of node.connectedTo) {
      const target = mapNodes.find((n) => n.id === targetId);
      if (!target) continue;
      const pairKey = [node.id, target.id].sort().join('--');
      if (seen.has(pairKey)) continue;
      seen.add(pairKey);
      edges.push({
        from: node,
        to: target,
        key: pairKey,
        locked: node.status === 'locked' || target.status === 'locked',
      });
    }
  }

  const getNodeColor = (node: MapNode) => {
    if (node.status === 'current') return { fill: '#e9c47c', stroke: '#fff3d1' };
    if (node.status === 'visited') return { fill: '#8c6b3f', stroke: '#d4a359' };
    if (node.status === 'discovered') return { fill: '#2a2119', stroke: '#d4a359' };
    return { fill: '#181411', stroke: 'rgba(255,255,255,0.18)' };
  };

  return (
    <div className="flex h-full flex-col">
      {/* Tabs */}
      <div className="mb-3 grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-black/35 p-1">
        {(
          [
            { id: 'map', label: '沙盘地图', icon: Map },
            { id: 'quests', label: '任务事件', icon: ScrollText },
            { id: 'npcs', label: 'NPC 档案', icon: Users },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold transition ${
                active
                  ? 'bg-[#d4a359] text-[#13100e]'
                  : 'text-[#b9aa96] hover:bg-white/5 hover:text-[#f2e8d9]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: INTERACTIVE SANDBOX MAP */}
      {tab === 'map' && (
        <div className="flex min-h-0 flex-1 flex-col space-y-3">
          <div className="relative overflow-hidden rounded-2xl border border-[#d4a359]/30 bg-[#17120e] p-2">
            {/* Subtle compass emblem */}
            <div className="pointer-events-none absolute right-2.5 top-2 flex items-center gap-1 text-[10px] uppercase tracking-widest text-[#847563]">
              <Compass className="h-3.5 w-3.5 text-[#d4a359]/60" />
              <span>N</span>
            </div>

            <svg viewBox="0 0 100 96" className="h-56 w-full select-none">
              <defs>
                <radialGradient id="parchmentGlow" cx="50%" cy="50%" r="60%">
                  <stop offset="0%" stopColor="rgba(212,163,89,0.10)" />
                  <stop offset="100%" stopColor="rgba(19,16,14,0)" />
                </radialGradient>
              </defs>
              <rect x="0" y="0" width="100" height="96" fill="url(#parchmentGlow)" />

              {/* Connections */}
              {edges.map((e) => (
                <line
                  key={e.key}
                  x1={e.from.x}
                  y1={e.from.y}
                  x2={e.to.x}
                  y2={e.to.y}
                  stroke={e.locked ? 'rgba(255,255,255,0.12)' : 'rgba(212,163,89,0.45)'}
                  strokeWidth={e.locked ? '0.6' : '1.1'}
                  strokeDasharray={e.locked ? '2 2' : undefined}
                />
              ))}

              {/* Nodes */}
              {mapNodes.map((node) => {
                const colors = getNodeColor(node);
                const isSelected = selectedNode?.id === node.id;
                const isCurrent = node.status === 'current';
                return (
                  <g
                    key={node.id}
                    onClick={() => setSelectedId(node.id)}
                    className="cursor-pointer"
                  >
                    {isCurrent && (
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r="7.5"
                        fill="none"
                        stroke="#e9c47c"
                        strokeWidth="0.8"
                        opacity="0.65"
                      >
                        <animate attributeName="r" values="5.5;8.5;5.5" dur="2.2s" repeatCount="indefinite" />
                        <animate attributeName="opacity" values="0.8;0.15;0.8" dur="2.2s" repeatCount="indefinite" />
                      </circle>
                    )}
                    {isSelected && (
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r="6.2"
                        fill="none"
                        stroke="#f2e8d9"
                        strokeWidth="0.7"
                        strokeDasharray="1.8 1.2"
                      />
                    )}
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r="4.2"
                      fill={colors.fill}
                      stroke={colors.stroke}
                      strokeWidth="1.2"
                    />
                    <text
                      x={node.x}
                      y={node.y + 9.2}
                      textAnchor="middle"
                      fill={node.status === 'locked' ? '#6c5f50' : isCurrent ? '#ffe3a3' : '#d6c9b7'}
                      fontSize="3.8"
                      fontWeight={isCurrent ? '700' : '500'}
                    >
                      {node.status === 'locked' ? '未知迷雾' : node.name}
                    </text>
                  </g>
                );
              })}
            </svg>

            <div className="mt-1 flex items-center justify-center gap-3 border-t border-white/10 pt-1.5 text-[10px] text-[#9c8c78]">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#e9c47c]" /> 当前位置
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full border border-[#d4a359] bg-[#2a2119]" /> 可探索
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full border border-white/25 bg-[#181411]" /> 迷雾未解锁
              </span>
            </div>
          </div>

          {/* Selected Node Detail Card */}
          {selectedNode && (
            <div className="rounded-xl border border-white/10 bg-black/30 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {selectedNode.status === 'locked' ? (
                    <Lock className="h-3.5 w-3.5 text-[#847563]" />
                  ) : selectedNode.kind === 'boss' || selectedNode.kind === 'combat' ? (
                    <Swords className="h-3.5 w-3.5 text-[#d4823a]" />
                  ) : selectedNode.kind === 'mystery' ? (
                    <HelpCircle className="h-3.5 w-3.5 text-[#9ee6be]" />
                  ) : (
                    <Flag className="h-3.5 w-3.5 text-[#d4a359]" />
                  )}
                  <span className="font-display text-sm font-bold text-[#f2e8d9]">
                    {selectedNode.status === 'locked' ? '未探索的迷雾区域' : selectedNode.name}
                  </span>
                </div>
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-[#e9c47c]">
                  {selectedNode.status === 'current'
                    ? '当前所在'
                    : selectedNode.status === 'visited'
                      ? '已探索'
                      : selectedNode.status === 'discovered'
                        ? '已发现'
                        : '迷雾封锁'}
                </span>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-[#b9aa96]">
                {selectedNode.status === 'locked'
                  ? '该区域尚笼罩在迷雾之中，需先探索前置地点或从剧情中发现线索后解锁。'
                  : selectedNode.description}
              </p>

              {canTravelSelected && (
                <button
                  type="button"
                  onClick={() => onTravelToNode(selectedNode)}
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#d4a359] py-2 text-xs font-bold text-[#13100e] transition hover:bg-[#e9c47c]"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  前往探索「{selectedNode.name}」
                </button>
              )}
              {inCombat && selectedNode.status !== 'current' && (
                <p className="mt-2 text-[11px] text-[#f5b4b4]">战斗进行中无法直接跨区域移动。</p>
              )}
            </div>
          )}

          {/* Recent Event Branch Preview */}
          {eventNodes.length > 0 && (
            <div className="rounded-xl border border-white/10 bg-black/25 p-3">
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#e9c47c]">
                <Sparkles className="h-3 w-3" />
                最新命运分支
              </div>
              <div className="text-xs font-medium text-[#f2e8d9]">
                {eventNodes[eventNodes.length - 1].title}
              </div>
              <p className="mt-0.5 text-[11px] text-[#9c8c78]">
                {eventNodes[eventNodes.length - 1].outcome}
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: QUESTS & EVENT MILESTONE TREE */}
      {tab === 'quests' && (
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
          <div>
            <div className="mb-2 text-xs font-semibold text-[#e9c47c]">当前冒险任务</div>
            <div className="space-y-2">
              {quests.length === 0 ? (
                <p className="text-xs text-[#847563]">暂无记录的任务目标。</p>
              ) : (
                quests.map((q) => (
                  <div
                    key={q.id}
                    className="rounded-xl border border-white/10 bg-black/30 p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-xs font-bold text-[#f2e8d9]">
                        {q.status === 'completed' ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#4ca878]" />
                        ) : (
                          <Circle className="h-3.5 w-3.5 shrink-0 text-[#d4a359]" />
                        )}
                        {q.title}
                      </span>
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] ${
                          q.status === 'completed'
                            ? 'bg-[#3f825f]/25 text-[#9ee6be]'
                            : q.status === 'failed'
                              ? 'bg-[#b83b3b]/25 text-[#f5b4b4]'
                              : 'bg-[#d4a359]/20 text-[#e9c47c]'
                        }`}
                      >
                        {q.status === 'completed' ? '已完成' : q.status === 'failed' ? '失败' : '进行中'}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-[#b9aa96]">
                      {q.objective}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div>
            <div className="mb-2 text-xs font-semibold text-[#e9c47c]">关键事件节点记录</div>
            {eventNodes.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/10 p-4 text-center text-xs text-[#847563]">
                随着你的掷骰与关键抉择，重要剧情分支将在此绘制成史诗编年史。
              </div>
            ) : (
              <div className="relative space-y-3 border-l border-[#d4a359]/35 pl-3.5">
                {eventNodes.map((ev) => (
                  <div key={ev.id} className="relative">
                    <span className="absolute -left-[19px] top-1.5 h-2.5 w-2.5 rounded-full border border-[#13100e] bg-[#d4a359]" />
                    <div className="text-xs font-semibold text-[#f2e8d9]">{ev.title}</div>
                    <p className="mt-0.5 text-[11px] text-[#9c8c78]">{ev.outcome}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: NPC RELATIONS */}
      {tab === 'npcs' && (
        <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto pr-1">
          {npcs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 p-4 text-center text-xs text-[#847563]">
              尚未结识重要 NPC，与世界中的人物交流后将自动记录其立场与好感度。
            </div>
          ) : (
            npcs.map((npc) => {
              const pct = Math.max(0, Math.min(100, Math.round((npc.affinity + 100) / 2)));
              return (
                <div
                  key={npc.id}
                  className="rounded-xl border border-white/10 bg-black/30 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-[#f2e8d9]">{npc.name}</div>
                      <div className="text-[10px] text-[#9c8c78]">{npc.role}</div>
                    </div>
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                        npc.attitude === 'friendly'
                          ? 'bg-[#3f825f]/25 text-[#9ee6be]'
                          : npc.attitude === 'hostile'
                            ? 'bg-[#b83b3b]/25 text-[#f5b4b4]'
                            : 'bg-white/10 text-[#d6c9b7]'
                      }`}
                    >
                      {npc.attitude === 'friendly' ? '友善' : npc.attitude === 'hostile' ? '敌对' : '中立'}
                    </span>
                  </div>
                  <div className="mt-2">
                    <div className="mb-0.5 flex justify-between text-[10px] text-[#847563]">
                      <span>好感度</span>
                      <span className="font-dice text-[#e9c47c]">
                        {npc.affinity > 0 ? `+${npc.affinity}` : npc.affinity}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-black/60">
                      <div
                        className={`h-full rounded-full transition-all ${
                          npc.affinity >= 20
                            ? 'bg-[#4ca878]'
                            : npc.affinity <= -20
                              ? 'bg-[#c84b4b]'
                              : 'bg-[#d4a359]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                  {npc.note && (
                    <p className="mt-2 text-[11px] leading-snug text-[#b9aa96]">{npc.note}</p>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
