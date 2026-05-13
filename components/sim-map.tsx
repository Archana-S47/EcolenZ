"use client";

import L, { DivIcon } from "leaflet";
import { MapContainer, Marker, Polyline, TileLayer, Tooltip, useMapEvents } from "react-leaflet";

import { useSimulationStore } from "@/store/simulation-store";
import type { InfraNode } from "@/lib/types";

const mapCenter: [number, number] = [13.0418, 80.2288];

const nodeClass = (node: InfraNode): string => {
  if (node.status.impactState === "compound-failure") return "node-compound";
  if (node.status.impactState === "blackout") return "node-blackout";
  if (node.status.impactState === "flooded") return "node-flooded";
  if (node.status.impactState === "flood-watch") return "node-watch";
  return "node-normal";
};

const makeNodeIcon = (node: InfraNode): DivIcon =>
  L.divIcon({
    className: "node-icon-wrapper",
    html: `<svg width="20" height="20" viewBox="0 0 20 20" class="node-icon ${nodeClass(node)}"><circle cx="10" cy="10" r="8"/></svg>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });

function MapClickCapture() {
  const deployIntervention = useSimulationStore((state) => state.deployIntervention);
  const deployMode = useSimulationStore((state) => state.deployMode);

  useMapEvents({
    click(event) {
      if (!deployMode) return;
      deployIntervention(event.latlng.lat, event.latlng.lng);
    },
  });

  return null;
}

export default function SimMap() {
  const nodes = useSimulationStore((state) => state.nodes);
  const edges = useSimulationStore((state) => state.edges);
  const ghostNodes = useSimulationStore((state) => state.ghostNodes);
  const deployMode = useSimulationStore((state) => state.deployMode);
  const selectedGhostId = useSimulationStore((state) => state.selectedGhostId);
  const deployIntervention = useSimulationStore((state) => state.deployIntervention);
  const selectGhostForAttach = useSimulationStore((state) => state.selectGhostForAttach);
  const attachSelectedGhostToNode = useSimulationStore((state) => state.attachSelectedGhostToNode);

  const nodeLookup = new Map(nodes.map((node) => [node.id, node]));

  return (
    <MapContainer center={mapCenter} zoom={11} style={{ height: "100%", width: "100%" }}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <MapClickCapture />

      {edges.map((edge) => {
        const from = nodeLookup.get(edge.from);
        const to = nodeLookup.get(edge.to);
        if (!from || !to) return null;

        let color = "#73827d";
        if (!edge.energized) color = "#b71c1c";
        else if (from.status.impactState === "flooded" || to.status.impactState === "flooded")
          color = "#1576ff";
        else if (
          from.status.impactState === "flood-watch" ||
          to.status.impactState === "flood-watch"
        )
          color = "#2ca7ff";

        return (
          <Polyline
            key={edge.id}
            positions={[
              [from.lat, from.lng],
              [to.lat, to.lng],
            ]}
            pathOptions={{
              color,
              weight: edge.energized ? 3.5 : 4.5,
              opacity: edge.energized ? 0.88 : 0.95,
              dashArray: edge.energized ? undefined : "4 6",
            }}
          />
        );
      })}

      {nodes.map((node) => (
        <Marker
          key={node.id}
          position={[node.lat, node.lng]}
          icon={makeNodeIcon(node)}
          eventHandlers={{
            click: (event) => {
              event.originalEvent.stopPropagation();
              if (selectedGhostId) {
                attachSelectedGhostToNode(node.id);
                return;
              }
              if (deployMode) {
                deployIntervention(node.lat, node.lng, node.id);
              }
            },
          }}
        >
          <Tooltip direction="top" offset={[0, -8]}>
            <div>
              <strong>{node.label}</strong>
              <br />
              {node.type}
              <br />
              Flooded: {node.status.isFlooded ? "Yes" : "No"}
              <br />
              Power: {node.status.hasPower ? "On" : "Off"}
              <br />
              Water: {node.status.waterDepth.toFixed(2)}m
              <br />
              Service: {Math.round(node.status.serviceLevel * 100)}%
              <br />
              Impact: {node.status.impactState}
            </div>
          </Tooltip>
        </Marker>
      ))}

      {ghostNodes.map((ghost) => (
        <Marker
          key={ghost.id}
          position={[ghost.lat, ghost.lng]}
          icon={L.divIcon({
            className: "ghost-icon",
            html: `<div style="width:15px;height:15px;border-radius:50%;background:${
              ghost.type === "BackupGenerator"
                ? "#ffcc00"
                : ghost.type === "FloodBarrier"
                  ? "#ffffff"
                  : ghost.type === "MobilePump"
                    ? "#00d1ff"
                    : ghost.type === "SmartSwitch"
                      ? "#ff6f3d"
                      : ghost.type === "TemporarySubstation"
                        ? "#b7ff2c"
                        : ghost.type === "RoadDrainCrew"
                          ? "#ff7bac"
                          : "#a783ff"
            };border:2px solid #111;"></div>`,
            iconSize: [15, 15],
            iconAnchor: [8, 8],
          })}
          eventHandlers={{
            click: (event) => {
              event.originalEvent.stopPropagation();
              selectGhostForAttach(ghost.id);
            },
          }}
        >
          <Tooltip>
            {ghost.type} {ghost.attachedNodeId ? `-> ${ghost.attachedNodeId}` : "(unattached)"}
            {selectedGhostId === ghost.id ? " [selected]" : ""}
          </Tooltip>
        </Marker>
      ))}

    </MapContainer>
  );
}
