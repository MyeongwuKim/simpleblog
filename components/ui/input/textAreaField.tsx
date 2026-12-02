"use client";

import { forwardRef, useId, type TextareaHTMLAttributes } from "react";

type TextAreaFieldProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "size"> & { label?: string };

/** 여러 줄 입력의 HTML 속성과 ref를 전달한다. label이 있으면 플로팅 필드를 사용하고 글 작성 제목은 문서형 스타일을 유지한다. */
export const TextAreaField = forwardRef<HTMLTextAreaElement, TextAreaFieldProps>(
  ({ className = "", label, id, placeholder, ...rest }, ref) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const textarea = <textarea {...rest} id={inputId} placeholder={label ? placeholder || " " : placeholder} ref={ref} className={`archive-textarea ${label ? "" : className}`} />;
    if (!label) return textarea;
    return <div className={`archive-floating-control archive-floating-textarea ${className}`}>
      {textarea}
      <label className="archive-floating-label" htmlFor={inputId}>{label}</label>
    </div>;
  }
);
TextAreaField.displayName = "TextAreaField";
