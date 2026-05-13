"use client";

import { useSimulationStore } from "@/store/simulation-store";

const CONTROL_LABELS = {
  monsoonIntensity: "Monsoon Intensity",
  tidalSurge: "Tidal Surge",
  riverOverflow: "River Overflow",
  drainageEfficiency: "Drainage Efficiency",
  windStress: "Wind Stress",
  emergencyResponse: "Emergency Response",
  soilSaturation: "Soil Saturation",
  gridFragility: "Grid Fragility",
} as const;

export function SimulationControls() {
  const controls = useSimulationStore((state) => state.controls);
  const setControl = useSimulationStore((state) => state.setControl);
  const scenarios = useSimulationStore((state) => state.scenarios);
  const selectedScenarioId = useSimulationStore((state) => state.selectedScenarioId);
  const setScenario = useSimulationStore((state) => state.setScenario);
  const selectedScenario = scenarios.find((item) => item.id === selectedScenarioId);

  return (
    <div className="panel stack">
      <div>
        <p className="label">Scenario Engine</p>
        <h2 style={{ margin: "4px 0 0" }}>Multi-Factor Controls</h2>
      </div>

      <div className="metricsGrid">
        {scenarios.map((scenario) => (
          <button
            key={scenario.id}
            className={`button ${selectedScenarioId === scenario.id ? "active" : ""}`}
            onClick={() => setScenario(scenario.id)}
            title={scenario.description}
          >
            {scenario.label}
          </button>
        ))}
      </div>
      <p className="label">{selectedScenario?.description ?? "Custom parameter profile active."}</p>

      {(Object.keys(CONTROL_LABELS) as Array<keyof typeof CONTROL_LABELS>).map((key) => (
        <div key={key}>
          <div className="row" style={{ marginBottom: 6 }}>
            <p className="label">{CONTROL_LABELS[key]}</p>
            <p className="value">{Math.round(controls[key] * 100)}%</p>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(controls[key] * 100)}
            onChange={(event) => setControl(key, Number(event.target.value) / 100)}
            style={{ width: "100%" }}
          />
        </div>
      ))}
    </div>
  );
}
