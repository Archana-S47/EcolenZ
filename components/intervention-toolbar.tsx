"use client";

import { useSimulationStore } from "@/store/simulation-store";

export function InterventionToolbar() {
  const deployMode = useSimulationStore((state) => state.deployMode);
  const setDeployMode = useSimulationStore((state) => state.setDeployMode);
  const attachmentMode = useSimulationStore((state) => state.attachmentMode);
  const setAttachmentMode = useSimulationStore((state) => state.setAttachmentMode);
  const selectedGhostId = useSimulationStore((state) => state.selectedGhostId);
  const selectGhostForAttach = useSimulationStore((state) => state.selectGhostForAttach);
  const ghostNodes = useSimulationStore((state) => state.ghostNodes);
  const resetSimulation = useSimulationStore((state) => state.resetSimulation);

  return (
    <div className="panel stack">
      <div>
        <p className="label">Phase 4</p>
        <h2 style={{ margin: "4px 0 0" }}>Deploy Intervention</h2>
      </div>

      <div className="row">
        <button
          className={`button ${deployMode === "FloodBarrier" ? "active" : ""}`}
          onClick={() =>
            setDeployMode(deployMode === "FloodBarrier" ? null : "FloodBarrier")
          }
        >
          Flood Barrier
        </button>
        <button
          className={`button ${deployMode === "BackupGenerator" ? "active" : ""}`}
          onClick={() =>
            setDeployMode(deployMode === "BackupGenerator" ? null : "BackupGenerator")
          }
        >
          Backup Generator
        </button>
      </div>
      <div className="row">
        <button
          className={`button ${deployMode === "MobilePump" ? "active" : ""}`}
          onClick={() => setDeployMode(deployMode === "MobilePump" ? null : "MobilePump")}
        >
          Mobile Pump
        </button>
        <button
          className={`button ${deployMode === "SmartSwitch" ? "active" : ""}`}
          onClick={() => setDeployMode(deployMode === "SmartSwitch" ? null : "SmartSwitch")}
        >
          Smart Switch
        </button>
      </div>
      <div className="row">
        <button
          className={`button ${deployMode === "TemporarySubstation" ? "active" : ""}`}
          onClick={() =>
            setDeployMode(
              deployMode === "TemporarySubstation" ? null : "TemporarySubstation",
            )
          }
        >
          Temp Substation
        </button>
        <button
          className={`button ${deployMode === "RoadDrainCrew" ? "active" : ""}`}
          onClick={() => setDeployMode(deployMode === "RoadDrainCrew" ? null : "RoadDrainCrew")}
        >
          Drain Crew
        </button>
      </div>
      <div className="row">
        <button
          className={`button ${deployMode === "ClinicSupportUnit" ? "active" : ""}`}
          onClick={() =>
            setDeployMode(deployMode === "ClinicSupportUnit" ? null : "ClinicSupportUnit")
          }
        >
          Clinic Unit
        </button>
      </div>

      <p className="label">
        Click the map to place a GhostNode at a vulnerable location. The intervention
        auto-attaches to the nearest node. For best results, place support units close to
        the intended infrastructure marker.
      </p>

      <div className="row">
        <button
          className={`button ${attachmentMode === "auto" ? "active" : ""}`}
          onClick={() => setAttachmentMode("auto")}
        >
          Auto Attach
        </button>
        <button
          className={`button ${attachmentMode === "manual" ? "active" : ""}`}
          onClick={() => setAttachmentMode("manual")}
        >
          Manual Attach
        </button>
      </div>
      <div className="row">
        <span className="chip">Deployed: {ghostNodes.length}</span>
        <span className="chip">Selected Ghost: {selectedGhostId ?? "None"}</span>
        <button className="button" onClick={() => selectGhostForAttach(null)}>
          Clear Selection
        </button>
        <button className="button warn" onClick={resetSimulation}>
          Reset Simulation
        </button>
      </div>
    </div>
  );
}
