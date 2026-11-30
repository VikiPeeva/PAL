import { objectById, type Panel, type Workspace } from "../../utils/workspace";
import { PANEL_TYPES, accepts } from "../../utils/panelTypes";
import { PANEL_COMPONENTS } from "./registry";
import type { PanelProps } from "./PanelParts";
import "./Panels.css";

interface Props {
  panel:     Panel;
  workspace: Workspace;
  hidden:    boolean;
  bind:      PanelProps["bind"];
  discover:  PanelProps["discover"];
}

/**
 * One open panel: renders its type's component with the props every panel
 * gets. Hidden panels stay mounted, so switching tabs keeps each one's state
 * (selection, zoom, chosen algorithm).
 */
export function PanelView({ panel, workspace, hidden, bind, discover }: Props) {
  const Component = PANEL_COMPONENTS[panel.type];
  return (
    <section className="panel" hidden={hidden} aria-label={`${PANEL_TYPES[panel.type].label} panel`}>
      <Component
        panel={panel}
        object={objectById(workspace, panel.objectId)}
        candidates={workspace.objects.filter((o) => accepts(panel.type, o.kind))}
        bind={bind}
        lookup={(id) => objectById(workspace, id)}
        discover={discover}
      />
    </section>
  );
}
