import { useReducer } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useDragDrop } from "./hooks/useDragDrop";
import { ALLOWED_EXTENSIONS } from "./utils/fileTypes";
import { emptyWorkspace, objectById, workspaceReducer } from "./utils/workspace";
import type { DiscoveryAlgorithm } from "./utils/discovery";
import type { ZipPnmlFile } from "./types/pnml";
import { ObjectBar } from "./components/core/ObjectBar";
import { EmptyState } from "./components/core/EmptyState";
import { PanelTabs } from "./components/core/PanelTabs";
import { PanelView } from "./components/panels/PanelView";
import "./App.css";

function App() {
  const [workspace, dispatch] = useReducer(workspaceReducer, emptyWorkspace);
  const addPaths = (paths: string[]) => dispatch({ type: "addFiles", paths });
  const { isDragging } = useDragDrop(addPaths);

  const handleAddFiles = async () => {
    const paths: string[] = await invoke("pick_files", { extensions: ALLOWED_EXTENSIONS });
    if (paths.length > 0) addPaths(paths);
  };

  /** Runs discovery on a file's log; the run is a net set from the start, filled in when done. */
  const discover = async (panelId: string, fromId: string, algorithm: DiscoveryAlgorithm) => {
    const from = objectById(workspace, fromId);
    if (from?.source !== "file") return;
    const id = crypto.randomUUID();
    dispatch({ type: "discoveryStarted", panelId, id, fromId, algorithm });
    try {
      const nets = await invoke<ZipPnmlFile[]>("discover_patterns", { path: from.path, algorithm });
      dispatch({ type: "discoveryFinished", id, result: { status: "done", nets } });
    } catch (e) {
      dispatch({ type: "discoveryFinished", id, result: { status: "error", message: String(e) } });
    }
  };

  const activePanel = workspace.panels.find((p) => p.id === workspace.activePanelId);

  return (
    <main className={`container${isDragging ? " drag-over" : ""}`}>
      <div className="workspace">
        {isDragging && <div className="drop-hint">Drop files here</div>}

        {workspace.objects.length + workspace.panels.length > 0 && (
          <PanelTabs
            workspace={workspace}
            onFocus={(id) => dispatch({ type: "focusPanel", id })}
            onClose={(id) => dispatch({ type: "closePanel", id })}
            onAdd={(panelType) => dispatch({ type: "addPanel", panelType })}
          />
        )}

        {workspace.panels.map((panel) => (
          <PanelView
            key={panel.id}
            panel={panel}
            workspace={workspace}
            hidden={panel.id !== workspace.activePanelId}
            bind={(objectId) => dispatch({ type: "bindPanel", panelId: panel.id, objectId })}
            discover={(fromId, algorithm) => void discover(panel.id, fromId, algorithm)}
          />
        ))}

        {workspace.panels.length === 0 && (
          workspace.objects.length === 0 ? (
            <EmptyState />
          ) : (
            <p className="workspace-hint">Click an object below to view it, or add a panel above.</p>
          )
        )}
      </div>

      <ObjectBar
        objects={workspace.objects}
        activeObjectId={activePanel?.objectId ?? null}
        onOpen={(id) => dispatch({ type: "openObject", id })}
        onRemove={(id) => dispatch({ type: "removeObject", id })}
        onAddFiles={handleAddFiles}
      />
    </main>
  );
}

export default App;
