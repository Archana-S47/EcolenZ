"use client";

import { useState } from "react";

export function SimulationGuide() {
  const [open, setOpen] = useState(false);

  return (
    <div className="panel stack">
      <div className="row">
        <div>
          <p className="label">Guide</p>
          <h3 style={{ margin: "4px 0 0" }}>How To Operate</h3>
        </div>
        <button className="button" onClick={() => setOpen((prev) => !prev)}>
          {open ? "Hide" : "Show"}
        </button>
      </div>

      {open ? (
        <div className="guideText">
          <p>1. Pick a scenario, then tune sliders for rainfall, surge, overflow, and grid fragility.</p>
          <p>2. Move the time scrubber from 0 to 72h to see cascading flood and blackout effects.</p>
          <p>3. Activate a deployable and click near a vulnerable node on the map.</p>
          <p>3a. Manual attach flow: place deployable, click its ghost marker to select, then click target node to attach.</p>
          <p>4. Watch service level and compound failures; adjust interventions to reduce impact.</p>
          <p>5. Export the redacted report for the max-step incident snapshot.</p>
          <p><strong>Deployables: how to use</strong></p>
          <p>Flood Barrier: place at low-elevation coastal or river-adjacent nodes to reduce direct inundation.</p>
          <p>Mobile Pump: place at water pumps or dense residential zones where water depth rises fast.</p>
          <p>Road Drain Crew: stack on chronically waterlogged corridors for extra localized drainage relief.</p>
          <p>Backup Generator: place on substations, telecom hubs, or hospitals to preserve power locally.</p>
          <p>Temporary Substation: place near failed feeder zones to reintroduce power path stability.</p>
          <p>Smart Switch: place on branching grid nodes to isolate faults and reduce cascading line trips.</p>
          <p>Clinic Support Unit: place on hospital nodes when service level drops during compound failure.</p>
        </div>
      ) : (
        <p className="label">Open for quick operating instructions and interpretation tips.</p>
      )}
    </div>
  );
}
