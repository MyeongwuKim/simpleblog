"use client";

import { useEffect, useState } from "react";
import { FiAlertCircle, FiCheckCircle, FiInfo, FiX } from "react-icons/fi";
import { motion, useReducedMotion } from "framer-motion";

interface ToastProps {
  msg: string;
  isWarning: boolean | null;
  onDismiss: (id: string) => void;
  time: number;
  id: string;
}

/** 알림 종류별 아이콘과 문구를 공통 카드로 표시하고, 읽는 동안에는 자동 닫힘을 잠시 멈춘다. */
export default function Toast({ msg, isWarning, onDismiss, id, time }: ToastProps) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const reducedMotion = useReducedMotion();
  const kind = isWarning === null ? "info" : isWarning ? "error" : "success";
  const Icon = kind === "error" ? FiAlertCircle : kind === "success" ? FiCheckCircle : FiInfo;
  const title = kind === "error" ? "확인해 주세요" : kind === "success" ? "완료" : "안내";

  useEffect(() => {
    if (hovered || focused) return;
    const timer = window.setTimeout(() => onDismiss(id), time * 1000);
    return () => window.clearTimeout(timer);
  }, [id, time, onDismiss, hovered, focused]);

  return <motion.div className="blog-toast" data-kind={kind}
    role={kind === "error" ? "alert" : "status"}
    initial={reducedMotion ? false : { opacity: 0, y: -8 }}
    animate={{ opacity: 1, y: 0 }}
    exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
    transition={{ duration: reducedMotion ? 0 : .2 }}
    onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
    onFocus={() => setFocused(true)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
    <span className="blog-toast-icon"><Icon aria-hidden="true" /></span>
    <div className="blog-toast-copy"><strong>{title}</strong><p>{msg}</p></div>
    <button type="button" aria-label="알림 닫기" className="blog-toast-close" onClick={() => onDismiss(id)}><FiX aria-hidden="true" /></button>
  </motion.div>;
}
