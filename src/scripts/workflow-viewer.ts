/**
 * Khởi tạo đồ thị DAG tương tác dùng Cytoscape.js + cytoscape-dagre
 * với bố cục tự động LR/TB, lọc theo chặng, điều khiển thu phóng và ngăn chi tiết node.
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

  const cy: Core = cytoscape({
    container: mount,
    elements: buildWorkflowElements(spec, stages),
    style: buildWorkflowStylesheet(),
    wheelSensitivity: 0.25,
    minZoom: 0.18,
    maxZoom: 2.2,
    boxSelectionEnabled: false,
  });

  function updateDirButtons() {
    document.querySelectorAll<HTMLButtonElement>("[data-wf-dir]").forEach((btn) => {
      const active = btn.dataset.wfDir === currentRankDir;
      btn.setAttribute("aria-pressed", String(active));
      btn.className = active
        ? "border-accent bg-accent text-accent-foreground rounded-sm border px-2.5 py-1.5 text-xs font-medium transition-colors"
        : "border-border bg-surface text-foreground hover:border-border-strong rounded-sm border px-2.5 py-1.5 text-xs font-medium transition-colors";
    });
  }

  function runLayout(dir: "LR" | "TB", animate = false) {
    currentRankDir = dir;
    cy.layout({
      name: "dagre",
      rankDir: dir,
      nodeSep: dir === "LR" ? 28 : 34,
      edgeSep: 14,
      rankSep: dir === "LR" ? 66 : 62,
      padding: 24,
      animate,
      animationDuration: 260,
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

    cy.elements().removeClass("is-dimmed is-highlighted").unselect();
    ele.select();
    const hood = ele.closedNeighborhood();
    cy.elements().not(hood).addClass("is-dimmed");
    hood.addClass("is-highlighted");

    renderNodeInspector(inspector!, raw, spec, stages, (targetId) => selectAndInspect(targetId, true));
    if (focusCamera) {
      cy.animate({
        center: { eles: ele },
        zoom: Math.max(cy.zoom(), 0.72),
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
          ? "border-accent bg-accent-soft text-accent rounded-sm border px-2.5 py-1 text-xs font-medium whitespace-nowrap"
          : "border-border bg-surface text-muted-foreground hover:text-foreground rounded-sm border px-2.5 py-1 text-xs font-medium whitespace-nowrap";
      });

      if (stageId === "all") {
        clearHighlight();
        cy.fit(undefined, 36);
        return;
      }

      const stageNodes = cy.nodes().filter((n) => n.data("stageId") === stageId);
      const stageEdges = stageNodes.edgesWith(stageNodes);
      cy.elements().removeClass("is-highlighted").addClass("is-dimmed");
      stageNodes.removeClass("is-dimmed").addClass("is-highlighted");
      stageEdges.removeClass("is-dimmed").addClass("is-highlighted");
      stageNodes.parents().removeClass("is-dimmed");
      if (stageNodes.length > 0) {
        cy.animate({ fit: { eles: stageNodes.union(stageNodes.parents()), padding: 54 }, duration: 280 });
      }
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-wf-dir]").forEach((btn) => {
    btn.addEventListener("click", () => runLayout(btn.dataset.wfDir === "TB" ? "TB" : "LR", true));
  });
  document.getElementById("wf-zoom-in")?.addEventListener("click", () => {
    cy.zoom({
      level: Math.min(2.2, cy.zoom() * 1.25),
      renderedPosition: { x: mount.clientWidth / 2, y: mount.clientHeight / 2 },
    });
  });
  document.getElementById("wf-zoom-out")?.addEventListener("click", () => {
    cy.zoom({
      level: Math.max(0.18, cy.zoom() * 0.8),
      renderedPosition: { x: mount.clientWidth / 2, y: mount.clientHeight / 2 },
    });
  });
  document.getElementById("wf-fit")?.addEventListener("click", () => cy.fit(undefined, 36));
  document.getElementById("wf-reset")?.addEventListener("click", () => {
    clearHighlight();
    runLayout(currentRankDir, true);
    document.querySelector<HTMLButtonElement>('[data-wf-stage="all"]')?.click();
  });

  const boot = () => {
    runLayout("LR", false);
    const targetNode = new URLSearchParams(window.location.search).get("node");
    if (targetNode && nodesMap.has(targetNode)) {
      selectAndInspect(targetNode, true);
    } else if (nodesMap.has("if-pregen-pass")) {
      renderNodeInspector(inspector, nodesMap.get("if-pregen-pass")!, spec, stages, (id) =>
        selectAndInspect(id, true),
      );
    }
  };

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(boot);
  } else {
    boot();
  }
}

initWorkflowViewer();
