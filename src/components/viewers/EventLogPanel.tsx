import { useState } from "react";
import { EventLogViewer } from "./EventLogViewer";
import { ZipViewer } from "./ZipViewer";
import {
  DISCOVERY_ALGORITHMS,
  usePatternDiscovery,
  type DiscoveryAlgorithm,
} from "../../hooks/usePatternDiscovery";
import { annotationsProvider } from "../../services/annotationsProvider";
import type { XesVariant } from "../../types/xes";
import "./EventLogPanel.css";

interface Props {
  /** The log's file; discovery reads it from disk. */
  path:     string;
  variants: XesVariant[];
}

type View = "variants" | "patterns";

/**
 * An event log: its variants, and the patterns discovered in it. Mount it
 * with `key={path}` so a newly selected log starts without patterns.
 */
export function EventLogPanel({ path, variants }: Props) {
  const { state, discover } = usePatternDiscovery(path);
  const [algorithm, setAlgorithm] = useState<DiscoveryAlgorithm>("lpmd");
  const [view, setView] = useState<View>("variants");

  const running = state.status === "running";
  const patterns = state.status === "done" ? state.patterns : null;

  const run = () => {
    setView("patterns");
    void discover(algorithm);
  };

  return (
    <div className="event-log-panel">
      <div className="discovery-toolbar">
        <div className="view-switch" role="group" aria-label="View">
          <button type="button" aria-pressed={view === "variants"} onClick={() => setView("variants")}>
            Variants ({variants.length})
          </button>
          <button
            type="button"
            aria-pressed={view === "patterns"}
            disabled={state.status === "idle"}
            onClick={() => setView("patterns")}
          >
            Patterns{patterns ? ` (${patterns.length})` : ""}
          </button>
        </div>

        <label className="discovery-algorithm">
          <span>Algorithm</span>
          <select
            value={algorithm}
            disabled={running}
            onChange={(e) => setAlgorithm(e.target.value as DiscoveryAlgorithm)}
          >
            {DISCOVERY_ALGORITHMS.map((a) => (
              <option key={a.id} value={a.id}>{a.label}</option>
            ))}
          </select>
        </label>
        <button type="button" className="discover-button" disabled={running} onClick={run}>
          {running ? "Discovering…" : "Discover patterns"}
        </button>
      </div>

      {view === "variants" ? (
        <EventLogViewer variants={variants} />
      ) : (
        <PatternsView state={state} />
      )}
    </div>
  );
}

function PatternsView({ state }: { state: ReturnType<typeof usePatternDiscovery>["state"] }) {
  const label = (id: DiscoveryAlgorithm) => DISCOVERY_ALGORITHMS.find((a) => a.id === id)?.label ?? id;

  switch (state.status) {
    case "idle":
      return null;
    case "running":
      return <p className="discovery-status" role="status">Discovering patterns with {label(state.algorithm)}…</p>;
    case "error":
      return <p className="parse-error">Discovery with {label(state.algorithm)} failed: {state.message}</p>;
    case "done":
      return state.patterns.length === 0 ? (
        <p className="discovery-status">{label(state.algorithm)} found no patterns in this log.</p>
      ) : (
        <ZipViewer
          key={state.algorithm}
          pnmlFiles={state.patterns}
          getAnnotations={annotationsProvider}
        />
      );
  }
}
