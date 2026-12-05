"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { FiTrash2 } from "react-icons/fi";
import { useUI } from "@/components/providers/uiProvider";
import { requestMutation } from "@/app/lib/fetchers/mutation";
import { feedback } from "@/app/lib/feedback";
import { PORTFOLIO_QUERY_KEY } from "../_lib/pagination";

/** 확인 팝업에서 동의한 경우에만 해당 프로젝트 삭제를 요청하고 목록을 갱신한다. */
export default function PortfolioDeleteButton({ id, name }: { id: string; name: string }) {
  const { openModal, openToast } = useUI();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);

  async function remove() {
    if (pending.current) return;
    pending.current = true;
    try {
      const confirmed = await openModal("CONFIRM", { title: "포트폴리오 삭제", msg: `'${name}' 프로젝트를 삭제하시겠습니까? 삭제한 프로젝트는 복구할 수 없습니다.`, btnMsg: ["취소", "삭제"] });
      if (!confirmed) return;
      setBusy(true);
      const result = await requestMutation<{ message?: string }>(`/api/portfolio?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      queryClient.removeQueries({ queryKey: PORTFOLIO_QUERY_KEY, exact: true });
      openToast(false, result.message ?? feedback.portfolioDeleted);
      router.refresh();
    } catch (error) {
      openToast(true, error instanceof Error ? error.message : feedback.unexpected);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return <button type="button" className="archive-settings-secondary portfolio-manager-delete" aria-label={`${name} 삭제`} disabled={busy} onClick={() => void remove()}><FiTrash2 aria-hidden="true" /> {busy ? "삭제 중…" : "삭제"}</button>;
}
