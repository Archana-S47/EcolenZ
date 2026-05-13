"use client";

import { create } from "zustand";

import { SCENARIOS, SEED_EDGES, SEED_NODES } from "@/lib/seed-data";
import { generateSummaryAtMaxTime, runSimulation } from "@/lib/sim-engine";
import type {
  GhostNode,
  GhostType,
  InfraEdge,
  InfraNode,
  ReportSummary,
  ScenarioPreset,
  SimulationControls,
} from "@/lib/types";

const DEFAULT_SCENARIO = SCENARIOS[0];

type SimulationState = {
  baseNodes: InfraNode[];
  baseEdges: InfraEdge[];
  nodes: InfraNode[];
  edges: InfraEdge[];
  ghostNodes: GhostNode[];
  timeStep: number;
  controls: SimulationControls;
  selectedScenarioId: string;
  scenarios: ScenarioPreset[];
  deployMode: GhostType | null;
  attachmentMode: "auto" | "manual";
  selectedGhostId: string | null;
  lastHint: string | null;
  maxReachedTimeStep: number;
  setTimeStep: (timeStep: number) => void;
  setControl: <K extends keyof SimulationControls>(
    key: K,
    value: SimulationControls[K],
  ) => void;
  setScenario: (scenarioId: string) => void;
  setDeployMode: (mode: GhostType | null) => void;
  setAttachmentMode: (mode: "auto" | "manual") => void;
  deployIntervention: (lat: number, lng: number, preferredNodeId?: string | null) => void;
  selectGhostForAttach: (ghostId: string | null) => void;
  attachSelectedGhostToNode: (nodeId: string) => void;
  clearHint: () => void;
  resetSimulation: () => void;
  getMaxHourSummary: () => ReportSummary;
};

const findNearestNodeId = (nodes: InfraNode[], lat: number, lng: number): string | null => {
  if (nodes.length === 0) return null;

  let bestNode = nodes[0];
  let bestDistance = Number.MAX_SAFE_INTEGER;

  for (const node of nodes) {
    const distance = Math.hypot(node.lat - lat, node.lng - lng);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestNode = node;
    }
  }

  return bestDistance < 0.018 ? bestNode.id : null;
};

const recommendedNodeTypes: Record<GhostType, InfraNode["type"][]> = {
  FloodBarrier: ["ResidentialBlock", "WaterPump", "ReliefCamp"],
  BackupGenerator: ["Substation", "Hospital", "TelecomHub", "WaterPump"],
  MobilePump: ["WaterPump", "ResidentialBlock", "ReliefCamp"],
  SmartSwitch: ["Substation", "TelecomHub", "WaterPump"],
  TemporarySubstation: ["Substation", "TelecomHub"],
  RoadDrainCrew: ["ResidentialBlock", "WaterPump"],
  ClinicSupportUnit: ["Hospital", "ReliefCamp"],
};

const recalc = (
  baseNodes: InfraNode[],
  baseEdges: InfraEdge[],
  timeStep: number,
  controls: SimulationControls,
  ghostNodes: GhostNode[],
): { nodes: InfraNode[]; edges: InfraEdge[] } =>
  runSimulation({
    baseNodes,
    baseEdges,
    timeStep,
    controls,
    ghostNodes,
  });

const initialProjection = recalc(
  SEED_NODES,
  SEED_EDGES,
  DEFAULT_SCENARIO.recommendedHour,
  DEFAULT_SCENARIO.controls,
  [],
);

