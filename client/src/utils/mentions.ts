export interface MentionQuery {
  query: string;
  start: number;
}

export const findMentionQuery = (
  text: string,
  caret: number,
): MentionQuery | null => {
  const beforeCaret = text.slice(0, caret);
  const match = beforeCaret.match(/(?:^|\s)@([\p{L} ]*)$/u);
  if (!match) return null;
  const query = match[1];

  if (query.length > 30) return null;
  return { query, start: caret - query.length - 1 };
};

export interface TextPart {
  text: string;
  mention: boolean;
}

export const splitMentions = (
  text: string,
  membersNames: string[],
): TextPart[] => {
  if (membersNames.length === 0) return [{ text, mention: false }];

  const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const names = [...membersNames].sort((a, b) => b.length - a.length);
  const pattern = new RegExp(
    `@(?:${names.map(escapeRegExp).join("|")})(?![\\w])`,
    "gi",
  );

  const parts: TextPart[] = [];
  let lastIndex = 0;
  for (const match of text.matchAll(pattern)) {
    if (match.index > lastIndex) {
      parts.push({ text: text.slice(lastIndex, match.index), mention: false });
    }
    parts.push({ text: match[0], mention: true });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) {
    parts.push({ text: text.slice(lastIndex), mention: false });
  }
  return parts.length > 0 ? parts : [{ text, mention: false }];
};
