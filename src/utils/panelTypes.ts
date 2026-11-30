import type { ObjectKind } from "./objects";

/*
 * Every panel type: its label, and the object kinds it accepts. Kept apart
 * from the components (`components/panels/registry.ts`) so the workspace rules
 * that use it stay pure and testable without React.
 *
 * Adding a panel type: a row here, a component file, a line in the registry.
 */

/** `creates` marks an action: it has a Run step and its results become objects of their own. */
export const PANEL_TYPES = {
  variants:  { label: "Variants",      accepts: ["eventLog"],             creates: false },
  petriNet:  { label: "Petri net",     accepts: ["petriNet"],             creates: false },
  netSet:    { label: "Net set",       accepts: ["netSet"],               creates: false },
  raw:       { label: "Raw text",      accepts: ["eventLog", "petriNet"], creates: false },
  discovery: { label: "LPM discovery", accepts: ["eventLog"],             creates: true  },
} as const satisfies Record<string, { label: string; accepts: readonly ObjectKind[]; creates: boolean }>;

export type PanelType = keyof typeof PANEL_TYPES;

/** The panel that opens when an object is clicked. */
export const DEFAULT_PANEL: Record<ObjectKind, PanelType> = {
  eventLog: "variants",
  petriNet: "petriNet",
  netSet:   "netSet",
};

export const accepts = (type: PanelType, kind: ObjectKind): boolean =>
  (PANEL_TYPES[type].accepts as readonly ObjectKind[]).includes(kind);
