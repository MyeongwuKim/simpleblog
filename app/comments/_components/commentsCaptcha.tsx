"use client";

import ReCAPTCHA from "react-google-recaptcha";

export default function CommentsCaptcha({
  captchaKey,
  onTokenChange,
}: {
  captchaKey: number;
  onTokenChange: (token: string | null) => void;
}) {
  return (
    <ReCAPTCHA
      key={captchaKey}
      className="guestbook-captcha"
      sitekey={process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY!}
      onChange={onTokenChange}
    />
  );
}
