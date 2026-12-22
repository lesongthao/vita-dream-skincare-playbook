/**
 * Khởi tạo đồ thị DAG tương tác dùng Cytoscape.js + cytoscape-dagre:
 * - Bố cục tự động Ngang (LR) / Dọc (TB), lọc theo 5 chặng, bấm chọn bước từ danh sách bên dưới.
 * - Tự động đồng bộ bảng màu node/cạnh khi người dùng đổi giao diện Tối hoặc Sáng.
 */

import cytoscape, { type Core } from "cytoscape";
import dagre from "cytoscape-dagre";
import type { WorkflowSpec } from "@/utils/loadPlaybookData";
import { renderNodeInspector } from "@/scripts/workflow-inspector";
import {
  buildWorkflowElements,
  buildWorkflowStylesheet,
  type StageDef,
} from "@/scripts/workflow-style";

cytoscape.use(dagre);

function isLightMode(): boolean {
  return document.documentElement.getAttribute("data-theme") === "light";
}

function initWorkflowViewer() {
  const mount = document.getElementById("workflow-cy");
  const specEl = document.getElementById("workflow-spec-data");
  const stagesEl = document.getElementById("workflow-stages-data");
  const inspector = document.getElementById("workflow-inspector");

  if (!mount || !specEl || !stagesEl || !inspector) return;

  const spec = JSON.parse(specEl.textContent ?? "{}") as WorkflowSpec;
  const stages = JSON.parse(stagesEl.textContent ?? "[]") as StageDef[];
  const nodesMap = new Map(spec.workflow.graph.nodes.map((n) => [n.id, n]));

  let currentRankDir: "LR" | "TB" = "LR";
  let selectedId = "if-pregen-pass";

  const cy: Core = cytoscape({
    container: mount,
    elements: buildWorkflowElements(spec, stages, isLightMode()),
    style: buildWorkflowStylesheet(isLightMode()),
    wheelSensitivity: 0.24,
    minZoom: 0.2,
    maxZoom: 2.3,
    boxSelectionEnabled: false,
  });

  function updateDirButtons() {
    document.querySelectorAll<HTMLButtonElement>("[data-wf-dir]").forEach((btn) => {
      const active = btn.dataset.wfDir === currentRankDir;
      btn.setAttribute("aria-pressed", String(active));
      btn.className = active
        ? "sc-btn sc-btn-sm sc-btn-primary px-2 text-xs sm:px-2.5"
        : "sc-btn sc-btn-sm px-2 text-xs sm:px-2.5";
    });
  }

  function syncQuickNodeButtons(activeId: string) {
    document.querySelectorAll<HTMLButtonElement>("[data-wf-pick-node]").forEach((btn) => {
      const active = btn.dataset.wfPickNode === activeId;
      btn.setAttribute("aria-pressed", String(active));
      btn.classList.toggle("border-accent", active);
      btn.classList.toggle("font-semibold", active);
      btn.classList.toggle("bg-accent-soft", active);
    });
  }

  function runLayout(dir: "LR" | "TB", animate = false) {
    currentRankDir = dir;
    cy.layout({
      name: "dagre",
      rankDir: dir,
      nodeSep: dir === "LR" ? 30 : 36,
      edgeSep: 16,
      rankSep: dir === "LR" ? 72 : 64,
      padding: 28,
      animate,
      animationDuration: 240,
      fit: true,
    } as unknown as cytoscape.LayoutOptions).run();
    updateDirButtons();
  }

  function clearHighlight() {
    cy.elements().removeClass("is-dimmed is-highlighted").unselect();
  }

  function selectAndInspect(nodeId: string, focusCamera = false) {
    const raw = nodesMap.get(nodeId);
    const ele = cy.$id(nodeId);
    if (!raw || ele.empty()) return;

    selectedId = nodeId;
    cy.elements().removeClass("is-dimmed is-highlighted").unselect();
    ele.select();
    const hood = ele.closedNeighborhood();
    cy.elements().not(hood).addClass("is-dimmed");
    hood.addClass("is-highlighted");

    syncQuickNodeButtons(nodeId);
    renderNodeInspector(inspector!, raw, spec, stages, (targetId) => selectAndInspect(targetId, true));
    if (focusCamera) {
      cy.animate({
        center: { eles: ele },
        zoom: Math.max(cy.zoom(), 0.86),
        duration: 240,
      });
    }
  }

  cy.on("tap", "node", (evt) => selectAndInspect(evt.target.id(), false));
  cy.on("tap", (evt) => {
    if (evt.target === cy) clearHighlight();
  });

  document.querySelectorAll<HTMLButtonElement>("[data-wf-stage]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const stageId = btn.dataset.wfStage ?? "all";
      document.querySelectorAll<HTMLButtonElement>("[data-wf-stage]").forEach((b) => {
        const active = b === btn;
        b.setAttribute("aria-pressed", String(active));
        b.className = active
          ? "sc-btn sc-btn-sm sc-btn-primary px-2 text-xs sm:px-2.5"
          : "sc-btn sc-btn-sm px-2 text-xs sm:px-2.5";
      });

      if (stageId === "all") {
        clearHighlight();
        cy.fit(undefined, 32);
        return;
      }

      const stageNodes = cy.nodes().filter((n) => n.data("stageId") === stageId);
      const stageEdges = stageNodes.edgesWith(stageNodes);
      cy.elements().removeClass("is-highlighted").addClass("is-dimmed");
      stageNodes.removeClass("is-dimmed").addClass("is-highlighted");
      stageEdges.removeClass("is-dimmed").addClass("is-highlighted");
      stageNodes.parents().removeClass("is-dimmed");
      if (stageNodes.length > 0) {
        cy.animate({ fit: { eles: stageNodes.union(stageNodes.parents()), padding: 48 }, duration: 260 });
      }
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-wf-pick-node]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const nid = btn.dataset.wfPickNode;
      if (nid) {
        selectAndInspect(nid, true);
        mount.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-wf-dir]").forEach((btn) => {
    btn.addEventListener("click", () => runLayout(btn.dataset.wfDir === "TB" ? "TB" : "LR", true));
  });
  document.getElementById("wf-zoom-in")?.addEventListener("click", () => {
    cy.zoom({
      level: Math.min(2.3, cy.zoom() * 1.25),
      renderedPosition: { x: mount.clientWidth / 2, y: mount.clientHeight / 2 },
    });
  });
  document.getElementById("wf-zoom-out")?.addEventListener("click", () => {
    cy.zoom({
      level: Math.max(0.2, cy.zoom() * 0.8),
      renderedPosition: { x: mount.clientWidth / 2, y: mount.clientHeight / 2 },
    });
  });
  document.getElementById("wf-fit")?.addEventListener("click", () => cy.fit(undefined, 32));
  document.getElementById("wf-reset")?.addEventListener("click", () => {
    clearHighlight();
    runLayout(currentRankDir, true);
    document.querySelector<HTMLButtonElement>('[data-wf-stage="all"]')?.click();
  });

  // Đổi màu đồ thị tức thì khi người dùng chuyển chế độ Sáng/Tối
  window.addEventListener("sc-theme-change", () => {
    const light = isLightMode();
    for (const elem of buildWorkflowElements(spec, stages, light)) {
      if (elem.data?.id && elem.data.bgColor) {
        const nodeEle = cy.$id(String(elem.data.id));
        if (!nodeEle.empty()) {
          nodeEle.data("bgColor", elem.data.bgColor);
          nodeEle.data("borderColor", elem.data.borderColor);
        }
      }
    }
    cy.style(buildWorkflowStylesheet(light));
  });

  const boot = () => {
    runLayout("LR", false);
    const targetNode = new URLSearchParams(window.location.search).get("node");
    if (targetNode && nodesMap.has(targetNode)) {
      selectAndInspect(targetNode, true);
    } else if (nodesMap.has(selectedId)) {
      syncQuickNodeButtons(selectedId);
      renderNodeInspector(inspector, nodesMap.get(selectedId)!, spec, stages, (id) =>
        selectAndInspect(id, true),
      );
      // Mặc định phóng rõ Chặng 2 (Cổng tiền kiểm) để chữ to dễ đọc ngay khi mới mở trang
      const stage2Btn = document.querySelector<HTMLButtonElement>('[data-wf-stage="stage-2"]');
      stage2Btn?.click();
    }
  };

  if (document.readyState === "complete") {
    boot();
  } else {
    window.addEventListener("load", boot, { once: true });
  }
}

initWorkflowViewer();
