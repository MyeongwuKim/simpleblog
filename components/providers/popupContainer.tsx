"use client";

import ModalHost from "../popup/modalHost";
import useModalRouteCleanup from "./useModalRouteCleanup";

export function PopupContainer() {
  useModalRouteCleanup();

  return <ModalHost />;
}
