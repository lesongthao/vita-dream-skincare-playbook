/**
 * Nạp dữ liệu JSON và Markdown trực tiếp tại thời điểm build từ nguồn chuẩn
 * (`data/romand/` và `assets/romand/`), bảo đảm một nguồn sự thật duy nhất (Single Source of Truth).
 */

import fs from "node:fs";
import path from "node:path";

const PROJECT_ROOT = process.cwd();

export interface ShadePriceRange {
  currency: string;
  list_price_min: number;
  list_price_max: number;
  retail_min: number;
  retail_max: number;
  promo_min: number;
  promo_max: number;
  status: string;
  note: string;
}

export interface ShadeEntry {
  shade_key: string;
  shade_name: string;
  shade_number_new: string;
  shade_number_legacy: string;
  shade_number_note: string;
  gs1_barcode: string;
  undertone: string;
  finish: string;
  color_description_vi: string;
  default_skin_tone: string;
  hex_ref: string;
  lab_ref: { L: number; a: number; b: number; illuminant: string; observer: string };
  color_ref_status: string;
  color_ref_note: string;
  price_vnd_range: ShadePriceRange;
  anchor_packshot_path: string;
  anchor_swatch_path: string;
  legacy_packshot_path: string;
}

export interface SkinToneEntry {
  code: string;
  short_code: string;
  label: string;
  undertone_notes: string;
  lighting_note: string;
}

export interface ChannelEntry {
  code: string;
  label: string;
  primary_in_matrix: boolean;
  aspect_ratio: string;
  ratio_token: string;
  px_size: string;
  max_file_kb: number;
  formats: string[];
  safe_zone: {
    top_px: number;
    bottom_px: number;
    left_px: number;
    right_px: number;
    right_ui_stack_px?: number;
    right_ui_start_y_px?: number;
    top_pct: number;
    bottom_pct: number;
    right_pct: number;
    product_min_coverage_pct?: number;
    background_hex?: string;
    note: string;
  };
  policy_notes: string;
}

export interface SkuTruthPack {
  brand: string;
  line: string;
  sku_version: string;
  short_code: string;
  updated_at: string;
  naming_pattern: string;
  logo_path: string;
  chart_path: string;
  lineup_path: string;
  color_qc_thresholds: {
    standard: string;
    pass_max: number;
    warn_max: number;
    fail_gt: number;
    reference_note: string;
  };
  legacy_version_warning: {
    summary: string;
    comparison: {
      "renewed_3.5g": {
        net_weight_g: number;
        net_weight_oz: number;
        packaging: string;
        finish: string;
        shade_indexing: string;
      };
      "legacy_5.5g": {
        net_weight_g: number;
        net_weight_oz: number;
        packaging: string;
        finish: string;
        shade_indexing: string;
      };
    };
    operational_risks: string[];
    verification_sources: string[];
  };
  shades: ShadeEntry[];
  skin_tones: SkinToneEntry[];
  channels: ChannelEntry[];
  angles: Array<{
    code: string;
    funnel_stage: string;
    label: string;
    objective: string;
    allowed_visuals: string[];
    forbidden_visuals: string[];
  }>;
  approved_claims: string[];
  legal_basis: string[];
  legal_doc_ref_status: string;
}

export interface AnchorManifestItem {
  file: string;
  kind: string;
  shade_key: string;
  version_observed: string;
  source_url: string;
  width: number;
  height: number;
  bytes: number;
  sha256: string;
  verified_visually: boolean;
  notes: string;
}

export interface ComplianceRule {
  id: string;
  severity: "BLOCK" | "WARN";
  category: string;
  legal_ref: string;
  pattern_vi: string;
  pattern_ascii: string;
  examples_bad: string[];
  rewrite_guidance: string;
}

export interface ComplianceRulesPayload {
  version: string;
  updated_at: string;
  scope: string;
  legal_references: Array<{
    code: string;
    title: string;
    effective_date?: string;
    key_articles: string;
  }>;
  rules: ComplianceRule[];
}

export interface CreativeSlot {
  asset_id: string;
  run_id: string;
  brand: string;
  line: string;
  sku_version: string;
  shade_key: string;
  shade_number_new: string;
  shade_number_legacy: string;
  shade_name: string;
  undertone: string;
  finish: string;
  target_skin_tone: string;
  channel: string;
  aspect_ratio: string;
  px_size: string;
  file_size_kb: number | null;
  creative_angle: string;
  hook_text: string;
  primary_copy: string;
  cta_text: string;
  disclaimer_included: boolean;
  ai_disclosure: boolean;
  disclaimer_text: string;
  pregen_policy_status: string;
  delta_e00: number | null;
  logo_check_status: string;
  safe_zone_status: string;
  human_qa_status: string;
  legal_doc_ref: string;
  asset_path: string;
  anchor_packshot_path: string;
  anchor_swatch_path: string;
  utm_campaign: string;
  status: string;
  notes: string;
}

