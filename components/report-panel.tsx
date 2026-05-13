"use client";

import jsPDF from "jspdf";

import { redactReportSummary } from "@/lib/sim-engine";
import { useSimulationStore } from "@/store/simulation-store";

export function ReportPanel() {
  const getMaxHourSummary = useSimulationStore((state) => state.getMaxHourSummary);
  const selectedScenarioId = useSimulationStore((state) => state.selectedScenarioId);
  const scenarios = useSimulationStore((state) => state.scenarios);
  const controls = useSimulationStore((state) => state.controls);
  const summary = getMaxHourSummary();
  const safeSummary = redactReportSummary(summary);
  const scenarioLabel =
    scenarios.find((scenario) => scenario.id === selectedScenarioId)?.label ??
    (selectedScenarioId === "custom" ? "Custom Scenario" : selectedScenarioId);

  const exportPdf = () => {
    const doc = new jsPDF();
    let y = 14;

    doc.setFontSize(16);
    doc.text("Incident Simulation Report", 14, y);
    y += 10;

    doc.setFontSize(11);
    doc.text(`Scenario: ${scenarioLabel}`, 14, y);
    y += 7;
    doc.text(`Max TimeStep: ${safeSummary.timeStep}h`, 14, y);
    y += 7;
    doc.text(
      `Controls: Rain ${Math.round(controls.monsoonIntensity * 100)}% | Tide ${Math.round(
        controls.tidalSurge * 100,
      )}% | River ${Math.round(controls.riverOverflow * 100)}% | Drain ${Math.round(
        controls.drainageEfficiency * 100,
      )}% | Wind ${Math.round(controls.windStress * 100)}% | Response ${Math.round(
        controls.emergencyResponse * 100,
      )}% | Soil ${Math.round(controls.soilSaturation * 100)}% | Grid ${Math.round(
        controls.gridFragility * 100,
      )}%`,
      14,
      y,
      { maxWidth: 180 },
    );
    y += 12;
    doc.text(`Failed Nodes: ${safeSummary.failedNodes.length}`, 14, y);
    y += 7;
    doc.text(`Total Affected Population: ${safeSummary.totalAffectedPopulation}`, 14, y);
    y += 10;

    doc.text("Failed Node Details:", 14, y);
    y += 7;

    safeSummary.failedNodes.forEach((node, index) => {
      const line = `${index + 1}. ${node.label} | ${node.type} | Impact: ${
        node.status.impactState
      } | Service: ${Math.round(node.status.serviceLevel * 100)}% | Address: ${
        node.address ?? "N/A"
      } | Coordinator: ${node.coordinatorName ?? "N/A"} | Phone: ${
        node.coordinatorPhone ?? "N/A"
      }`;
      doc.text(line, 14, y, { maxWidth: 180 });
      y += 12;
      if (y > 270) {
        doc.addPage();
        y = 14;
      }
    });

    doc.text("Deployed GhostNodes:", 14, y);
    y += 7;
    safeSummary.deployedGhostNodes.forEach((ghost, index) => {
      doc.text(
        `${index + 1}. ${ghost.type} | Attached Node: ${ghost.attachedNodeId ?? "None"} | Deployed At Hour: ${
          ghost.deployedAtHour
        }`,
        14,
        y,
      );
      y += 7;
      if (y > 280) {
        doc.addPage();
        y = 14;
      }
    });

    doc.save("incident_report_redacted.pdf");
  };

  return (
    <div className="panel stack">
      <div>
        <p className="label">Phase 5</p>
        <h2 style={{ margin: "4px 0 0" }}>Action Plan & Report</h2>
      </div>

      <div className="stack">
        <div className="row">
          <p className="label">Scenario</p>
          <p className="value">{scenarioLabel}</p>
        </div>
        <div className="row">
          <p className="label">Max TimeStep</p>
          <p className="value">{safeSummary.timeStep}h</p>
        </div>
        <div className="row">
          <p className="label">Failed Nodes</p>
          <p className="value">{safeSummary.failedNodes.length}</p>
        </div>
        <div className="row">
          <p className="label">Affected Population</p>
          <p className="value">{safeSummary.totalAffectedPopulation}</p>
        </div>
        <div className="row">
          <p className="label">GhostNodes</p>
          <p className="value">{safeSummary.deployedGhostNodes.length}</p>
        </div>
      </div>

      <button className="button active" onClick={exportPdf}>
        Export Redacted PDF
      </button>
    </div>
  );
}
