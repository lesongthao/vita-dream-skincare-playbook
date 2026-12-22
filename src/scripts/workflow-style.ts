/**
 * Bảng màu bản vẽ kỹ thuật phẳng (Swiss Architectural Schematic) cho đồ thị Cytoscape.js.
 * Dùng phông IBM Plex Sans, tiết chế còn 4 nhóm sắc độ mực in kỹ thuật (0 cầu vồng neon AI).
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
  darkBorder: string;
  darkBg: string;
  lightBorder: string;
  lightBg: string;
}

const STANDARD_NODE = {
  darkBorder: "#5E5B54",
  darkBg: "#20201E",
  lightBorder: "#9A958B",
  lightBg: "#FFFFFF",
};

const MEDIA_GEN_NODE = {
  darkBorder: "#78736A",
  darkBg: "#252421",
  lightBorder: "#736F68",
  lightBg: "#FAF9F6",
};

export const NODE_TYPE_META: Record<string, TypeMeta> = {
  ask: { short: "Đầu vào", ...STANDARD_NODE },
  media: { short: "Tệp mẫu", ...STANDARD_NODE },
  text: { short: "Văn bản", ...STANDARD_NODE },
  if: {
    short: "Cổng duyệt",
    darkBorder: "#D9655D",
    darkBg: "#291C1B",
    lightBorder: "#A6261E",
    lightBg: "#FCF5F4",
  },
  agent: {
    short: "Tác tử",
    darkBorder: "#6CC096",
    darkBg: "#19241F",
    lightBorder: "#1E6B47",
    lightBg: "#F3F8F5",
  },
  foreach: {
    short: "Vòng lặp",
    darkBorder: "#C89656",
    darkBg: "#221F1A",
    lightBorder: "#8F5112",
    lightBg: "#F7F3EC",
  },
  image: { short: "Sinh ảnh", ...MEDIA_GEN_NODE },
  video: { short: "Sinh video", ...MEDIA_GEN_NODE },
  speech: { short: "Giọng đọc", ...MEDIA_GEN_NODE },
  music: { short: "Nhạc nền", ...MEDIA_GEN_NODE },
};

export function getTypeMeta(type: string): TypeMeta {
  return NODE_TYPE_META[type] ?? { short: type, ...STANDARD_NODE };
}

export function findStageForNode(nodeId: string, stages: StageDef[]): StageDef | undefined {
  return stages.find((s) => s.nodeIds.includes(nodeId));
}

function cleanNodeLabel(raw: string): string {
  return raw.replace(/\s*\u00b7\s*/g, ": ");
}

function wrapDisplayLabel(node: WorkflowNode): string {
  const meta = getTypeMeta(node.type);
  const cfg = node.config ?? {};
  const extras: string[] = [];
  if (typeof cfg.aspectRatio === "string") extras.push(cfg.aspectRatio);
  if (typeof cfg.durationSeconds === "number") extras.push(`${cfg.durationSeconds}s`);
  const tag = extras.length > 0 ? `${meta.short} (${extras.join(", ")})` : meta.short;
  return `${tag}\n${cleanNodeLabel(node.label)}`;
}

function estimateNodeSize(node: WorkflowNode): { width: number; height: number } {
  const cleaned = cleanNodeLabel(node.label);
  const len = cleaned.length;
  const width = Math.min(268, Math.max(206, 172 + Math.round(len * 1.45)));
  const lines = Math.max(2, Math.ceil(len / 24) + 1);
  const height = Math.max(70, 32 + lines * 18);
  return { width, height };
}

export function buildWorkflowElements(
  spec: WorkflowSpec,
  stages: StageDef[],
  isLight = true,
): ElementDefinition[] {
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
        label: isCompound ? `Vòng lặp: ${cleanNodeLabel(n.label)}` : wrapDisplayLabel(n),
        nodeType: n.type,
        stageId: stage?.id ?? "",
        isCompound,
        borderColor: isLight ? meta.lightBorder : meta.darkBorder,
        bgColor: isLight ? meta.lightBg : meta.darkBg,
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
        portLabel: e.port === "then" ? "đạt" : e.port === "else" ? "chặn" : "",
        raw: e,
      },
    });
  }

  return elements;
}

