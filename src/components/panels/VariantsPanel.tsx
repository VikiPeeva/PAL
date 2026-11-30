import { useBackend } from "../../hooks/useBackend";
import { useParsed } from "../../hooks/useParsed";
import { filePathOf } from "../../utils/objects";
import { parseXes } from "../../utils/parseXes";
import { groupVariants } from "../../utils/groupVariants";
import { EventLogViewer } from "../viewers/EventLogViewer";
import { Loaded, ObjectPicker, PanelHeader, ParseError, Unbound, type PanelProps } from "./PanelParts";

const parseVariants = (text: string) => groupVariants(parseXes(text));

/** An event log's variants, as a scrolling list. */
export function VariantsPanel({ panel, object, candidates, bind }: PanelProps) {
  const text = useBackend<string>("read_file", filePathOf(object));
  const parsed = useParsed(text?.status === "ready" ? text.value : null, parseVariants);

  return (
    <>
      <PanelHeader>
        <ObjectPicker panel={panel} candidates={candidates} onPick={bind} />
      </PanelHeader>
      <div className="panel-scroll">
        {object === null ? <Unbound /> : (
          <Loaded load={text} what={object.name}>
            {() => parsed && (parsed.ok
              ? <EventLogViewer variants={parsed.value} />
              : <ParseError object={object} message={parsed.message} />)}
          </Loaded>
        )}
      </div>
    </>
  );
}
