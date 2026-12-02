"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";

const initialMarkdown = "# 개발 기록\n\n오늘 배운 내용을 기록해 보세요.\n\n- 첫 번째 배움\n- **인상 깊었던 내용**";

/** 입력한 마크다운을 현재 화면에서만 미리 본다. 저장이나 서버 전송을 하지 않는다. */
export default function MarkdownPreview() {
  const [markdown, setMarkdown] = useState(initialMarkdown);

  return <div className="portfolio-markdown">
    <div className="portfolio-markdown-editor">
      <label htmlFor="portfolio-markdown-input">마크다운 작성</label>
      <textarea id="portfolio-markdown-input" value={markdown} onChange={(event) => setMarkdown(event.target.value)} maxLength={2000} spellCheck={false} />
      <button type="button" onClick={() => setMarkdown(initialMarkdown)}>예시로 초기화</button>
    </div>
    <div className="portfolio-markdown-result">
      <p>미리보기</p>
      <div className="portfolio-markdown-content"><ReactMarkdown allowedElements={["h1", "h2", "h3", "h4", "h5", "h6", "p", "strong", "em", "ul", "ol", "li", "blockquote", "code", "pre", "hr", "br", "a"]} unwrapDisallowed components={{ a: ({ children }) => <span>{children}</span> }}>{markdown}</ReactMarkdown>{!markdown.trim() && <span className="portfolio-markdown-empty">입력한 내용이 여기에 표시돼요.</span>}</div>
    </div>
  </div>;
}
