import type { ComponentType } from "react";
import type { PanelType } from "../../utils/panelTypes";
import type { PanelProps } from "./PanelParts";
import { VariantsPanel } from "./VariantsPanel";
import { PetriNetPanel } from "./PetriNetPanel";
import { NetSetPanel } from "./NetSetPanel";
import { RawTextPanel } from "./RawTextPanel";
import { DiscoveryPanel } from "./DiscoveryPanel";

/** The component of each panel type. A type without one does not compile. */
export const PANEL_COMPONENTS: Record<PanelType, ComponentType<PanelProps>> = {
  variants:  VariantsPanel,
  petriNet:  PetriNetPanel,
  netSet:    NetSetPanel,
  raw:       RawTextPanel,
  discovery: DiscoveryPanel,
};
