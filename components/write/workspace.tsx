"use client";

import "./workspace.css";

import dynamic from "next/dynamic";
import { useState } from "react";
import DefButton from "../ui/buttons/defButton";

const Editor = dynamic(() => import("./editor"), { ssr: false });
const Preview = dynamic(() => import("./preview"), { ssr: false });

interface WriteWorkspaceProps {
  content: string;
  onChange: (content: string) => void;
  editorScrollRef: React.RefObject<HTMLDivElement | null>;
  previewRef: React.RefObject<HTMLDivElement | null>;
  isPublished: boolean;
  isSaving: boolean;
  onExit: () => void;
  onSaveDraft: () => void;
  onPublish: () => void;
}

/**
 * 편집기와 미리보기를 화면 높이 안에 배치하고 저장 버튼을 하단에 유지한다.
 * 좁은 화면에서는 보기만 전환하며 두 패널을 유지해 입력 내용과 스크롤 위치를 보존한다.
 */
export default function WriteWorkspace({ content, onChange, editorScrollRef, previewRef, isPublished, isSaving, onExit, onSaveDraft, onPublish }: WriteWorkspaceProps) {
  const [activePane, setActivePane] = useState<"editor" | "preview">("editor");

  return <main id="write" className="write-workspace" aria-label="글쓰기">
    <div className="write-mobile-switch" role="group" aria-label="글쓰기 화면 전환">
      <button type="button" aria-pressed={activePane === "editor"} aria-controls="editorContainer" onClick={() => setActivePane("editor")}>작성</button>
      <button type="button" aria-pressed={activePane === "preview"} aria-controls="previewWrapper" onClick={() => setActivePane("preview")}>미리보기</button>
    </div>
    <div className="write-panes" data-active-pane={activePane}>
      <section id="editorContainer" className="write-pane write-editor-pane" aria-label="마크다운 작성">
        <div className="write-pane-heading">마크다운</div>
        <Editor content={content} onChange={onChange} scrollRef={editorScrollRef} />
      </section>
      <section id="previewWrapper" className="write-pane write-preview-pane" aria-label="글 미리보기">
        <div className="write-pane-heading">미리보기</div>
        <Preview containerRef={previewRef} />
      </section>
    </div>
    <footer id="editor_footer" className="write-footer">
      <div className="write-exit"><DefButton btnColor="black" innerItem="나가기" onClickEvt={onExit} /></div>
      <div className="write-save-actions">
        {!isPublished && <div><DefButton btnColor="black" innerItem="임시저장" onClickEvt={onSaveDraft} disabled={isSaving} /></div>}
        <div className="write-publish"><DefButton btnColor="cyan" innerItem={isSaving ? "저장 중…" : isPublished ? "수정하기" : "작성하기"} onClickEvt={onPublish} disabled={isSaving} /></div>
      </div>
    </footer>
  </main>;
}
