const LABEL_COLORS = [
  "border-rose-500/40 bg-rose-500/10 text-rose-300",
  "border-amber-500/40 bg-amber-500/10 text-amber-300",
  "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  "border-sky-500/40 bg-sky-500/10 text-sky-300",
  "border-violet-500/40 bg-violet-500/10 text-violet-300",
  "border-pink-500/40 bg-pink-500/10 text-pink-300",
  "border-teal-500/40 bg-teal-500/10 text-teal-300",
  "border-orange-500/40 bg-orange-500/10 text-orange-300",
] as const;

export const labelColor = (label: string): string => {
  let hash = 0;
  for (let i = 0; i < label.length; i++) {
    hash = (hash * 31 + label.charCodeAt(i)) >>> 0;
  }
  return LABEL_COLORS[hash % LABEL_COLORS.length];
};

export const parseLabels = (text: string): string[] => [
  ...new Set(
    text
      .split(",")
      .map((v) => v.trim().toLowerCase())
      .filter(Boolean),
  ),
];
