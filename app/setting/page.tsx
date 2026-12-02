import getQueryClient from "@/app/hooks/useQueryClient";
import { fetchProfile } from "@/app/lib/fetchers/profile";
import AdminWorkspace from "@/components/layout/adminWorkspace";
import SettingForm from "@/app/setting/_components/settingFrom";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";

export const dynamic = "force-dynamic";

export default async function Setting() {
  const queryClient = getQueryClient();

  // prefetch
  await queryClient.prefetchQuery({
    queryKey: ["profile"],
    queryFn: fetchProfile,
  });

  return (
    <HydrationBoundary
      state={dehydrate(queryClient, {
        shouldDehydrateQuery: (query) => query.queryKey[0] !== "profile",
      })}
    >
      <AdminWorkspace active="settings"><SettingForm /></AdminWorkspace>
    </HydrationBoundary>
  );
}
