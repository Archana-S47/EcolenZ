"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";

import { InterventionToolbar } from "@/components/intervention-toolbar";
import { ReportPanel } from "@/components/report-panel";
import { SimulationGuide } from "@/components/simulation-guide";
import { SimulationControls } from "@/components/simulation-controls";
import { TimeScrubber } from "@/components/time-scrubber";
import { useSimulationStore } from "@/store/simulation-store";

const SimMap = dynamic(() => import("@/components/sim-map"), { ssr: false });

export default function HomePage() {
  const nodes = useSimulationStore((state) => state.nodes);
  const edges = useSimulationStore((state) => state.edges);
  const timeStep = useSimulationStore((state) => state.timeStep);
  const maxReachedTimeStep = useSimulationStore((state) => state.maxReachedTimeStep);
  const controls = useSimulationStore((state) => state.controls);
  const selectedScenarioId = useSimulationStore((state) => state.selectedScenarioId);
  const scenarios = useSimulationStore((state) => state.scenarios);
  const lastHint = useSimulationStore((state) => state.lastHint);
  const clearHint = useSimulationStore((state) => state.clearHint);
  const ghostNodes = useSimulationStore((state) => state.ghostNodes);

  const floodedNodes = nodes.filter(
    (node) => node.status.impactState === "flooded" || node.status.impactState === "compound-failure",
  ).length;
  const blackoutNodes = nodes.filter(
    (node) => node.status.impactState === "blackout" || node.status.impactState === "compound-failure",
  ).length;
  const darkEdges = edges.filter((edge) => !edge.energized).length;
  const averageService = useMemo(
    () =>
      nodes.length === 0
        ? 0
        : Math.round(
            (nodes.reduce((sum, node) => sum + node.status.serviceLevel, 0) / nodes.length) *
              100,
          ),
    [nodes],
  );
  const scenarioLabel =
    scenarios.find((scenario) => scenario.id === selectedScenarioId)?.label ??
    (selectedScenarioId === "custom" ? "Custom Scenario" : selectedScenarioId);

  return (
    <main className="appShell">
      <section className="sideColumn left">
        <div className="panel stack">
          <div>
            <p className="label">EcolenZ Command Center</p>
            <h1 style={{ margin: "4px 0 6px" }}>Urban Resilience Simulator</h1>
            <p className="label">Flood + blackout propagation with intervention testing.</p>
          </div>

          <div className="metricsGrid">
            <div className="metricTile"><span>Hour</span><strong>{timeStep}h</strong></div>
            <div className="metricTile"><span>Scenario</span><strong>{scenarioLabel}</strong></div>
            <div className="metricTile"><span>Flooded</span><strong>{floodedNodes}</strong></div>
            <div className="metricTile"><span>Blackout</span><strong>{blackoutNodes}</strong></div>
            <div className="metricTile"><span>Dark Lines</span><strong>{darkEdges}</strong></div>
            <div className="metricTile"><span>Service</span><strong>{averageService}%</strong></div>
          </div>

          <div className="row">
            <span className="chip">Peak Hour: {maxReachedTimeStep}h</span>
            <span className="chip">Deployables: {ghostNodes.length}</span>
          </div>
        </div>
        <SimulationControls />
        <InterventionToolbar />
        <SimulationGuide />
      </section>

      <section className="mapColumn">
        <div className="mapFrame">
          <SimMap />
          {lastHint ? (
            <div className="hintBar">
              <span>{lastHint}</span>
              <button className="button" onClick={clearHint}>
                Dismiss
              </button>
            </div>
          ) : null}
          <div className="mapLegend">
            <strong>Node Effects</strong>
            <span><i className="lg normal" /> Normal</span>
            <span><i className="lg watch" /> Flood Watch</span>
            <span><i className="lg flood" /> Flooded</span>
            <span><i className="lg blackout" /> Blackout</span>
            <span><i className="lg compound" /> Compound Failure</span>
          </div>
          <TimeScrubber />
        </div>
      </section>

      <section className="sideColumn right">
        <ReportPanel />
        <div className="panel stack">
          <p className="label">Forcing Profile</p>
          <div className="row"><span className="label">Rain</span><span className="value">{Math.round(controls.monsoonIntensity * 100)}%</span></div>
          <div className="row"><span className="label">Tidal</span><span className="value">{Math.round(controls.tidalSurge * 100)}%</span></div>
          <div className="row"><span className="label">River</span><span className="value">{Math.round(controls.riverOverflow * 100)}%</span></div>
          <div className="row"><span className="label">Soil</span><span className="value">{Math.round(controls.soilSaturation * 100)}%</span></div>
          <div className="row"><span className="label">Grid Fragility</span><span className="value">{Math.round(controls.gridFragility * 100)}%</span></div>
        </div>
      </section>
    </main>
  );
}
