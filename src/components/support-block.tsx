"use client";
/** The About page's "Support" block (src/lib/support.ts): drawn only after mount, so it is never seen in the Play app,
 * not even for a moment, and nothing shows at all until SUPPORT_URL is set. */
import { useEffect, useState } from "react";
import { SITE_NAME } from "@/lib/site";
import { SUPPORT_URL, inPlayApp } from "@/lib/support";

export function SupportBlock() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once after mount (sessionStorage, referrer)
    setShow(!!SUPPORT_URL && !inPlayApp());
  }, []);
  if (!show) return null;
  return (
    <div className="space-y-2 pt-2">
      <h3 className="font-medium text-ink">Support {SITE_NAME}</h3>
      <p>
        {SITE_NAME} is free, with no ads, and always will be. If it helps you, you can help keep it running. Any amount,
        once or monthly; you pay on Stripe&rsquo;s secure page, no account needed. (Gifts go to E-Knapp LLC, which runs the
        site; they aren&rsquo;t tax-deductible.)
      </p>
      <a
        href={SUPPORT_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-11 items-center rounded-xl border border-line px-5 font-medium text-ink hover:bg-raised"
      >
        Support {SITE_NAME}
      </a>
    </div>
  );
}
