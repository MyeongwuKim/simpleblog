import type { Profile } from "@prisma/client";
import Image from "next/image";
import { FaGithub, FaInstagram } from "react-icons/fa6";
import { RiNotionFill } from "react-icons/ri";
import { FiArrowUpRight, FiChevronDown, FiUser } from "react-icons/fi";
import { getDeliveryDomain } from "@/app/hooks/useUtil";

interface ProfileSummaryProps {
  profile: Profile | null;
  /** 지정하면 짧은 소개 옆에 자세한 소개를 여는 버튼을 표시한다. */
  onAbout?: () => void;
  isExpanded?: boolean;
  aboutId?: string;
}

/** 저장된 사진·이름·한 줄 소개·소셜 링크를 표시한다. 긴 소개 본문은 표시하지 않는다. */
export default function ProfileSummary({ profile, onAbout, isExpanded, aboutId }: ProfileSummaryProps) {
  const links = [
    { label: "GitHub", url: profile?.github, Icon: FaGithub },
    { label: "Notion", url: profile?.notion, Icon: RiNotionFill },
    { label: "Instagram", url: profile?.instagram, Icon: FaInstagram },
  ];
  return (
    <section className="blog-identity-summary" aria-label="블로그 작성자">
      <div className="profile-avatar">
        {profile?.profileImg ? <Image fill src={getDeliveryDomain(profile.profileImg, "thumbnail")}
          alt="프로필 사진" sizes="(max-width: 600px) 64px, 88px" className="object-cover" />
          : <FiUser aria-hidden="true" className="h-6 w-6" />}
      </div>
      <div className="blog-identity-copy">
        <h2>{profile?.title || "개발 기록"}</h2>
        {profile?.introduce && <p>{profile.introduce}</p>}
        <div className="identity-links">
          {links.filter((link) => link.url).map(({ label, url, Icon }) => (
            <a key={label} href={url!.startsWith("http") ? url! : `https://${url}`}
              target="_blank" rel="noopener noreferrer">
              <Icon aria-hidden="true" /><span>{label}</span><FiArrowUpRight aria-hidden="true" />
            </a>
          ))}
          {onAbout && <button type="button" onClick={onAbout} aria-expanded={isExpanded} aria-controls={aboutId}>{isExpanded ? "소개 접기" : "소개 더 보기"} <FiChevronDown className={isExpanded ? "rotate-180" : ""} aria-hidden="true" /></button>}
        </div>
      </div>
    </section>
  );
}