export function buildWorkflowStylesheet(isLight = true): StylesheetJsonBlock[] {
  const textFg = isLight ? "#181816" : "#F2EFE9";
  const parentBg = isLight ? "#F3EFE6" : "#1D1C19";
  const parentBorder = isLight ? "#9A8B74" : "#6E6557";
  const parentFg = isLight ? "#4D4A44" : "#C4BFB5";
  const selectedBg = isLight ? "#F2EDE7" : "#2B2622";
  const selectedBorder = isLight ? "#181816" : "#F2EFE9";
  const edgeBase = isLight ? "#8C877E" : "#706C64";
  const thenColor = isLight ? "#1E6B47" : "#7CC4A1";
  const elseColor = isLight ? "#A6261E" : "#E88780";
  const labelBg = isLight ? "#FAF9F6" : "#161614";

  return [
    {
      selector: "node",
      style: {
        "background-color": "data(bgColor)",
        "border-width": 1.3,
        "border-color": "data(borderColor)",
        shape: "round-rectangle",
        width: "data(width)",
        height: "data(height)",
        label: "data(label)",
        "font-family": '"IBM Plex Sans", -apple-system, sans-serif',
        "font-size": 12,
        "font-weight": 500,
        color: textFg,
        "text-wrap": "wrap",
        "text-max-width": "234px",
        "text-valign": "center",
        "text-halign": "center",
        "line-height": 1.38,
        padding: "10px",
        "transition-property": "opacity, border-width, background-color",
        "transition-duration": 140,
      },
    },
    {
      selector: "node[nodeType = 'if']",
      style: { "border-width": 2 },
    },
    {
      selector: "node:parent",
      style: {
        "background-color": parentBg,
        "background-opacity": 0.65,
        "border-color": parentBorder,
        "border-style": "dashed",
        "border-width": 1.3,
        "text-valign": "top",
        "text-halign": "center",
        "text-margin-y": -8,
        "font-size": 12,
        "font-weight": 600,
        color: parentFg,
        "text-max-width": "340px",
        padding: "30px",
        "min-width": "270px",
        "min-height": "116px",
      },
    },
    {
      selector: "node:selected",
      style: {
        "border-color": selectedBorder,
        "border-width": 2.4,
        "background-color": selectedBg,
      },
    },
    { selector: "node.is-dimmed", style: { opacity: 0.42 } },
    { selector: "node.is-highlighted", style: { "border-width": 2.2, opacity: 1 } },
    {
      selector: "edge",
      style: {
        "curve-style": "bezier",
        width: 1.35,
        "line-color": edgeBase,
        "target-arrow-color": edgeBase,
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
        width: 1.9,
        "line-color": thenColor,
        "target-arrow-color": thenColor,
        "line-style": "solid",
        label: "data(portLabel)",
        "font-family": '"IBM Plex Sans", sans-serif',
        "font-size": 11,
        "font-weight": 600,
        color: thenColor,
        "text-background-color": labelBg,
        "text-background-opacity": 0.94,
        "text-background-padding": "2px",
        "text-rotation": "autorotate",
      },
    },
    {
      selector: "edge[port = 'else']",
      style: {
        width: 1.8,
        "line-color": elseColor,
        "target-arrow-color": elseColor,
        "line-style": "dashed",
        "line-dash-pattern": [5, 4],
        label: "data(portLabel)",
        "font-family": '"IBM Plex Sans", sans-serif',
        "font-size": 11,
        "font-weight": 600,
        color: elseColor,
        "text-background-color": labelBg,
        "text-background-opacity": 0.94,
        "text-background-padding": "2px",
        "text-rotation": "autorotate",
      },
    },
    { selector: "edge.is-dimmed", style: { opacity: 0.28 } },
    { selector: "edge.is-highlighted", style: { width: 2.3, opacity: 1 } },
  ];
}
