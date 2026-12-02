import { getServerSession } from "next-auth";
import { authOptions } from "@/app/lib/authOptions";
import { redirect } from "next/navigation";

/** 작성자 전용 포트폴리오 관리 화면에 세션이 없으면 진입하지 못하게 한다. */
export default async function PortfolioManageLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/auth/signin");
  return children;
}
