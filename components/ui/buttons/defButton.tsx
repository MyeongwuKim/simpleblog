"use client";
import { Button, ButtonColors } from "flowbite-react";
import { DynamicStringEnumKeysOf } from "flowbite-react/types";
import React, { memo } from "react";
import { CommonBtnProps } from "./buttonType";
import { FiLoader } from "react-icons/fi";
import "./defButton.css";

interface DefBtnProps extends CommonBtnProps {
  outline?: boolean;
  btnColor?: DynamicStringEnumKeysOf<ButtonColors>;
  className?: string;
  /** 처리 중에는 원래 내용의 자리를 유지한 채 로딩 아이콘을 표시하고 클릭을 막는다. */
  isLoading?: boolean;
  loadingLabel?: string;
}

/** 공용 버튼의 색상·아이콘을 적용하고, isLoading이면 크기를 유지하며 중복 조작을 막는다. */
function DefButton({
  innerItem,
  iconEle,
  outline,
  onClickEvt,
  className = "",
  btnColor,
  isLoading = false,
  loadingLabel = "처리 중",
  disabled,
  ...rest
}: DefBtnProps) {
  return (
    <Button
      {...rest}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      aria-label={isLoading ? loadingLabel : rest["aria-label"]}
      applyTheme={{ color: { cyan: "replace" } }}
      theme={{
        color: {
          cyan: `bg-text1 text-bg-page2 hover:opacity-85 focus:ring-text5`,
        },
      }}
      onClick={onClickEvt}
      className={`w-full h-full cursor-pointer text-[1.125rem] focus:ring-0 font-semibold ${className}`}
      color={btnColor}
      outline={outline}
    >
      <div className={isLoading ? "invisible flex gap-2 items-center" : "flex gap-2 items-center"} aria-hidden={isLoading || undefined}>
        {iconEle && iconEle}
        {innerItem && <span>{innerItem}</span>}
      </div>
      {isLoading && <span className="def-button-loading" aria-hidden="true"><FiLoader /></span>}
    </Button>
  );
}

export default memo(DefButton);
