/**
 * Bảng màu Cytoscape.js đồng bộ với hệ thống Forest Emerald (Tối) & Sage Porcelain (Sáng).
 * Đảm bảo độ tương phản rõ ràng trên cả nút thường lẫn nút mờ khi lọc chặng.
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
  darkBorder: "#78a690",
  darkBg: "#254a3a",
  lightBorder: "#7da28e",
  lightBg: "#ffffff",
};

const MEDIA_GEN_NODE = {
  darkBorder: "#62b5c9",
  darkBg: "#1e3f45",
  lightBorder: "#2f7889",
  lightBg: "#eef7f9",
};

export const NODE_TYPE_META: Record<string, TypeMeta> = {
  ask: { short: "Đầu vào", ...STANDARD_NODE },
  media: { short: "Tệp mẫu", ...STANDARD_NODE },
  text: { short: "Văn bản", ...STANDARD_NODE },
  if: {
    short: "Cổng duyệt",
    darkBorder: "#f5989d",
    darkBg: "#3d2226",
    lightBorder: "#b42e25",
    lightBg: "#fdf1f0",
  },
  agent: {
    short: "Tác tử",
    darkBorder: "#7fe0b2",
    darkBg: "#1b4335",
    lightBorder: "#1b5e43",
    lightBg: "#ebf7f0",
  },
  foreach: {
    short: "Vòng lặp",
    darkBorder: "#f3c971",
    darkBg: "#3a301d",
    lightBorder: "#9a5713",
    lightBg: "#fdf5e8",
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
  const len = cleanNodeLabel(node.label).length;
  const width = Math.min(268, Math.max(206, 172 + Math.round(len * 1.45)));
  const lines = Math.max(2, Math.ceil(len / 24) + 1);
  return { width, height: Math.max(70, 32 + lines * 18) };
}

export function buildWorkflowElements(
  spec: WorkflowSpec,
  stages: StageDef[],
  isLight = false,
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

interface GraphPalette {
  textFg: string;
  parentBg: string;
  parentBorder: string;
  parentFg: string;
  selectedBg: string;
  selectedBorder: string;
  edgeBase: string;
  thenColor: string;
  elseColor: string;
  labelBg: string;
  dimmedNodeOpacity: number;
  dimmedParentOpacity: number;
}

function getGraphPalette(isLight: boolean): GraphPalette {
  if (isLight) {
    return {
      textFg: "#11291f",
      parentBg: "#d8ebe0",
      parentBorder: "#3f6b54",
      parentFg: "#0f291e",
      selectedBg: "#e5f3f7",
      selectedBorder: "#1f6c7d",
      edgeBase: "#638573",
      thenColor: "#1b5e43",
      elseColor: "#a6261e",
      labelBg: "#f5fbf7",
      dimmedNodeOpacity: 0.56,
      dimmedParentOpacity: 0.84,
    };
  }
  return {
    textFg: "#f4faf6",
    parentBg: "#173126",
    parentBorder: "#9ec6ac",
    parentFg: "#e6f5ec",
    selectedBg: "#184956",
    selectedBorder: "#9bd9f0",
    edgeBase: "#8fb3a1",
    thenColor: "#86e6b6",
    elseColor: "#fca5a5",
    labelBg: "#173126",
    dimmedNodeOpacity: 0.58,
    dimmedParentOpacity: 0.82,
  };
}

function buildNodeStyles(p: GraphPalette): StylesheetJsonBlock[] {
  return [
    {
      selector: "node",
      style: {
        "background-color": "data(bgColor)",
        "border-width": 1.4,
        "border-color": "data(borderColor)",
        shape: "round-rectangle",
        width: "data(width)",
        height: "data(height)",
        label: "data(label)",
        "font-family": '"Be Vietnam Pro", "Plus Jakarta Sans", sans-serif',
        "font-size": 12,
        "font-weight": 500,
        color: p.textFg,
        "text-wrap": "wrap",
        "text-max-width": "232px",
        "text-valign": "center",
        "text-halign": "center",
        "line-height": 1.38,
        padding: "10px",
        "transition-property": "opacity, border-width, background-color",
        "transition-duration": 140,
      },
    },
    { selector: "node[nodeType = 'if']", style: { "border-width": 2.1 } },
    {
      selector: "node:parent",
      style: {
        "background-color": p.parentBg,
        "background-opacity": 0.72,
        "border-color": p.parentBorder,
        "border-style": "dashed",
        "border-width": 1.4,
        "text-valign": "top",
        "text-halign": "center",
        "text-margin-y": -8,
        "font-size": 12,
        "font-weight": 600,
        color: p.parentFg,
        "text-max-width": "340px",
        padding: "30px",
        "min-width": "270px",
        "min-height": "116px",
      },
    },
    {
      selector: "node:selected",
      style: { "border-color": p.selectedBorder, "border-width": 2.6, "background-color": p.selectedBg },
    },
    // Giữ độ mờ vừa phải để nhãn của nút ngoài chặng lọc và tiêu đề vòng lặp vẫn đọc rõ
    { selector: "node.is-dimmed", style: { opacity: p.dimmedNodeOpacity } },
    { selector: "node:parent.is-dimmed", style: { opacity: p.dimmedParentOpacity } },
    { selector: "node.is-highlighted", style: { "border-width": 2.3, opacity: 1 } },
  ];
}

function buildEdgeStyles(p: GraphPalette): StylesheetJsonBlock[] {
  const portLabelBase = {
    label: "data(portLabel)",
    "font-family": '"Be Vietnam Pro", sans-serif',
    "font-size": 11,
    "font-weight": 600,
    "text-background-color": p.labelBg,
    "text-background-opacity": 0.96,
    "text-background-padding": "3px",
    "text-rotation": "autorotate" as const,
  };
  return [
    {
      selector: "edge",
      style: {
        "curve-style": "bezier",
        width: 1.45,
        "line-color": p.edgeBase,
        "target-arrow-color": p.edgeBase,
        "target-arrow-shape": "triangle",
        "arrow-scale": 0.88,
        opacity: 0.9,
        "transition-property": "opacity, width",
        "transition-duration": 140,
      },
    },
    {
      selector: "edge[port = 'then']",
      style: {
        width: 2.0,
        "line-color": p.thenColor,
        "target-arrow-color": p.thenColor,
        "line-style": "solid",
        color: p.thenColor,
        ...portLabelBase,
      },
    },
    {
      selector: "edge[port = 'else']",
      style: {
        width: 1.9,
        "line-color": p.elseColor,
        "target-arrow-color": p.elseColor,
        "line-style": "dashed",
        "line-dash-pattern": [5, 4],
        color: p.elseColor,
        ...portLabelBase,
      },
    },
    { selector: "edge.is-dimmed", style: { opacity: 0.34 } },
    { selector: "edge.is-highlighted", style: { width: 2.4, opacity: 1 } },
  ];
}

/** Kết hợp bảng màu nút và cạnh Cytoscape theo giao diện Sáng/Tối. */
export function buildWorkflowStylesheet(isLight = false): StylesheetJsonBlock[] {
  const palette = getGraphPalette(isLight);
  return [...buildNodeStyles(palette), ...buildEdgeStyles(palette)];
}
