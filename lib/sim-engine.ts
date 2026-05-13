import type {
  GhostNode,
  InfraEdge,
  InfraNode,
  ReportSummary,
  SimulationControls,
} from "@/lib/types";

type SimulationInput = {
  baseNodes: InfraNode[];
  baseEdges: InfraEdge[];
  timeStep: number;
  controls: SimulationControls;
  ghostNodes: GhostNode[];
};

type SimulationResult = {
  nodes: InfraNode[];
  edges: InfraEdge[];
};

const FLOOD_SENSITIVITY: Record<InfraNode["type"], number> = {
  Substation: 1.15,
  WaterPump: 1.22,
  ReliefCamp: 1.0,
  ResidentialBlock: 1.08,
  Hospital: 0.9,
  TelecomHub: 0.96,
};

const POWER_HARD_FAIL_DEPTH: Record<InfraNode["type"], number> = {
  Substation: 0.35,
  WaterPump: 0.25,
  ReliefCamp: 0.9,
  ResidentialBlock: 1.0,
  Hospital: 0.7,
  TelecomHub: 0.65,
};

const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

const hasGhost = (
  nodeId: string,
  ghostType: GhostNode["type"],
  ghostsByNode: Map<string, GhostNode[]>,
): boolean => (ghostsByNode.get(nodeId) ?? []).some((ghost) => ghost.type === ghostType);

const ghostCount = (
  nodeId: string,
  ghostType: GhostNode["type"],
  ghostsByNode: Map<string, GhostNode[]>,
): number => (ghostsByNode.get(nodeId) ?? []).filter((ghost) => ghost.type === ghostType).length;

const edgeRiskIndex = (
  edge: InfraEdge,
  controls: SimulationControls,
  fromNode: InfraNode,
  toNode: InfraNode,
  ghostsByNode: Map<string, GhostNode[]>,
): number => {
  const floodPressure =
    (fromNode.status.waterDepth / Math.max(fromNode.baseElevation, 0.8) +
      toNode.status.waterDepth / Math.max(toNode.baseElevation, 0.8)) /
    2;
  const weatherPressure =
    controls.windStress * 1.25 + controls.monsoonIntensity * 0.6 + controls.gridFragility;
  const smartSwitchProtection =
    hasGhost(fromNode.id, "SmartSwitch", ghostsByNode) ||
    hasGhost(toNode.id, "SmartSwitch", ghostsByNode)
      ? 0.45
      : 0;
  const temporarySubstationBoost =
    hasGhost(fromNode.id, "TemporarySubstation", ghostsByNode) ||
    hasGhost(toNode.id, "TemporarySubstation", ghostsByNode)
      ? 0.28
      : 0;
  return floodPressure + weatherPressure - smartSwitchProtection - temporarySubstationBoost;
};

export const computeWaterDepth = (
  node: InfraNode,
  timeStep: number,
  controls: SimulationControls,
  ghostsByNode: Map<string, GhostNode[]>,
): number => {
  const hourFactor = clamp(timeStep / 72, 0, 1);
  const rainPulse = Math.pow(hourFactor, 1.45) * (2.8 + controls.monsoonIntensity * 3.1);
  const surge = controls.tidalSurge * node.proximityToCoast * 2.4;
  const river = controls.riverOverflow * node.proximityToRiver * 2.1;
  const saturation = controls.soilSaturation * node.terrainFactor * 1.45;
  const responseRelief = controls.emergencyResponse * 0.95 + controls.drainageEfficiency * 1.8;
  const baseDepth =
    (rainPulse + surge + river + saturation) * FLOOD_SENSITIVITY[node.type] - responseRelief;

  const barrierMitigation = hasGhost(node.id, "FloodBarrier", ghostsByNode) ? 1.35 : 0;
  const mobilePumpMitigation = hasGhost(node.id, "MobilePump", ghostsByNode) ? 1.1 : 0;
  const roadDrainMitigation = ghostCount(node.id, "RoadDrainCrew", ghostsByNode) * 0.65;

  return Math.max(
    0,
    Number((baseDepth - barrierMitigation - mobilePumpMitigation - roadDrainMitigation).toFixed(2)),
  );
};

const calculateServiceLevel = (node: InfraNode): number => {
  const floodRatio = node.status.waterDepth / Math.max(node.baseElevation + 0.4, 1);
  const floodPenalty = clamp(floodRatio * 0.55, 0, 0.7);
  const powerPenalty = node.status.hasPower ? 0 : 0.45;
  const criticalityPenalty = node.criticality * 0.12;
  return clamp(Number((1 - floodPenalty - powerPenalty - criticalityPenalty).toFixed(2)), 0, 1);
};

