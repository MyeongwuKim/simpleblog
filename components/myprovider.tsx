"use client";
import { ThemeProvider } from "next-themes";
import { Suspense, useState } from "react";
import { store } from "@/redux/store";
import { Provider as ReduxProvider } from "react-redux";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools"; // 1. devtools import
import getQueryClient from "@/app/hooks/useQueryClient";
import { ReactQueryStreamedHydration } from "@tanstack/react-query-next-experimental";
import { UIProvider } from "./providers/uiProvider";
import { PopupContainer } from "./providers/popupContainer";
import ToastHost from "./popup/toastHost";

export function MyProvider({ children }: { children: React.ReactNode }) {
  const queryClient = getQueryClient();
  // 라우트 전환이나 서버 새로고침이 있어도 알림·모달 상태는 같은 저장소에서 관리한다.
  const [reduxStore] = useState(store);

  return (
    <ReduxProvider store={reduxStore}>
      <ThemeProvider attribute="class">
        <QueryClientProvider client={queryClient}>
          <UIProvider>
            <ReactQueryStreamedHydration>
              {children}
            </ReactQueryStreamedHydration>
            <Suspense fallback={null}>
              <PopupContainer />
            </Suspense>
            <ToastHost />
            {process.env.NODE_ENV == "development" ? (
              <ReactQueryDevtools
                initialIsOpen={false}
                buttonPosition="bottom-right"
              />
            ) : (
              ""
            )}
          </UIProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </ReduxProvider>
  );
}

export default MyProvider;
