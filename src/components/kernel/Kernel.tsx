import type { Expr } from "@/content/types";

const HEAD = "#5B8DEF", HD = "#3F6FD1", BODY = "#7BA7FF", SCR = "#0F172A";
const EYE = "#5EEAD4", YEL = "#FACC15", ORG = "#FB923C", PINK = "#F9A8D4";

const arm = (x1: number, y1: number, x2: number, y2: number) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${HD}" stroke-width="20" stroke-linecap="round"/><circle cx="${x2}" cy="${y2}" r="12" fill="${HEAD}"/>`;
const star = (cx: number, cy: number, s: number, c = YEL) =>
  `<path d="M${cx} ${cy - s}Q${cx} ${cy} ${cx + s} ${cy}Q${cx} ${cy} ${cx} ${cy + s}Q${cx} ${cy} ${cx - s} ${cy}Q${cx} ${cy} ${cx} ${cy - s}Z" fill="${c}"/>`;
const eyes = (dx = 0) =>
  [98, 142]
    .map(
      (x) =>
        `<circle cx="${x + dx}" cy="92" r="9" fill="${EYE}"/><circle cx="${x + dx + 3}" cy="89" r="3" fill="#fff"/>`,
    )
    .join("");
const happy = () =>
  [98, 142]
    .map(
      (x) =>
        `<path d="M${x - 10} 97Q${x} 82 ${x + 10} 97" fill="none" stroke="${EYE}" stroke-width="5" stroke-linecap="round"/>`,
    )
    .join("");
const smile = (open?: boolean) =>
  open
    ? `<path d="M104 108Q120 132 136 108Z" fill="${EYE}"/><path d="M112 118Q120 125 128 118" fill="${PINK}"/>`
    : `<path d="M107 112Q120 124 133 112" fill="none" stroke="${EYE}" stroke-width="4.5" stroke-linecap="round"/>`;
const blush = () =>
  `<circle cx="82" cy="110" r="7" fill="${PINK}" opacity=".6"/><circle cx="158" cy="110" r="7" fill="${PINK}" opacity=".6"/>`;

const robot = (face: string, arms: string, extra = "", glow = false) =>
  `<ellipse cx="120" cy="268" rx="52" ry="7" fill="#000" opacity=".12"/>${arms}
<rect x="92" y="236" width="26" height="28" rx="10" fill="${HD}"/><rect x="122" y="236" width="26" height="28" rx="10" fill="${HD}"/>
<rect x="75" y="158" width="90" height="82" rx="26" fill="${BODY}"/><rect x="100" y="178" width="40" height="40" rx="9" fill="${ORG}"/><rect x="110" y="188" width="20" height="20" rx="4" fill="#FFEDD5"/>
<g stroke="${ORG}" stroke-width="3" stroke-linecap="round"><path d="M104 172v6M120 172v6M136 172v6M104 218v6M120 218v6M136 218v6"/></g>
<line x1="120" y1="40" x2="120" y2="22" stroke="${HD}" stroke-width="5" stroke-linecap="round"/>${glow ? `<circle cx="120" cy="14" r="16" fill="${YEL}" opacity=".35"/>` : ""}<circle cx="120" cy="14" r="9" fill="${YEL}"/>
<rect x="34" y="82" width="20" height="32" rx="9" fill="${HD}"/><rect x="186" y="82" width="20" height="32" rx="9" fill="${HD}"/>
<rect x="50" y="40" width="140" height="112" rx="38" fill="${HEAD}"/><rect x="66" y="58" width="108" height="76" rx="26" fill="${SCR}"/>${face}${extra}`;

const L: [number, number] = [72, 176];
const R: [number, number] = [168, 176];
const down = () => arm(...L, 56, 222) + arm(...R, 184, 222);

const FACES: Record<Expr, () => string> = {
  netral: () => robot(eyes() + smile(), down()),
  senang: () => robot(happy() + smile(true) + blush(), down()),
  berpikir: () =>
    robot(
      `<circle cx="98" cy="92" r="7" fill="${EYE}"/><circle cx="142" cy="90" r="10" fill="${EYE}"/><circle cx="145" cy="87" r="3" fill="#fff"/><path d="M110 117L130 113" stroke="${EYE}" stroke-width="4.5" stroke-linecap="round"/>`,
      arm(...L, 56, 222) + arm(...R, 150, 152),
      `<circle cx="198" cy="52" r="4" fill="#CBD5E1"/><circle cx="210" cy="38" r="6" fill="#CBD5E1"/><circle cx="222" cy="20" r="14" fill="#E2E8F0"/><text x="222" y="26" font-size="18" font-weight="700" text-anchor="middle" fill="#334155" font-family="sans-serif">?</text>`,
    ),
  semangat: () =>
    robot(
      happy() + smile(true) + blush(),
      arm(...L, 48, 126) + arm(...R, 192, 126),
      star(26, 70, 10) + star(214, 70, 10) + star(36, 28, 7, "#FDE68A") + star(204, 30, 7, "#FDE68A"),
      true,
    ),
  menyemangati: () =>
    robot(
      eyes() +
        `<path d="M86 83L108 76M154 83L132 76" stroke="${EYE}" stroke-width="4" stroke-linecap="round"/>` +
        smile(),
      arm(...L, 56, 222) + arm(...R, 194, 140),
    ),
  menunjuk: () =>
    robot(
      eyes(8) +
        `<path d="M110 113Q122 122 134 113" fill="none" stroke="${EYE}" stroke-width="4.5" stroke-linecap="round"/>`,
      arm(...L, 56, 222) + arm(...R, 220, 172),
      `<path d="M206 192l16-4-6 14z" fill="${YEL}"/>`,
    ),
};

const LABEL: Record<Expr, string> = {
  netral: "netral",
  senang: "senang",
  berpikir: "berpikir",
  semangat: "semangat",
  menyemangati: "menyemangati",
  menunjuk: "menunjuk",
};

/** Maskot Kernel, robot kecil pemandu. SVG statis, aman dirender di server. */
export function Kernel({
  expr = "netral",
  size = 72,
  className = "",
  decorative = false,
}: {
  expr?: Expr;
  size?: number;
  className?: string;
  decorative?: boolean;
}) {
  const e = FACES[expr] ? expr : "netral";
  return (
    <svg
      viewBox="0 0 240 280"
      width={size}
      height={(size * 280) / 240}
      className={className}
      role={decorative ? "presentation" : "img"}
      aria-label={decorative ? undefined : `Kernel, maskot (${LABEL[e]})`}
      aria-hidden={decorative || undefined}
      dangerouslySetInnerHTML={{ __html: FACES[e]() }}
    />
  );
}