export const runSimulation = ({
  baseNodes,
  baseEdges,
  timeStep,
  controls,
  ghostNodes,
}: SimulationInput): SimulationResult => {
  const nodes: InfraNode[] = baseNodes.map((node): InfraNode => ({
    ...node,
    status: {
      isFlooded: false,
      hasPower: false,
      waterDepth: 0,
      serviceLevel: 1,
      impactState: "normal",
    },
  }));
  const edges = baseEdges.map((edge) => ({ ...edge, energized: false }));

  const nodeById = new Map(nodes.map((node) => [node.id, node]));
  const outgoing = new Map<string, string[]>();
  const edgeByPair = new Map<string, InfraEdge>();
  const ghostsByNode = new Map<string, GhostNode[]>();

  for (const ghost of ghostNodes) {
    if (!ghost.attachedNodeId) continue;
    const list = ghostsByNode.get(ghost.attachedNodeId) ?? [];
    list.push(ghost);
    ghostsByNode.set(ghost.attachedNodeId, list);
  }

  for (const edge of edges) {
    const children = outgoing.get(edge.from) ?? [];
    children.push(edge.to);
    outgoing.set(edge.from, children);
    edgeByPair.set(`${edge.from}->${edge.to}`, edge);
  }

  const hardFailed = new Set<string>();

  for (const node of nodes) {
    const waterDepth = computeWaterDepth(node, timeStep, controls, ghostsByNode);
    node.status.waterDepth = waterDepth;
    const overflow = waterDepth - node.baseElevation;
    const nearFlood = waterDepth > node.baseElevation * 0.75;
    node.status.isFlooded = overflow > 0;

    const failDepth = POWER_HARD_FAIL_DEPTH[node.type] + controls.gridFragility * 0.25;
    const hasBackup =
      hasGhost(node.id, "BackupGenerator", ghostsByNode) ||
      hasGhost(node.id, "TemporarySubstation", ghostsByNode);
    const floodHardFailure = overflow > failDepth && !hasBackup;
    const windHardFailure = controls.windStress * controls.gridFragility > 0.72 && node.criticality > 0.92;
    if (floodHardFailure || windHardFailure) hardFailed.add(node.id);

    node.status.impactState = nearFlood ? "flood-watch" : "normal";
  }

  const activeSources = nodes
    .filter((node) => node.type === "Substation")
    .filter((node) => !hardFailed.has(node.id))
    .map((node) => node.id);

  const queue = [...activeSources];
  const powered = new Set<string>(activeSources);

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current) continue;
    const fromNode = nodeById.get(current);
    if (!fromNode) continue;

    const children = outgoing.get(current) ?? [];
    for (const childId of children) {
      const toNode = nodeById.get(childId);
      if (!toNode) continue;

      const edge = edgeByPair.get(`${current}->${childId}`);
      if (!edge) continue;

      const risk = edgeRiskIndex(edge, controls, fromNode, toNode, ghostsByNode);
      const lineFailed = risk > 2.15;
      edge.energized = !lineFailed;
      if (lineFailed || hardFailed.has(toNode.id) || powered.has(toNode.id)) continue;

      powered.add(toNode.id);
      queue.push(toNode.id);
    }
  }

  for (const node of nodes) {
    const hasBackup =
      hasGhost(node.id, "BackupGenerator", ghostsByNode) ||
      hasGhost(node.id, "TemporarySubstation", ghostsByNode);
    node.status.hasPower = powered.has(node.id) || hasBackup;

    const isFlooded = node.status.isFlooded;
    const hasPower = node.status.hasPower;
    if (isFlooded && !hasPower) node.status.impactState = "compound-failure";
    else if (!hasPower) node.status.impactState = "blackout";
    else if (isFlooded) node.status.impactState = "flooded";
    else if (node.status.impactState === "flood-watch") node.status.impactState = "flood-watch";
    else node.status.impactState = "normal";

    if (
      node.type === "Hospital" &&
      hasGhost(node.id, "ClinicSupportUnit", ghostsByNode) &&
      node.status.serviceLevel < 0.9
    ) {
      node.status.serviceLevel = clamp(node.status.serviceLevel + 0.22, 0, 1);
    }

    node.status.serviceLevel = calculateServiceLevel(node);
    if (
      node.type === "Hospital" &&
      hasGhost(node.id, "ClinicSupportUnit", ghostsByNode) &&
      node.status.serviceLevel < 0.92
    ) {
      node.status.serviceLevel = clamp(node.status.serviceLevel + 0.16, 0, 1);
    }
  }

  for (const edge of edges) {
    const fromNode = nodeById.get(edge.from);
    const toNode = nodeById.get(edge.to);
    if (!fromNode || !toNode) continue;
    edge.energized = edge.energized && fromNode.status.hasPower && toNode.status.hasPower;
  }

  return { nodes, edges };
};

const redactValue = (value: string | undefined): string | undefined => {
  if (!value) return value;
  return "[REDACTED]";
};

export const redactReportSummary = (summary: ReportSummary): ReportSummary => ({
  ...summary,
  failedNodes: summary.failedNodes.map((node) => ({
    ...node,
    address: redactValue(node.address),
    coordinatorName: redactValue(node.coordinatorName),
    coordinatorPhone: redactValue(node.coordinatorPhone),
  })),
});

export const generateSummaryAtMaxTime = ({
  baseNodes,
  baseEdges,
  controls,
  ghostNodes,
}: {
  baseNodes: InfraNode[];
  baseEdges: InfraEdge[];
  controls: SimulationControls;
  ghostNodes: GhostNode[];
}): ReportSummary => {
  const maxHour = 72;
  const { nodes } = runSimulation({
    baseNodes,
    baseEdges,
    timeStep: maxHour,
    controls,
    ghostNodes,
  });

  const failedNodes = nodes.filter(
    (node) =>
      node.status.impactState === "compound-failure" ||
      node.status.impactState === "blackout" ||
      node.status.serviceLevel < 0.6,
  );
  const totalAffectedPopulation = failedNodes.reduce(
    (sum, node) => sum + Math.round(node.population * (1 - node.status.serviceLevel)),
    0,
  );

  return {
    timeStep: maxHour,
    failedNodes,
    totalAffectedPopulation,
    deployedGhostNodes: ghostNodes,
  };
};
