"use client";

import { useCallback, useDeferredValue, useRef, useState, useId } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { FiX } from "react-icons/fi";
import TagSuggestionPopup from "@/components/popup/tagSuggestion";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

interface TagInputProps {
  callback?: (tags: string[]) => void;
  tags: string[];
  className?: string;
  label?: string;
  showLabel?: boolean;
  placeholder?: string;
  splitOnSpace?: boolean;
  maxTags?: number;
  maxTagLength?: number;
  suggestionsEnabled?: boolean;
}

/** 게시글 태그와 기술 스택을 칩으로 표시한다. 기술 스택은 공백도 구분자로 사용하며 태그 검색은 게시글에서만 요청한다. */
export default function TagInput({ callback, tags, className, label = "태그", showLabel = false, placeholder = "태그를 입력하세요.", splitOnSpace = false, maxTags, maxTagLength, suggestionsEnabled = true }: TagInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const [input, setInput] = useState("");
  const [isComposing, setIsComposing] = useState(false);
  const reduceMotion = useReducedMotion();
  const deferredInput = useDeferredValue(input);
  const limitReached = maxTags !== undefined && tags.length >= maxTags;

  const commitTags = useCallback((values: string[]) => {
    const next = [...tags];
    for (const raw of values) {
      const value = raw.trim();
      if (!value || next.includes(value) || (maxTagLength && value.length > maxTagLength)) continue;
      if (maxTags !== undefined && next.length >= maxTags) break;
      next.push(value);
    }
    if (next.length !== tags.length) callback?.(next);
    setInput("");
  }, [tags, callback, maxTags, maxTagLength]);

  const removeTag = (index: number) => callback?.(tags.filter((_, i) => i !== index));
  const { data: tagData, isLoading } = useQuery<QueryResponse<{ body: string }[]>>({
    queryKey: ["tag", deferredInput],
    queryFn: async () => {
      const res = await fetch(`/api/tag/search?q=${encodeURIComponent(deferredInput.trim())}`);
      return res.json();
    },
    enabled: suggestionsEnabled && !isComposing && deferredInput.trim().length >= 2,
    placeholderData: keepPreviousData,
  });
  const suggestions = suggestionsEnabled ? (tagData?.data?.map((t) => t.body) ?? []).filter((tag) => !tags.includes(tag)) : [];
  return (
    <div className={`archive-tag-input ${className ?? ""}`} onClick={(event) => { if (event.target === event.currentTarget) inputRef.current?.focus(); }}>
      {showLabel && <label htmlFor={id} className="archive-field-caption archive-tag-caption">{label}</label>}
      <AnimatePresence initial={false}>
        {tags.map((tag, index) => (
          <motion.span key={tag} layout={!reduceMotion} className="archive-input-chip" initial={reduceMotion ? false : { opacity: 0, scale: .90 }} animate={{ opacity: 1, scale: 1 }} exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: .90 }} transition={{ duration: .16 }}>
            <span>{tag}</span><button type="button" aria-label={`${tag} 제거`} onClick={() => removeTag(index)}><FiX aria-hidden="true" /></button>
          </motion.span>
        ))}
      </AnimatePresence>
      <div className="archive-tag-entry">
        <input
          ref={inputRef} id={id} aria-label={label} value={input} disabled={limitReached} maxLength={maxTagLength}
          onChange={(event) => {
            const value = event.target.value;
            // 모바일 키보드는 Space keydown 없이 입력값만 바꾸는 경우도 처리한다.
            if (splitOnSpace && !isComposing && /[\s,]/.test(value)) {
              const parts = value.split(/[\s,]+/);
              const tail = parts.pop() ?? "";
              commitTags(parts); setInput(tail);
            } else setInput(value);
          }}
          onCompositionStart={() => setIsComposing(true)}
          onCompositionEnd={(event) => { setIsComposing(false); setInput(event.currentTarget.value); }}
          onBlur={() => { if (splitOnSpace && input.trim() && !isComposing) commitTags([input]); }}
          onPaste={(event) => {
            if (!splitOnSpace) return;
            const value = event.clipboardData.getData("text");
            if (!/[\s,]/.test(value)) return;
            event.preventDefault(); commitTags((input + value).split(/[\s,]+/));
          }}
          onKeyDown={(event) => {
            if (isComposing || event.nativeEvent.isComposing || event.keyCode === 229) return;
            if (event.key === "Backspace" && !input && tags.length) { removeTag(tags.length - 1); event.preventDefault(); }
            else if (event.key === "Enter" || event.key === "," || (splitOnSpace && event.key === " ")) {
              event.preventDefault(); commitTags([input]);
            }
          }}
          placeholder={limitReached ? "최대 개수 입력됨" : placeholder}
        />
        {suggestionsEnabled && <div className="absolute left-0 top-full mt-2 w-auto z-10">
          <TagSuggestionPopup visible={!isLoading && !isComposing && input.trim().length >= 2 && suggestions.length > 0} suggestions={suggestions} onSelectItem={(value) => { commitTags([value]); inputRef.current?.focus(); }} />
        </div>}
      </div>
    </div>
  );
}
