import { fileKindOf, fileName, type FileKind } from "./fileTypes";
import { algorithmSpec, type DiscoveryAlgorithm } from "./discovery";
import { DEFAULT_PANEL, accepts, type PanelType } from "./panelTypes";
import type { DiscoveredObject, DiscoveryResult, FileObject, ObjectKind, PalObject } from "./objects";

/*
 * The workspace: the objects the user has (`objects.ts`) and the panels open
 * on them. A panel is a view or an action; it accepts objects of some kinds,
 * and is bound to at most one. Everything here is pure, so the rules are
 * testable without React.
 */

const KIND_OF_FILE: Record<FileKind, ObjectKind> = {
  eventLog: "eventLog",
  petriNet: "petriNet",
  archive:  "netSet",
};

export interface Panel {
  id:       string;
  type:     PanelType;
  objectId: string | null;
  /** An action's latest result, which it shows; null for views. */
  outputId: string | null;
}

export interface Workspace {
  objects:       PalObject[];
  panels:        Panel[];
  activePanelId: string | null;
  nextPanel:     number;
}

export const emptyWorkspace: Workspace = { objects: [], panels: [], activePanelId: null, nextPanel: 1 };

export type WorkspaceAction =
  | { type: "addFiles";     paths: string[] }
  | { type: "removeObject"; id: string }
  | { type: "openObject";   id: string }
  | { type: "addPanel";     panelType: PanelType }
  | { type: "closePanel";   id: string }
  | { type: "focusPanel";   id: string }
  | { type: "bindPanel";    panelId: string; objectId: string }
  | { type: "discoveryStarted";  panelId: string; id: string; fromId: string; algorithm: DiscoveryAlgorithm }
  | { type: "discoveryFinished"; id: string; result: Exclude<DiscoveryResult, { status: "running" }> };

export const objectById = (ws: Workspace, id: string | null): PalObject | null =>
  ws.objects.find((o) => o.id === id) ?? null;

/** "log.xes · LPMD", then "log.xes · LPMD #2", … so every name stays unique. */
function discoveredName(objects: PalObject[], fromName: string, algorithm: DiscoveryAlgorithm): string {
  const base = `${fromName} · ${algorithmSpec(algorithm).tag}`;
  const taken = new Set(objects.map((o) => o.name));
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base} #${n}`)) n++;
  return `${base} #${n}`;
}

function withNewPanel(ws: Workspace, type: PanelType, objectId: string | null): Workspace {
  const panel: Panel = { id: `panel-${ws.nextPanel}`, type, objectId, outputId: null };
  return { ...ws, panels: [...ws.panels, panel], activePanelId: panel.id, nextPanel: ws.nextPanel + 1 };
}

export function workspaceReducer(ws: Workspace, action: WorkspaceAction): Workspace {
  switch (action.type) {
    case "addFiles": {
      const known = new Set(ws.objects.map((o) => o.id));
      const added: FileObject[] = [];
      for (const path of action.paths) {
        const fileKind = fileKindOf(path);
        if (!fileKind || known.has(path)) continue;
        known.add(path);
        added.push({ source: "file", id: path, name: fileName(path), kind: KIND_OF_FILE[fileKind], path });
      }
      return added.length ? { ...ws, objects: [...ws.objects, ...added] } : ws;
    }

    case "removeObject":
      // Panels stay open, unbound; what was created from the object stays too.
      return {
        ...ws,
        objects: ws.objects.filter((o) => o.id !== action.id),
        panels: ws.panels.map((p) => ({
          ...p,
          objectId: p.objectId === action.id ? null : p.objectId,
          outputId: p.outputId === action.id ? null : p.outputId,
        })),
      };

    case "openObject": {
      const object = objectById(ws, action.id);
      if (!object) return ws;
      const type = DEFAULT_PANEL[object.kind];
      const open = ws.panels.find((p) => p.type === type && p.objectId === object.id);
      return open ? { ...ws, activePanelId: open.id } : withNewPanel(ws, type, object.id);
    }

    case "addPanel": {
      // Bind to what the user is looking at if it fits, else the first object that does.
      const current = objectById(ws, ws.panels.find((p) => p.id === ws.activePanelId)?.objectId ?? null);
      const fits = (o: PalObject | null) => o !== null && accepts(action.panelType, o.kind);
      const object = fits(current) ? current : ws.objects.find(fits) ?? null;
      return withNewPanel(ws, action.panelType, object?.id ?? null);
    }

    case "closePanel": {
      const index = ws.panels.findIndex((p) => p.id === action.id);
      if (index === -1) return ws;
      const panels = ws.panels.filter((p) => p.id !== action.id);
      const activePanelId =
        ws.activePanelId === action.id
          ? (panels[index] ?? panels[index - 1])?.id ?? null  // the right neighbour, else the left
          : ws.activePanelId;
      return { ...ws, panels, activePanelId };
    }

    case "focusPanel":
      return ws.panels.some((p) => p.id === action.id) ? { ...ws, activePanelId: action.id } : ws;

    case "bindPanel": {
      const object = objectById(ws, action.objectId);
      return {
        ...ws,
        panels: ws.panels.map((p) =>
          p.id === action.panelId && object && accepts(p.type, object.kind) ? { ...p, objectId: object.id } : p,
        ),
      };
    }

    case "discoveryStarted": {
      const from = objectById(ws, action.fromId);
      if (!from) return ws;
      const created: DiscoveredObject = {
        source: "discovery",
        id: action.id,
        name: discoveredName(ws.objects, from.name, action.algorithm),
        kind: "netSet",
        fromId: from.id,
        fromName: from.name,
        algorithm: action.algorithm,
        result: { status: "running" },
      };
      return {
        ...ws,
        objects: [...ws.objects, created],
        panels: ws.panels.map((p) => (p.id === action.panelId ? { ...p, outputId: created.id } : p)),
      };
    }

    case "discoveryFinished":
      // A run whose object was removed meanwhile finds nothing to update.
      return {
        ...ws,
        objects: ws.objects.map((o) =>
          o.id === action.id && o.source === "discovery" ? { ...o, result: action.result } : o,
        ),
      };
  }
}
