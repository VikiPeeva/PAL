import { useBackend } from "../../hooks/useBackend";
import { useParsed } from "../../hooks/useParsed";
import { filePathOf } from "../../utils/objects";
import { buildAnnotatedNet } from "../../utils/buildAnnotatedNet";
import { annotationsProvider } from "../../services/annotationsProvider";
import { PetriNetViewer } from "../viewers/processModels/PetriNetViewer.tsx";
import { Loaded, ObjectPicker, PanelHeader, ParseError, Unbound, type PanelProps } from "./PanelParts";

const parseNet = (text: string) => buildAnnotatedNet(text, annotationsProvider);

/** One Petri net, in a viewer that fills the panel. */
export function PetriNetPanel({ panel, object, candidates, bind }: PanelProps) {
  const text = useBackend<string>("read_file", filePathOf(object));
  const parsed = useParsed(text?.status === "ready" ? text.value : null, parseNet);

  return (
    <>
      <PanelHeader>
        <ObjectPicker panel={panel} candidates={candidates} onPick={bind} />
      </PanelHeader>
      <div className="panel-canvas">
        {object === null ? <Unbound /> : (
          <Loaded load={text} what={object.name}>
            {() => parsed && (parsed.ok
              ? <PetriNetViewer annotatedNet={parsed.value} />
              : <ParseError object={object} message={parsed.message} />)}
          </Loaded>
        )}
      </div>
    </>
  );
}
