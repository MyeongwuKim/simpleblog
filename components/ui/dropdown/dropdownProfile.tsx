"use client";

import { Dropdown, DropdownItem } from "flowbite-react";
import Image from "next/image";
import { IoIosArrowDown } from "react-icons/io";
import { FiUser } from "react-icons/fi";
import { DropdownType } from "./dropdownType";
import { getDeliveryDomain } from "@/app/hooks/useUtil";

interface ProfileProps extends DropdownType {
  profileImg?: string | null;
}
export default function DropdownProfile({ items, clickEvt, profileImg }: ProfileProps) {
  return (
    <Dropdown
      applyTheme={{
        floating: {
          item: {
            base: "replace",
          },
        },
      }}
      theme={{
        floating: {
          style: {
            auto: "archive-account-menu",
          },
          item: {
            base: "archive-account-menu-item",
          },
        },
      }}
      dismissOnClick={true}
      placement="bottom-end"
      renderTrigger={() => (
        <button type="button" aria-label="계정 메뉴" data-testid="dropdown-trigger" className="archive-account-trigger">
          <span className="archive-account-avatar">
            {profileImg ? (
              <Image
                src={getDeliveryDomain(profileImg, "avatar")}
                alt="profile"
                fill
                className="object-cover "
                sizes="36px"
              />
            ) : (
              <FiUser aria-hidden="true" />
            )}
          </span>
          <IoIosArrowDown className="w-4 h-4 text-text1"></IoIosArrowDown>
        </button>
      )}
    >
      {items.map(({ content, icon }, i) => (
        <DropdownItem
          icon={icon}
          key={i}
          onClick={() => {
            if (clickEvt) clickEvt(content);
          }}
        >
          {content}
        </DropdownItem>
      ))}
    </Dropdown>
  );
}
