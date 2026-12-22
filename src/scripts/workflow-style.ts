/**
 * Định nghĩa kiểu node, ước lượng kích thước nhãn tiếng Việt, dựng phần tử và stylesheet
 * cho đồ thị Cytoscape.js + cytoscape-dagre (không hardcode tọa độ).
 */

import type { ElementDefinition, StylesheetJsonBlock } from "cytoscape";
import type { WorkflowNode, WorkflowSpec } from "@/utils/loadPlaybookData";

export interface StageDef {
  id: string;
  label: string;
  shortLabel: string;
  nodeIds: string[];
}

export interface TypeMeta {
  short: string;
  border: string;
  badgeBg: string;
  badgeText: string;
}

export const NODE_TYPE_META: Record<string, TypeMeta> = {
  ask: { short: "ASK", border: "#6C5B4D", badgeBg: "#F3EEE8", badgeText: "#4A3F35" },
  media: { short: "MEDIA", border: "#7A6A58", badgeBg: "#F3EEE8", badgeText: "#554738" },
  text: { short: "TEXT", border: "#4F5D75", badgeBg: "#EDF1F6", badgeText: "#364155" },
  if: { short: "IF GATE", border: "#8C4B52", badgeBg: "#F5EBEC", badgeText: "#733C42" },
  agent: { short: "AGENT", border: "#3B6653", badgeBg: "#EDF5F0", badgeText: "#2F6F4E" },
  foreach: { short: "FOREACH", border: "#9A6418", badgeBg: "#FAF2E6", badgeText: "#7E5111" },
  image: { short: "IMAGE", border: "#8C4B52", badgeBg: "#F5EBEC", badgeText: "#8C4B52" },
  video: { short: "VIDEO", border: "#6F4E63", badgeBg: "#F4EEF2", badgeText: "#5A3D50" },
  speech: { short: "SPEECH", border: "#556B7A", badgeBg: "#EEF3F6", badgeText: "#3E515E" },
  music: { short: "MUSIC", border: "#6B6756", badgeBg: "#F2F1EB", badgeText: "#4E4B3D" },
};

export function getTypeMeta(type: string): TypeMeta {
  return (
    NODE_TYPE_META[type] ?? {
      short: type.toUpperCase(),
      border: "#665E57",
      badgeBg: "#F3EEE8",
      badgeText: "#1F1D1B",
    }
  );
}

export function findStageForNode(nodeId: string, stages: StageDef[]): StageDef | undefined {
  return stages.find((s) => s.nodeIds.includes(nodeId));
}

function wrapDisplayLabel(node: WorkflowNode): string {
  const meta = getTypeMeta(node.type);
  const cfg = node.config ?? {};
  const extras: string[] = [];
  if (typeof cfg.aspectRatio === "string") extras.push(cfg.aspectRatio);
  if (typeof cfg.durationSeconds === "number") extras.push(`${cfg.durationSeconds}s`);
  if (typeof cfg.maxRetries === "number") extras.push(`retry≤${cfg.maxRetries}`);
  if (typeof cfg.max_auto_retries === "number") extras.push(`CB≤${cfg.max_auto_retries}`);
  const header = extras.length > 0 ? `[${meta.short} · ${extras.join(" ")}]` : `[${meta.short}]`;
  return `${header}\n${node.label}`;
}

function estimateNodeSize(node: WorkflowNode): { width: number; height: number } {
  const len = node.label.length;
  const width = Math.min(255, Math.max(195, 165 + Math.round(len * 1.45)));
  const lines = Math.max(2, Math.ceil(len / 26) + 1);
  const height = Math.max(66, 30 + lines * 18);
  return { width, height };
}

