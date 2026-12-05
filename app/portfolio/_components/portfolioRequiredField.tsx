"use client";

import { useId, type ComponentProps } from "react";
import { FiAlertCircle } from "react-icons/fi";
import InputField from "@/components/ui/input/inputField";
import { TextAreaField } from "@/components/ui/input/textAreaField";

type FieldProps = ({ multiline?: false } & ComponentProps<typeof InputField> | { multiline: true } & ComponentProps<typeof TextAreaField>) & { error?: string };

function withoutMultiline<T extends { multiline?: boolean }>(props: T): Omit<T, "multiline"> {
  const field = { ...props };
  delete field.multiline;
  return field;
}

/** 기존 입력창을 유지하면서 오류 설명과 실제 입력 요소를 연결한다. */
export default function PortfolioRequiredField({ error, className, ...props }: FieldProps) {
  const id = useId();
  const accessibility = { "aria-invalid": !!error, "aria-describedby": error ? id : undefined };
  const input = props.multiline
    ? <TextAreaField {...withoutMultiline(props)} {...accessibility} />
    : <InputField {...withoutMultiline(props)} {...accessibility} />;
  return <div className={`portfolio-required-field ${className ?? ""}`}>
    {input}
    {error && <p id={id} className="portfolio-field-error"><FiAlertCircle aria-hidden="true" />{error}</p>}
  </div>;
}
