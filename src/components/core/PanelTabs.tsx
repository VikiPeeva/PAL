import { objectById, type Workspace } from "../../utils/workspace";
import { PANEL_TYPES, type PanelType } from "../../utils/panelTypes";
import "./PanelTabs.css";

interface Props {
  workspace: Workspace;
  onFocus:   (panelId: string) => void;
  onClose:   (panelId: string) => void;
  onAdd:     (type: PanelType) => void;
}

const PANEL_TYPE_IDS = Object.keys(PANEL_TYPES) as PanelType[];

/** One tab per open panel, named by its type and object, and a way to add one. */
export function PanelTabs({ workspace, onFocus, onClose, onAdd }: Props) {
  return (
    <div className="panel-tabs">
      {workspace.panels.map((panel) => {
        const label = PANEL_TYPES[panel.type].label;
        const object = objectById(workspace, panel.objectId)?.name;
        const active = panel.id === workspace.activePanelId;
        return (
          <div key={panel.id} className={`panel-tab${active ? " active" : ""}`}>
            <button
              type="button"
              className="panel-tab-select"
              aria-current={active}
              title={object ? `${label} of ${object}` : label}
              onClick={() => onFocus(panel.id)}
            >
              <span className="panel-tab-type">{label}</span>
              {object && <span className="panel-tab-object">{object}</span>}
            </button>
            <button
              type="button"
              className="panel-tab-close"
              aria-label={`Close ${label}${object ? ` of ${object}` : ""}`}
              title="Close"
              onClick={() => onClose(panel.id)}
            >×</button>
          </div>
        );
      })}

      {/* A select, not a menu, so it is keyboard-usable as is; it resets after each pick. */}
      <select
        className="panel-add"
        aria-label="Add a panel"
        value=""
        onChange={(e) => onAdd(e.target.value as PanelType)}
      >
        <option value="" disabled>+ Panel</option>
        {PANEL_TYPE_IDS.map((type) => (
          <option key={type} value={type}>{PANEL_TYPES[type].label}</option>
        ))}
      </select>
    </div>
  );
}
