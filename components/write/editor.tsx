import { useEffect, useRef } from "react";
import ToolBar from "./toolbar";
import TagInput from "../ui/input/tagInput";
import { useWrite } from "@/app/write/writeClient";
import useCodeMirror from "@/app/lib/use-codemirror";
import { TextAreaField } from "../ui/input/textAreaField";

interface EditorProps {
  content: string;
  onChange: (content: string) => void;
  scrollRef: React.RefObject<HTMLDivElement | null>;
}

/** 제목·태그·서식 도구와 본문 입력을 하나의 스크롤 영역에 배치하고 작성 Context에 변경을 반영한다. */
const Editor: React.FC<EditorProps> = ({
  content,
  onChange,
  scrollRef,
}) => {
  const { dispatch, state } = useWrite();
  const titleArea = useRef<HTMLTextAreaElement>(null);
  const [refContainer, editorViewRef] = useCodeMirror<HTMLDivElement>({
    initialDoc: content,
    onChange,
  });
  const editorView = editorViewRef.current;

  const onTitleChange = () => {
    const { current } = titleArea;

    dispatch({
      type: "SET_FORM",
      payload: {
        ...state,
        title: current?.value,
      },
    });
    current!.style.height = "auto";
    current!.style.height = current!.scrollHeight + "px";
  };

  useEffect(() => {
    const { current } = titleArea;
    current!.style.height = "auto";
    current!.style.height = current!.scrollHeight + "px";
  }, [state.title]);

  return (
    <div ref={scrollRef} className="write-editor-scroll">
      <div className="write-editor-document">
        <div className="write-editor-heading">
          <div className="w-full h-auto ">
            <TextAreaField
              style={{ lineHeight: "1.5" }}
              spellCheck={false}
              aria-label="글 제목"
              ref={(element) => {
                titleArea.current = element;
              }}
              rows={1}
              value={state.title}
              onChange={onTitleChange}
              placeholder="제목"
              className="write-title"
            />
            <div
              id="title-bar"
              className="write-title-divider"
            ></div>
          </div>
          <div id="tag-area" className="relative w-full flex flex-col z-10">
            <TagInput
              className="w-full h-full flex flex-wrap gap-2 flex-grow"
              tags={state.tag}
              callback={(tag) =>
                dispatch({
                  type: "SET_FORM",
                  payload: {
                    tag,
                  },
                })
              }
            />
          </div>
          <div className="write-toolbar-wrap">
            {editorView && <ToolBar editorView={editorView} theme={"light"} />}
          </div>
        </div>

        <div
          onClick={() => {
            editorView?.focus();
          }}
          className="write-editor-content"
        >
          <div>
            <div id="editor-wrapper" className="relative" ref={refContainer}>
              <div
                id="editor-placeholder"
                className="pointer-events-none absolute left-1 top-1 text-text3"
              >
                <span
                  className={`${
                    editorView &&
                    (editorView.contentDOM.innerText.trim().length > 0 ||
                      editorView.contentDOM.children.length > 1)
                      ? "hidden"
                      : "inline-block"
                  }`}
                >
                  내용
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Editor;
