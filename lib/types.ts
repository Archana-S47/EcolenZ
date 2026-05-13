export type NodeType =
  | "Substation"
  | "WaterPump"
  | "ReliefCamp"
  | "ResidentialBlock"
  | "Hospital"
  | "TelecomHub";

export type EdgeType = "power";

export type GhostType =
  | "BackupGenerator"
  | "FloodBarrier"
  | "MobilePump"
  | "SmartSwitch"
  | "TemporarySubstation"
  | "RoadDrainCrew"
  | "ClinicSupportUnit";

export type NodeStatus = {
  isFlooded: boolean;
  hasPower: boolean;
  waterDepth: number;
  serviceLevel: number;
  impactState:
    | "normal"
    | "flood-watch"
    | "flooded"
    | "blackout"
    | "compound-failure";
};

export type InfraNode = {
  id: string;
  label: string;
  type: NodeType;
  lat: number;
  lng: number;
  baseElevation: number;
  terrainFactor: number;
  proximityToCoast: number;
  proximityToRiver: number;
  criticality: number;
  population: number;
  address?: string;
  coordinatorName?: string;
  coordinatorPhone?: string;
  status: NodeStatus;
};

export type InfraEdge = {
  id: string;
  from: string;
  to: string;
  type: EdgeType;
  energized: boolean;
};

export type GhostNode = {
  id: string;
  type: GhostType;
  lat: number;
  lng: number;
  attachedNodeId: string | null;
  deployedAtHour: number;
};

export type ReportSummary = {
  timeStep: number;
  failedNodes: InfraNode[];
  totalAffectedPopulation: number;
  deployedGhostNodes: GhostNode[];
};

export type SimulationControls = {
  monsoonIntensity: number;
  tidalSurge: number;
  riverOverflow: number;
  drainageEfficiency: number;
  windStress: number;
  emergencyResponse: number;
  soilSaturation: number;
  gridFragility: number;
};

export type ScenarioPreset = {
  id: string;
  label: string;
  description: string;
  controls: SimulationControls;
  recommendedHour: number;
};