export const useSimulationStore = create<SimulationState>((set, get) => ({
  baseNodes: SEED_NODES,
  baseEdges: SEED_EDGES,
  nodes: initialProjection.nodes,
  edges: initialProjection.edges,
  ghostNodes: [],
  timeStep: DEFAULT_SCENARIO.recommendedHour,
  controls: DEFAULT_SCENARIO.controls,
  selectedScenarioId: DEFAULT_SCENARIO.id,
  scenarios: SCENARIOS,
  deployMode: null,
  attachmentMode: "auto",
  selectedGhostId: null,
  lastHint: "Select a deployable, then click map or a node marker.",
  maxReachedTimeStep: DEFAULT_SCENARIO.recommendedHour,
  setTimeStep: (timeStep) => {
    const nextTimeStep = Math.max(0, Math.min(72, Math.round(timeStep)));
    const state = get();
    const projection = recalc(
      state.baseNodes,
      state.baseEdges,
      nextTimeStep,
      state.controls,
      state.ghostNodes,
    );

    set({
      ...projection,
      timeStep: nextTimeStep,
      maxReachedTimeStep: Math.max(state.maxReachedTimeStep, nextTimeStep),
    });
  },
  setControl: (key, value) => {
    const nextValue = Math.max(0, Math.min(1, Number(value)));
    const state = get();
    const nextControls: SimulationControls = {
      ...state.controls,
      [key]: nextValue,
    };
    const projection = recalc(
      state.baseNodes,
      state.baseEdges,
      state.timeStep,
      nextControls,
      state.ghostNodes,
    );

    set({
      ...projection,
      controls: nextControls,
      selectedScenarioId: "custom",
    });
  },
  setScenario: (scenarioId) => {
    const state = get();
    const scenario = state.scenarios.find((item) => item.id === scenarioId);
    if (!scenario) return;

    const projection = recalc(
      state.baseNodes,
      state.baseEdges,
      scenario.recommendedHour,
      scenario.controls,
      state.ghostNodes,
    );

    set({
      ...projection,
      selectedScenarioId: scenario.id,
      controls: scenario.controls,
      timeStep: scenario.recommendedHour,
      maxReachedTimeStep: Math.max(state.maxReachedTimeStep, scenario.recommendedHour),
    });
  },
  setDeployMode: (mode) => set({ deployMode: mode }),
  setAttachmentMode: (mode) => set({ attachmentMode: mode }),
  deployIntervention: (lat, lng, preferredNodeId = null) => {
    const state = get();
    if (!state.deployMode) return;

    const attachedNodeId =
      preferredNodeId ??
      (state.attachmentMode === "auto" ? findNearestNodeId(state.baseNodes, lat, lng) : null);
    const ghost: GhostNode = {
      id: `G${state.ghostNodes.length + 1}`,
      type: state.deployMode,
      lat,
      lng,
      attachedNodeId,
      deployedAtHour: state.timeStep,
    };
    const nextGhosts = [...state.ghostNodes, ghost];
    const projection = recalc(
      state.baseNodes,
      state.baseEdges,
      state.timeStep,
      state.controls,
      nextGhosts,
    );

    set({
      ...projection,
      ghostNodes: nextGhosts,
      selectedGhostId: state.attachmentMode === "manual" ? ghost.id : null,
      lastHint: (() => {
        if (!attachedNodeId) {
          return "Deployable placed but not attached. Select the ghost marker, then click a node to attach.";
        }
        const attachedNode = state.baseNodes.find((node) => node.id === attachedNodeId);
        if (!attachedNode) return "Deployable attached.";
        const recommended = recommendedNodeTypes[state.deployMode] ?? [];
        if (recommended.includes(attachedNode.type)) {
          return `${state.deployMode} attached to ${attachedNode.label}.`;
        }
        return `${state.deployMode} attached to ${attachedNode.label}, but optimal target types are ${recommended.join(", ")}.`;
      })(),
    });
  },
  selectGhostForAttach: (ghostId) => {
    set({
      selectedGhostId: ghostId,
      lastHint: ghostId
        ? "Ghost selected. Click a node marker to attach it."
        : "Ghost selection cleared.",
    });
  },
  attachSelectedGhostToNode: (nodeId) => {
    const state = get();
    if (!state.selectedGhostId) return;

    const targetNode = state.baseNodes.find((node) => node.id === nodeId);
    if (!targetNode) return;
    const ghost = state.ghostNodes.find((item) => item.id === state.selectedGhostId);
    if (!ghost) return;

    const nextGhosts = state.ghostNodes.map((item) =>
      item.id === state.selectedGhostId
        ? {
            ...item,
            attachedNodeId: nodeId,
            lat: targetNode.lat,
            lng: targetNode.lng,
          }
        : item,
    );
    const projection = recalc(
      state.baseNodes,
      state.baseEdges,
      state.timeStep,
      state.controls,
      nextGhosts,
    );
    const recommended = recommendedNodeTypes[ghost.type] ?? [];
    const warning =
      recommended.includes(targetNode.type)
        ? `${ghost.type} attached to ${targetNode.label}.`
        : `${ghost.type} attached to ${targetNode.label}, but recommended: ${recommended.join(", ")}.`;

    set({
      ...projection,
      ghostNodes: nextGhosts,
      selectedGhostId: null,
      lastHint: warning,
    });
  },
  clearHint: () => set({ lastHint: null }),
  resetSimulation: () => {
    const projection = recalc(
      SEED_NODES,
      SEED_EDGES,
      DEFAULT_SCENARIO.recommendedHour,
      DEFAULT_SCENARIO.controls,
      [],
    );
    set({
      ...projection,
      baseNodes: SEED_NODES,
      baseEdges: SEED_EDGES,
      ghostNodes: [],
      timeStep: DEFAULT_SCENARIO.recommendedHour,
      controls: DEFAULT_SCENARIO.controls,
      selectedScenarioId: DEFAULT_SCENARIO.id,
      scenarios: SCENARIOS,
      deployMode: null,
      attachmentMode: "auto",
      selectedGhostId: null,
      lastHint: "Simulation reset. Select a deployable to begin.",
      maxReachedTimeStep: DEFAULT_SCENARIO.recommendedHour,
    });
  },
  getMaxHourSummary: () => {
    const state = get();
    return generateSummaryAtMaxTime({
      baseNodes: state.baseNodes,
      baseEdges: state.baseEdges,
      controls: state.controls,
      ghostNodes: state.ghostNodes,
    });
  },
}));
