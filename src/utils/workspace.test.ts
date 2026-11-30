import { describe, it, expect } from "vitest";
import { DEFAULT_PANEL, PANEL_TYPES, accepts } from "./panelTypes";
import {
  emptyWorkspace,
  objectById,
  workspaceReducer,
  type Workspace,
  type WorkspaceAction,
} from "./workspace";

const run = (...actions: WorkspaceAction[]): Workspace =>
  actions.reduce(workspaceReducer, emptyWorkspace);

const files = (...paths: string[]): WorkspaceAction => ({ type: "addFiles", paths });
const LOG = "/logs/order.xes";
const NET = "/nets/model.pnml";
const ZIP = "/nets/lpms.zip";

describe("addFiles", () => {
  it("adds each supported file once, as an object of its kind", () => {
    const ws = run(files(LOG, NET, ZIP, "/notes.txt", LOG));
    expect(ws.objects.map((o) => [o.name, o.kind])).toEqual([
      ["order.xes", "eventLog"],
      ["model.pnml", "petriNet"],
      ["lpms.zip", "netSet"],
    ]);
  });

  it("does not open a panel", () => {
    expect(run(files(LOG)).panels).toEqual([]);
  });
});

describe("panel types", () => {
  it("each kind's default panel accepts that kind", () => {
    for (const [kind, type] of Object.entries(DEFAULT_PANEL))
      expect(accepts(type, kind as keyof typeof DEFAULT_PANEL)).toBe(true);
  });

  it("only discovery creates objects", () => {
    const creators = Object.entries(PANEL_TYPES).filter(([, t]) => t.creates).map(([id]) => id);
    expect(creators).toEqual(["discovery"]);
  });
});

describe("openObject", () => {
  it("opens the object's default panel, bound to it, and focuses it", () => {
    const ws = run(files(LOG), { type: "openObject", id: LOG });
    expect(ws.panels).toEqual([{ id: "panel-1", type: "variants", objectId: LOG, outputId: null }]);
    expect(ws.activePanelId).toBe("panel-1");
  });

  it("focuses that panel if it is already open, instead of opening another", () => {
    const ws = run(
      files(LOG, NET),
      { type: "openObject", id: LOG },
      { type: "openObject", id: NET },
      { type: "openObject", id: LOG },
    );
    expect(ws.panels).toHaveLength(2);
    expect(ws.activePanelId).toBe("panel-1");
  });

  it("opens a second panel when the log is open only in another panel type", () => {
    const ws = run(files(LOG), { type: "addPanel", panelType: "raw" }, { type: "openObject", id: LOG });
    expect(ws.panels.map((p) => p.type)).toEqual(["raw", "variants"]);
  });
});

describe("addPanel", () => {
  it("binds to the active panel's object when the new panel accepts it", () => {
    const ws = run(files(NET, LOG), { type: "openObject", id: LOG }, { type: "addPanel", panelType: "discovery" });
    expect(ws.panels[1]).toMatchObject({ type: "discovery", objectId: LOG });
    expect(ws.activePanelId).toBe(ws.panels[1].id);
  });

  it("otherwise binds to the first object it accepts", () => {
    const ws = run(files(NET, LOG), { type: "openObject", id: NET }, { type: "addPanel", panelType: "variants" });
    expect(ws.panels[1].objectId).toBe(LOG);
  });

  it("stays unbound when no object fits", () => {
    expect(run(files(NET), { type: "addPanel", panelType: "variants" }).panels[0].objectId).toBeNull();
  });
});

describe("bindPanel", () => {
  it("rebinds to an object of an accepted kind, and ignores any other", () => {
    const LOG2 = "/logs/other.xes";
    let ws = run(files(LOG, LOG2, NET), { type: "openObject", id: LOG });
    ws = workspaceReducer(ws, { type: "bindPanel", panelId: "panel-1", objectId: LOG2 });
    expect(ws.panels[0].objectId).toBe(LOG2);
    ws = workspaceReducer(ws, { type: "bindPanel", panelId: "panel-1", objectId: NET });
    expect(ws.panels[0].objectId).toBe(LOG2);
  });
});

describe("closePanel", () => {
  const three = () =>
    run(
      files(LOG),
      { type: "addPanel", panelType: "variants" },
      { type: "addPanel", panelType: "raw" },
      { type: "addPanel", panelType: "discovery" },
    );

  it("focuses the right neighbour of the closed active panel", () => {
    const ws = workspaceReducer(
      workspaceReducer(three(), { type: "focusPanel", id: "panel-2" }),
      { type: "closePanel", id: "panel-2" },
    );
    expect(ws.activePanelId).toBe("panel-3");
  });

  it("falls back to the left neighbour when it was the last", () => {
    expect(workspaceReducer(three(), { type: "closePanel", id: "panel-3" }).activePanelId).toBe("panel-2");
  });

  it("keeps the focus when an inactive panel closes", () => {
    expect(workspaceReducer(three(), { type: "closePanel", id: "panel-1" }).activePanelId).toBe("panel-3");
  });

  it("leaves nothing focused when the last panel closes", () => {
    const ws = run(files(LOG), { type: "openObject", id: LOG }, { type: "closePanel", id: "panel-1" });
    expect(ws.activePanelId).toBeNull();
  });
});

describe("discovery", () => {
  const started = (id: string): WorkspaceAction => ({
    type: "discoveryStarted", panelId: "panel-1", id, fromId: LOG, algorithm: "lpmd",
  });
  const discovering = () => run(files(LOG), { type: "addPanel", panelType: "discovery" }, started("d1"));

  it("creates a running net set, named after its log and algorithm, as the panel's output", () => {
    const ws = discovering();
    expect(objectById(ws, "d1")).toMatchObject({
      kind: "netSet", name: "order.xes · LPMD", fromId: LOG, result: { status: "running" },
    });
    expect(ws.panels[0]).toMatchObject({ objectId: LOG, outputId: "d1" });
  });

  it("names a second run of the same algorithm apart", () => {
    const ws = workspaceReducer(discovering(), started("d2"));
    expect(objectById(ws, "d2")?.name).toBe("order.xes · LPMD #2");
    expect(ws.panels[0].outputId).toBe("d2");
    expect(ws.objects).toHaveLength(3);  // the first run's net set is kept
  });

  it("records the finished result", () => {
    const nets = [{ name: "LPMs-net_0.pnml", content: "<pnml/>" }];
    const ws = workspaceReducer(discovering(), { type: "discoveryFinished", id: "d1", result: { status: "done", nets } });
    expect(objectById(ws, "d1")).toMatchObject({ result: { status: "done", nets } });
  });

  it("drops a result whose net set was removed while it ran", () => {
    let ws = workspaceReducer(discovering(), { type: "removeObject", id: "d1" });
    ws = workspaceReducer(ws, { type: "discoveryFinished", id: "d1", result: { status: "error", message: "x" } });
    expect(objectById(ws, "d1")).toBeNull();
    expect(ws.panels[0].outputId).toBeNull();
  });

  it("keeps the net set, and where it came from, when its log is removed", () => {
    const ws = workspaceReducer(discovering(), { type: "removeObject", id: LOG });
    expect(objectById(ws, "d1")).toMatchObject({ fromName: "order.xes" });
    expect(ws.panels[0]).toMatchObject({ objectId: null, outputId: "d1" });
  });
});
