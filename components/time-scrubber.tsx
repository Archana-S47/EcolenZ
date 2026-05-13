"use client";

import { useSimulationStore } from "@/store/simulation-store";

export function TimeScrubber() {
  const timeStep = useSimulationStore((state) => state.timeStep);
  const setTimeStep = useSimulationStore((state) => state.setTimeStep);

  return (
    <div className="scrubber">
      <div className="row" style={{ marginBottom: 8 }}>
        <p className="value">Timeline</p>
        <p className="label">Hour {timeStep} / 72</p>
      </div>
      <input
        type="range"
        min={0}
        max={72}
        value={timeStep}
        onChange={(event) => setTimeStep(Number(event.target.value))}
        style={{ width: "100%" }}
      />
    </div>
  );
}
