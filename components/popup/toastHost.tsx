"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence } from "framer-motion";
import Toast from "./toast";
import { useAppDispatch, useAppSelector } from "@/redux/store/hooks";
import { removeToast } from "@/redux/reducer/toastReducer";
import "./toast.css";

export default function ToastHost() {
  const dispatch = useAppDispatch();
  const toastItems = useAppSelector((state) => state.toastReducer.toastItem);
  const dismiss = useCallback((id: string) => dispatch(removeToast(id)), [dispatch]);

  const [modal, setModal] = useState<HTMLDialogElement | null>(null);

  // 네이티브 모달은 일반 z-index보다 위에 표시되므로, 알림이 있을 때만 활성 모달 안으로 배치한다.
  useEffect(() => {
    if (!toastItems.length) { setModal(null); return; }
    const sync = () => {
      const dialogs = document.querySelectorAll<HTMLDialogElement>("dialog[open]");
      setModal(dialogs[dialogs.length - 1] ?? null);
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["open"] });
    return () => observer.disconnect();
  }, [toastItems.length]);

  const host = <div className="blog-toast-host">
    <AnimatePresence initial={false}>
      {toastItems.map((toast) => <Toast key={toast.id} time={toast.time} isWarning={toast.isWarning} msg={toast.msg} id={toast.id} onDismiss={dismiss} />)}
    </AnimatePresence>
  </div>;
  return modal?.isConnected ? createPortal(host, modal) : host;
}
