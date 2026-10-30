import React from "react";
import ReactMD from "./reactMD";
import { useWrite } from "@/app/write/writeClient";

/** 작성 상태를 마크다운으로 표시한다. 스크롤 컨테이너는 부모의 본문 동기화에 연결한다. */
function Preview({ containerRef }: {
  containerRef?: React.RefObject<HTMLDivElement | null>;
}) {
  const { state } = useWrite();

  return (
    <div
      ref={containerRef}
      className="write-preview-scroll"
    >
      <h1
        id="preview-title"
        style={{ lineHeight: "1.5" }}
        className="write-preview-title"
      >
        {state.title}
      </h1>
      <div id="previewContent" className="text-text1 h-auto w-full break-words">
        <ReactMD doc={state.content} />
      </div>
    </div>
  );
}
export default Preview;
