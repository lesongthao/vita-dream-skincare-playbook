/**
 * Bảng màu, kích thước nhãn tiếng Việt và stylesheet cho đồ thị Cytoscape.js + cytoscape-dagre.
 * Tự động đổi bảng màu rõ nét theo chế độ Tối (mặc định) và Sáng mà không làm mờ chữ.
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
  badgeBg: string;
  badgeText: string;
}

export const NODE_TYPE_META: Record<string, TypeMeta> = {
  ask: {
    short: "Đầu vào",
    darkBorder: "#A78BFA",
    darkBg: "#231952",
    lightBorder: "#6D28D9",
    lightBg: "#F5F3FF",
    badgeBg: "rgba(139, 92, 246, 0.2)",
    badgeText: "#C4B5FD",
  },
  media: {
    short: "Tệp mẫu",
    darkBorder: "#38BDF8",
    darkBg: "#16284C",
    lightBorder: "#0284C7",
    lightBg: "#F0F9FF",
    badgeBg: "rgba(56, 189, 248, 0.18)",
    badgeText: "#7DD3FC",
  },
  text: {
    short: "Văn bản",
    darkBorder: "#94A3B8",
    darkBg: "#1E243B",
    lightBorder: "#475569",
    lightBg: "#F8FAFC",
    badgeBg: "rgba(148, 163, 184, 0.2)",
    badgeText: "#CBD5E1",
  },
  if: {
    short: "Cổng duyệt",
    darkBorder: "#FB7185",
    darkBg: "#3B1534",
    lightBorder: "#E11D48",
    lightBg: "#FFF1F2",
    badgeBg: "rgba(251, 113, 133, 0.22)",
    badgeText: "#FDA4AF",
  },
  agent: {
    short: "Tác tử",
    darkBorder: "#34D399",
    darkBg: "#133232",
    lightBorder: "#059669",
    lightBg: "#ECFDF5",
    badgeBg: "rgba(16, 185, 129, 0.2)",
    badgeText: "#6EE7B7",
  },
  foreach: {
    short: "Vòng lặp",
    darkBorder: "#FBBF24",
    darkBg: "#2C2218",
    lightBorder: "#D97706",
    lightBg: "#FFFBEB",
    badgeBg: "rgba(245, 158, 11, 0.2)",
    badgeText: "#FCD34D",
  },
  image: {
    short: "Sinh ảnh",
    darkBorder: "#F472B6",
    darkBg: "#32173D",
    lightBorder: "#DB2777",
    lightBg: "#FDF2F8",
    badgeBg: "rgba(244, 114, 182, 0.2)",
    badgeText: "#F9A8D4",
  },
  video: {
    short: "Sinh video",
    darkBorder: "#C084FC",
    darkBg: "#2B174A",
    lightBorder: "#9333EA",
    lightBg: "#FAF5FF",
    badgeBg: "rgba(192, 132, 252, 0.2)",
    badgeText: "#D8B4FE",
  },
  speech: {
    short: "Giọng đọc",
    darkBorder: "#2DD4BF",
    darkBg: "#132F38",
    lightBorder: "#0D9488",
    lightBg: "#F0FDFA",
    badgeBg: "rgba(45, 212, 191, 0.2)",
    badgeText: "#5EEAD4",
  },
  music: {
    short: "Nhạc nền",
    darkBorder: "#818CF8",
    darkBg: "#1E1F4D",
    lightBorder: "#4F46E5",
    lightBg: "#EEF2FF",
    badgeBg: "rgba(129, 140, 248, 0.2)",
    badgeText: "#A5B4FC",
  },
};

export function getTypeMeta(type: string): TypeMeta {
  return (
    NODE_TYPE_META[type] ?? {
      short: type,
      darkBorder: "#A78BFA",
      darkBg: "#1E1742",
      lightBorder: "#64748B",
      lightBg: "#FFFFFF",
      badgeBg: "rgba(148, 163, 184, 0.2)",
      badgeText: "#CBD5E1",
    }
  );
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
  return `[${tag}]\n${cleanNodeLabel(node.label)}`;
}

function estimateNodeSize(node: WorkflowNode): { width: number; height: number } {
  const cleaned = cleanNodeLabel(node.label);
  const len = cleaned.length;
  const width = Math.min(272, Math.max(210, 175 + Math.round(len * 1.5)));
  const lines = Math.max(2, Math.ceil(len / 24) + 1);
  const height = Math.max(74, 34 + lines * 19);
  return { width, height };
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

export function buildWorkflowStylesheet(isLight = false): StylesheetJsonBlock[] {
  const textFg = isLight ? "#0F172A" : "#FFFFFF";
  const parentBg = isLight ? "#FEF3C7" : "#22193F";
  const parentBorder = isLight ? "#D97706" : "#FBBF24";
  const parentFg = isLight ? "#92400E" : "#FDE68A";
  const selectedBg = isLight ? "#EDE9FE" : "#3B2382";
  const selectedBorder = isLight ? "#5B21B6" : "#E9D5FF";
  const edgeBase = isLight ? "#64748B" : "#94A3B8";
  const thenColor = isLight ? "#059669" : "#34D399";
  const elseColor = isLight ? "#E11D48" : "#FB7185";
  const labelBg = isLight ? "#F8FAFC" : "#120C29";

  return [
    {
      selector: "node",
      style: {
        "background-color": "data(bgColor)",
        "border-width": 1.8,
        "border-color": "data(borderColor)",
        shape: "round-rectangle",
        width: "data(width)",
        height: "data(height)",
        label: "data(label)",
        "font-family": '"Plus Jakarta Sans", "Be Vietnam Pro", system-ui, sans-serif',
        "font-size": 12.5,
        "font-weight": 600,
        color: textFg,
        "text-wrap": "wrap",
        "text-max-width": "238px",
        "text-valign": "center",
        "text-halign": "center",
        "line-height": 1.4,
        padding: "12px",
        "transition-property": "opacity, border-width, background-color",
        "transition-duration": 140,
      },
    },
    {
      selector: "node[nodeType = 'if']",
      style: { "border-width": 2.6 },
    },
    {
      selector: "node:parent",
      style: {
        "background-color": parentBg,
        "background-opacity": isLight ? 0.55 : 0.48,
        "border-color": parentBorder,
        "border-style": "dashed",
        "border-width": 1.8,
        "text-valign": "top",
        "text-halign": "center",
        "text-margin-y": -8,
        "font-size": 12.5,
        "font-weight": 700,
        color: parentFg,
        "text-max-width": "340px",
        padding: "32px",
        "min-width": "270px",
        "min-height": "116px",
      },
    },
    {
      selector: "node:selected",
      style: {
        "border-color": selectedBorder,
        "border-width": 3.2,
        "background-color": selectedBg,
      },
    },
    { selector: "node.is-dimmed", style: { opacity: 0.2 } },
    { selector: "node.is-highlighted", style: { "border-width": 3, opacity: 1 } },
    {
      selector: "edge",
      style: {
        "curve-style": "bezier",
        width: 1.6,
        "line-color": edgeBase,
        "target-arrow-color": edgeBase,
        "target-arrow-shape": "triangle",
        "arrow-scale": 0.9,
        opacity: 0.86,
        "transition-property": "opacity, width",
        "transition-duration": 140,
      },
    },
    {
      selector: "edge[port = 'then']",
      style: {
        width: 2.3,
        "line-color": thenColor,
        "target-arrow-color": thenColor,
        "line-style": "solid",
        label: "data(portLabel)",
        "font-family": '"Inter", "Be Vietnam Pro", sans-serif',
        "font-size": 11,
        "font-weight": 700,
        color: thenColor,
        "text-background-color": labelBg,
        "text-background-opacity": 0.94,
        "text-background-padding": "3px",
        "text-rotation": "autorotate",
      },
    },
    {
      selector: "edge[port = 'else']",
      style: {
        width: 2.2,
        "line-color": elseColor,
        "target-arrow-color": elseColor,
        "line-style": "dashed",
        "line-dash-pattern": [6, 4],
        label: "data(portLabel)",
        "font-family": '"Inter", "Be Vietnam Pro", sans-serif',
        "font-size": 11,
        "font-weight": 700,
        color: elseColor,
        "text-background-color": labelBg,
        "text-background-opacity": 0.94,
        "text-background-padding": "3px",
        "text-rotation": "autorotate",
      },
    },
    { selector: "edge.is-dimmed", style: { opacity: 0.14 } },
    { selector: "edge.is-highlighted", style: { width: 2.8, opacity: 1 } },
  ];
}
