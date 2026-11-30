import { useBackend } from "../../hooks/useBackend";
import { filePathOf } from "../../utils/objects";
import { Loaded, ObjectPicker, PanelHeader, Unbound, type PanelProps } from "./PanelParts";

/** A file's contents as plain text, whether or not it parses. */
export function RawTextPanel({ panel, object, candidates, bind }: PanelProps) {
  const text = useBackend<string>("read_file", filePathOf(object));

  return (
    <>
      <PanelHeader>
        <ObjectPicker panel={panel} candidates={candidates} onPick={bind} />
      </PanelHeader>
      <div className="panel-scroll">
        {object === null ? <Unbound /> : (
          <Loaded load={text} what={object.name}>
            {(content) => <pre className="file-content">{content}</pre>}
          </Loaded>
        )}
      </div>
    </>
  );
}