export function buildWorkflowElements(spec: WorkflowSpec, stages: StageDef[]): ElementDefinition[] {
  const nodes = spec.workflow.graph.nodes;
  const edges = spec.workflow.graph.edges;
  const compoundIds = new Set(nodes.filter((n) => n.parentId).map((n) => n.parentId as string));
  const elements: ElementDefinition[] = [];

  for (const n of nodes) {
    const meta = getTypeMeta(n.type);
    const stage = findStageForNode(n.id, stages);
    const isCompound = compoundIds.has(n.id);
    const size = estimateNodeSize(n);

    elements.push({
      data: {
        id: n.id,
        parent: n.parentId || undefined,
        label: isCompound ? `[FOREACH] ${n.label}` : wrapDisplayLabel(n),
        nodeType: n.type,
        stageId: stage?.id ?? "",
        isCompound,
        borderColor: meta.border,
        badgeBg: meta.badgeBg,
        width: size.width,
        height: size.height,
        raw: n,
      },
    });
  }

  for (const e of edges) {
    elements.push({
      data: {
        id: e.id,
        source: e.source,
        target: e.target,
        port: e.port ?? "",
        portLabel: e.port === "then" ? "then" : e.port === "else" ? "else" : "",
        raw: e,
      },
    });
  }

  return elements;
}

export function buildWorkflowStylesheet(): StylesheetJsonBlock[] {
  return [
    {
      selector: "node",
      style: {
        "background-color": "#FFFFFF",
        "border-width": 1.6,
        "border-color": "data(borderColor)",
        shape: "round-rectangle",
        width: "data(width)",
        height: "data(height)",
        label: "data(label)",
        "font-family": '"Be Vietnam Pro", system-ui, sans-serif',
        "font-size": 11.5,
        "font-weight": 500,
        color: "#1F1D1B",
        "text-wrap": "wrap",
        "text-max-width": "224px",
        "text-valign": "center",
        "text-halign": "center",
        "line-height": 1.38,
        padding: "10px",
        "transition-property": "opacity, border-width, background-color",
        "transition-duration": 140,
      },
    },
    { selector: "node[nodeType = 'if']", style: { "background-color": "#FDF8F8", "border-width": 2.2 } },
    { selector: "node[nodeType = 'agent']", style: { "background-color": "#F7FBF8" } },
    {
      selector: "node:parent",
      style: {
        "background-color": "#F3EEE8",
        "background-opacity": 0.72,
        "border-color": "#B3A699",
        "border-style": "dashed",
        "border-width": 1.5,
        "text-valign": "top",
        "text-halign": "center",
        "text-margin-y": -8,
        "font-size": 11.5,
        "font-weight": 600,
        color: "#7E5111",
        "text-max-width": "320px",
        padding: "30px",
        "min-width": "260px",
        "min-height": "110px",
      },
    },
    {
      selector: "node:selected",
      style: { "border-color": "#8C4B52", "border-width": 3, "background-color": "#F5EBEC" },
    },
    { selector: "node.is-dimmed", style: { opacity: 0.22 } },
    { selector: "node.is-highlighted", style: { "border-width": 2.8, opacity: 1 } },
    {
      selector: "edge",
      style: {
        "curve-style": "bezier",
        width: 1.4,
        "line-color": "#9B9186",
        "target-arrow-color": "#9B9186",
        "target-arrow-shape": "triangle",
        "arrow-scale": 0.85,
        opacity: 0.88,
        "transition-property": "opacity, width",
        "transition-duration": 140,
      },
    },
    {
      selector: "edge[port = 'then']",
      style: {
        width: 2.1,
        "line-color": "#2F6F4E",
        "target-arrow-color": "#2F6F4E",
        "line-style": "solid",
        label: "data(portLabel)",
        "font-family": "ui-monospace, monospace",
        "font-size": 10,
        "font-weight": 600,
        color: "#2F6F4E",
        "text-background-color": "#FAF8F5",
        "text-background-opacity": 0.96,
        "text-background-padding": "2px",
        "text-rotation": "autorotate",
      },
    },
    {
      selector: "edge[port = 'else']",
      style: {
        width: 2.1,
        "line-color": "#A63A3A",
        "target-arrow-color": "#A63A3A",
        "line-style": "dashed",
        "line-dash-pattern": [6, 4],
        label: "data(portLabel)",
        "font-family": "ui-monospace, monospace",
        "font-size": 10,
        "font-weight": 600,
        color: "#A63A3A",
        "text-background-color": "#FAF8F5",
        "text-background-opacity": 0.96,
        "text-background-padding": "2px",
        "text-rotation": "autorotate",
      },
    },
    { selector: "edge.is-dimmed", style: { opacity: 0.14 } },
    { selector: "edge.is-highlighted", style: { width: 2.6, opacity: 1 } },
  ];
}