export interface VoScript {
  id: string;
  label: string;
  expected_status: string;
  ai_disclosure: boolean;
  duration_target_s: number;
  script: string;
  expected_rule_ids?: string[];
}

export interface CreativeSlotsPayload {
  run_status: string;
  run_id: string;
  date_stamp: string;
  note: string;
  manifest_columns: string[];
  slots: CreativeSlot[];
  vo_scripts: VoScript[];
}

export interface QcReport {
  schema_version: string;
  generated_at: string;
  run_status: string;
  workflow_validation: {
    status: string;
    stats: {
      node_count: number;
      edge_count: number;
      if_count: number;
      foreach_count: number;
      error_count: number;
      warning_count: number;
    };
  };
  ciede2000_vector_check: {
    status: string;
    tolerance: number;
    max_abs_error: number;
    vector_count: number;
  };
  compliance_lint: {
    summary: {
      slots_total: number;
      slots_pass: number;
      slots_warn: number;
      slots_fail: number;
      vo_total: number;
      vo_pass: number;
      vo_warn: number;
      vo_fail: number;
    };
    slot_results: Array<{
      asset_id: string;
      status: string;
      token: string;
    }>;
    vo_results: Array<{
      script_id: string;
      status: string;
      token: string;
    }>;
  };
}

export interface WorkflowNode {
  id: string;
  type: string;
  label: string;
  parentId?: string;
  config?: Record<string, unknown>;
  position?: { x: number; y: number };
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  port?: string;
}

export interface WorkflowSpec {
  kind: string;
  version: number;
  exportedAt: string;
  publication_note?: string;
  workflow: {
    name: string;
    description: string;
    graph: {
      nodes: WorkflowNode[];
      edges: WorkflowEdge[];
    };
  };
}

function readJson<T>(relPath: string): T {
  const fullPath = path.join(PROJECT_ROOT, relPath);
  const raw = fs.readFileSync(fullPath, "utf-8");
  return JSON.parse(raw) as T;
}

function readText(relPath: string): string {
  const fullPath = path.join(PROJECT_ROOT, relPath);
  return fs.readFileSync(fullPath, "utf-8");
}

export function loadSkuTruthPack(): SkuTruthPack {
  return readJson<SkuTruthPack>("data/romand/sku_truth_pack.json");
}

export function loadAnchorsManifest(): AnchorManifestItem[] {
  return readJson<AnchorManifestItem[]>("assets/romand/anchors/anchors_manifest.json");
}

export function loadComplianceRules(): ComplianceRulesPayload {
  return readJson<ComplianceRulesPayload>("data/romand/compliance_rules.json");
}

export function loadCreativeSlots(): CreativeSlotsPayload {
  return readJson<CreativeSlotsPayload>("data/romand/creative_slots.json");
}

export function loadQcReport(): QcReport {
  return readJson<QcReport>("data/romand/qc_report.json");
}

export interface VitaRunEntry {
  run_label: string;
  short_title?: string;
  short_badge?: string;
  short_summary?: string;
  result: string;
  credit_before: number;
  credit_after: number;
  credit_delta: number;
  credit_source: string;
  summary: string;
  root_cause?: string;
  assets_generated?: number;
  pregen_verdict?: string;
  qc_verdict?: string;
  findings?: string[];
}

export interface VitaRunLog {
  schema_version: string;
  recorded_date: string;
  privacy_note: string;
  overall_status: string;
  production_batch_status: string;
  workflow_structure: {
    nodes: number;
    edges: number;
    if_gates: number;
    foreach_groups: number;
    canvas_validation_errors: number;
  };
  runs: VitaRunEntry[];
  qc_criteria_run5: Array<{
    id: string;
    label: string;
    status: string;
    detail: string;
  }>;
  runtime_observations: string[];
}

export function loadWorkflowSpec(): WorkflowSpec {
  return readJson<WorkflowSpec>("assets/romand/romand-tjlt-workflow.json");
}

export function loadVitaRunLog(): VitaRunLog {
  return readJson<VitaRunLog>("data/romand/vita_run_log.json");
}

export function loadPlaybookDocs() {
  return {
    playbook: readText("assets/romand/PLAYBOOK.md"),
    inputGuide: readText("assets/romand/INPUT_GUIDE.md"),
    sources: readText("assets/romand/anchors/SOURCES.md"),
  };
}

export function formatVnd(amount: number): string {
  return new Intl.NumberFormat("vi-VN").format(amount) + "đ";
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  return `${kb.toFixed(1).replace(".", ",")} KB`;
}
