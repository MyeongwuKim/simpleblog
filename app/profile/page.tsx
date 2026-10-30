import { redirect } from "next/navigation";

/** 기존 프로필 주소로 들어오면 상단 소개 버튼이 있는 홈으로 이동한다. 소개 원문은 기존 데이터에 유지한다. */
export default function Profile() {
  redirect("/");
}
