import { Textarea } from "flowbite-react";

import { forwardRef, TextareaHTMLAttributes } from "react";

type TextAreaFieldProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "size">;

/** 값·입력 이벤트·스타일을 공용 입력창에 전달한다. ref는 제목 높이 조절 등에 사용할 실제 textarea를 가리킨다. */
export const TextAreaField = forwardRef<HTMLTextAreaElement, TextAreaFieldProps>(({
  className = "",
  ...rest
}, ref) => {
  return (
    <Textarea
      {...rest}
      ref={ref}
      applyTheme={{
        colors: {
          gray: "replace",
        },
      }}
      theme={{
        base: "focus:ring-0 resize-none outline-none",
        colors: {
          gray: "text-text1 placeholder-gray-500  bg-background1 border-border1 focus:border-cyan-500",
        },
      }}
      className={`rounded-md text-text2 focus:outline-0 w-full h-full ${className}`}
    />
  );
});

TextAreaField.displayName = "TextAreaField";
