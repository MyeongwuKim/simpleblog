"use client";

import { forwardRef, memo, useId, type FC, type HTMLInputTypeAttribute, type InputHTMLAttributes, type SVGProps } from "react";

interface InputFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "size"> {
  type: HTMLInputTypeAttribute;
  size: "sm" | "md" | "lg";
  icon?: FC<SVGProps<SVGSVGElement>>;
  label?: string;
  /** 실제 값은 비어 있어도 업로드 완료 등의 placeholder를 함께 표시해야 할 때 라벨을 위에 고정한다. */
  labelPinned?: boolean;
}

/** 공용 한 줄 입력창. label을 지정하면 입력값과 포커스에 따라 라벨이 이동하며 HTML 속성과 ref는 실제 input에 전달한다. */
const InputField = forwardRef<HTMLInputElement, InputFieldProps>(
  ({ size, type, icon: Icon, className = "", label, labelPinned = false, id, placeholder, ...rest }, ref) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    return <div className={`archive-input-control ${label ? "archive-floating-control" : ""} ${className}`} data-size={size} data-label-pinned={labelPinned || undefined}>
      {Icon && <Icon aria-hidden="true" className="archive-input-icon" />}
      <input {...rest} id={inputId} placeholder={label ? placeholder || " " : placeholder} type={type} ref={ref} className="archive-input-field" />
      {label && <label className="archive-floating-label" htmlFor={inputId}>{label}</label>}
    </div>;
  }
);
InputField.displayName = "InputField";
export default memo(InputField);
