const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const parseMentionedMembers = (
  text: string,
  members: { id: string; name: string }[],
): string[] => {
  let remaining = text;
  const mentioned: string[] = [];

  const byLongestName = [...members].sort(
    (a, b) => b.name.length - a.name.length,
  );

  for (const member of byLongestName) {
    const pattern = new RegExp(`@${escapeRegExp(member.name)}(?![\\w])`, "gi");
    if (pattern.test(remaining)) {
      mentioned.push(member.id);
      remaining = remaining.replace(pattern, " ");
    }
  }

  return mentioned;
};
