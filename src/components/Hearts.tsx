"use client";

import { useEffect, useState } from "react";
import { MAX_HEARTS, formatCountdown } from "@/lib/game";

export function HeartIcon({ full = true, size = 20 }: { full?: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 2.8 4.5 6.4 4.5c2 0 3.6 1.1 4.4 2.6.3.5.4.6 1.2.6s.9-.1 1.2-.6c.8-1.5 2.4-2.6 4.4-2.6 3.6 0 5.5 3.8 4 7.2C19.5 16.4 12 21 12 21z"
        fill={full ? "#EF4444" : "none"}
        stroke={full ? "#EF4444" : "var(--muted)"}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function useCountdown(ms: number) {
  const [left, setLeft] = useState(ms);
  useEffect(() => {
    const end = Date.now() + ms;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLeft(ms);
    if (ms <= 0) return;
    const id = setInterval(() => setLeft(Math.max(0, end - Date.now())), 1000);
    return () => clearInterval(id);
  }, [ms]);
  return left;
}

export function HeartsBar({ hearts, nextInMs }: { hearts: number; nextInMs?: number }) {
  const left = useCountdown(nextInMs ?? 0);
  return (
    <span className="hearts" aria-label={`${hearts} dari ${MAX_HEARTS} nyawa`} title={hearts < MAX_HEARTS && nextInMs ? `Nyawa berikutnya ${formatCountdown(left)}` : undefined}>
      <HeartIcon />
      <b className="mono">{hearts}</b>
      {hearts < MAX_HEARTS && nextInMs ? <span className="muted sm mono">{formatCountdown(left)}</span> : null}
    </span>
  );
}
