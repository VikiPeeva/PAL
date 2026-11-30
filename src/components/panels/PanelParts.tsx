import type { ReactNode } from "react";
import { PANEL_TYPES } from "../../utils/panelTypes";
import type { DiscoveryAlgorithm } from "../../utils/discovery";
import type { PalObject } from "../../utils/objects";
import type { Panel } from "../../utils/workspace";
import type { Load } from "../../hooks/useBackend";
import { LoadingState } from "../shared/LoadingState";

/*
 * What every panel gets, and the pieces panels are built from. A panel renders
 * all of itself: a <PanelHeader> (its object picker and any controls), then a
 * body, `panel-scroll` for a page or `panel-canvas` for a viewer that pans and
 * zooms itself.
 */

/** The props of every panel type. */
export interface PanelProps {
  panel:      Panel;
  /** The object it is bound to, or null until one is chosen. */
  object:     PalObject | null;
  /** The objects it may be bound to. */
  candidates: PalObject[];
  bind:       (objectId: string) => void;
  /** Finds any object by id, e.g. an action's latest output. */
  lookup:     (id: string | null) => PalObject | null;
  discover:   (fromId: string, algorithm: DiscoveryAlgorithm) => void;
}

export function PanelHeader({ children }: { children: ReactNode }) {
  return <div className="panel-header">{children}</div>;
}

const KIND_NAMES = {
  eventLog: { one: "an event log", none: "event log" },
  petriNet: { one: "a Petri net",  none: "Petri net" },
  netSet:   { one: "a net set",    none: "net set" },
} as const;

/** "<Panel label> of [object]": which object the panel is on. */
export function ObjectPicker({ panel, candidates, onPick }: {
  panel:      Panel;
  candidates: PalObject[];
  onPick:     (objectId: string) => void;
}) {
  const type = PANEL_TYPES[panel.type];
  const kinds = (form: "one" | "none") => type.accepts.map((k) => KIND_NAMES[k][form]).join(" or ");

  return (
    <label className="panel-field">
      <span>{type.label} of</span>
      <select value={panel.objectId ?? ""} disabled={candidates.length === 0} onChange={(e) => onPick(e.target.value)}>
        {panel.objectId === null && (
          <option value="" disabled>
            {candidates.length ? `Choose ${kinds("one")}…` : `No ${kinds("none")} yet`}
          </option>
        )}
        {candidates.map((o) => (
          <option key={o.id} value={o.id}>{o.name}</option>
        ))}
      </select>
    </label>
  );
}

/** The body of a panel not yet bound to an object. */
export function Unbound() {
  return <p className="panel-hint">Choose what this panel shows above.</p>;
}

/** Renders a load: a spinner, its error, or `children` with the value. */
export function Loaded<T>({ load, what, children }: {
  load:     Load<T> | null;
  what:     string;
  children: (value: T) => ReactNode;
}) {
  if (load === null) return null;
  switch (load.status) {
    case "loading": return <LoadingState message={`Reading ${what}…`} />;
    case "error":   return <p className="parse-error">Couldn't read {what}: {load.message}</p>;
    case "ready":   return <>{children(load.value)}</>;
  }
}

export function ParseError({ object, message }: { object: PalObject; message: string }) {
  return (
    <p className="parse-error">
      Couldn't parse {object.name}: {message}. A Raw text panel shows its contents.
    </p>
  );
}
