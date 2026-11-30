import { useState } from "react";
import { DISCOVERY_ALGORITHMS, type DiscoveryAlgorithm } from "../../utils/discovery";
import { DiscoveredNets } from "./NetSetPanel";
import { ObjectPicker, PanelHeader, Unbound, type PanelProps } from "./PanelParts";

/**
 * LPM discovery, an action: pick a log and an algorithm, Run. Each run creates
 * a net set object of its own, and the panel shows the latest one.
 */
export function DiscoveryPanel({ panel, object, candidates, bind, lookup, discover }: PanelProps) {
  const [algorithm, setAlgorithm] = useState<DiscoveryAlgorithm>("lpmd");

  const latest = lookup(panel.outputId);
  const output = latest?.source === "discovery" ? latest : null;
  const running = output?.result.status === "running";
  // Discovery reads the log from disk, so it runs on imported files only.
  const canRun = object?.source === "file" && !running;

  return (
    <>
      <PanelHeader>
        <ObjectPicker panel={panel} candidates={candidates} onPick={bind} />
        <label className="panel-field">
          <span>Algorithm</span>
          <select value={algorithm} onChange={(e) => setAlgorithm(e.target.value as DiscoveryAlgorithm)}>
            {DISCOVERY_ALGORITHMS.map((a) => (
              <option key={a.id} value={a.id}>{a.label}</option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="panel-run"
          disabled={!canRun}
          onClick={() => object && discover(object.id, algorithm)}
        >
          {running ? "Discovering…" : "Discover patterns"}
        </button>
      </PanelHeader>

      <div className="panel-canvas">
        {object === null ? <Unbound />
          : output === null ? (
            <p className="panel-hint">Each run adds its patterns to your objects as a net set, and shows it here.</p>
          ) : (
            <>
              <p className="panel-caption">
                Showing <strong>{output.name}</strong>, one of your objects.
              </p>
              <DiscoveredNets object={output} />
            </>
          )}
      </div>
    </>
  );
}
