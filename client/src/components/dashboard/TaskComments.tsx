import { useEffect, useRef, useState } from "react";
import { useCommentStore } from "../../store/commentStore";
import { timeAgo } from "../../utils/dates";
import type { ProjectMember } from "../../types";
import { findMentionQuery, splitMentions } from "../../utils/mentions";

interface TaskCommentsProps {
  taskId: string;
  members: ProjectMember[];
  currentUserEmail?: string;
  isOwner: boolean;
}

export default function TaskComments({
  taskId,
  currentUserEmail,
  isOwner,
  members,
}: TaskCommentsProps) {
  const {
    comments,
    loading,
    error: loadError,
    fetchComments,
    addComment,
    deleteComment,
    reset,
  } = useCommentStore();

  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [mention, setMention] = useState<{
    query: string;
    start: number;
  } | null>(null);
  const [highlighted, setHighlighted] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const suggestions = mention
    ? members.filter(
        (m) =>
          m.email !== currentUserEmail &&
          m.name.toLowerCase().includes(mention.query.toLowerCase()),
      )
    : [];

  const pickSuggestion = (member: ProjectMember) => {
    if (!mention) return;
    const caret = textareaRef.current?.selectionStart ?? text.length;
    const inserted = `@${member.name}`;
    const next = text.slice(0, mention.start) + inserted + text.slice(caret);
    setText(next);
    setMention(null);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      const pos = mention.start + inserted.length;
      el.setSelectionRange(pos, pos);
    });
  };

  useEffect(() => {
    fetchComments(taskId);
    return () => reset();
  }, [taskId, fetchComments, reset]);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [comments.length]);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const value = text.trim();
    if (!value || saving) return;

    try {
      setSaving(true);
      setError("");
      await addComment(taskId, value);
      setText("");
    } catch (err: any) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    try {
      setSaving(true);
      setError("");
      await deleteComment(taskId, commentId);
    } catch (err: any) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setConfirmId(null);
      setSaving(false);
    }
  };

  return (
    <div className="mt-6 border-t border-gray-800 pt-4">
      <h4 className="text-xs font-medium uppercase tracking-wider text-gray-400">
        Comments {comments.length > 0 && `(${comments.length})`}
      </h4>

      <div
        ref={listRef}
        className="mt-3 max-h-60 space-y-4 overflow-y-auto pr-1"
      >
        {loading ? (
          <p className="text-xs text-gray-500">Loading comments...</p>
        ) : loadError ? (
          <p className="text-xs text-red-400">{loadError}</p>
        ) : comments.length === 0 ? (
          <p className="text-xs text-gray-500">
            No comments yet. Start the conversation.
          </p>
        ) : (
          comments.map((c) => {
            const canDelete = isOwner || c.author.email === currentUserEmail;

            return (
              <div key={c._id} className="flex gap-3">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-blue-500/30 bg-blue-600/20 text-[11px] font-semibold uppercase text-blue-400">
                  {c.author.name.charAt(0)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-white">
                      {c.author.name}
                    </span>
                    <span
                      className="text-[11px] text-gray-500"
                      title={new Date(c.createdAt).toLocaleString()}
                    >
                      {timeAgo(c.createdAt)}
                    </span>

                    {canDelete &&
                      (confirmId === c._id ? (
                        <span className="ml-auto flex items-center gap-2 text-[11px]">
                          <button
                            type="button"
                            onClick={() => handleDelete(c._id)}
                            disabled={saving}
                            className="font-medium text-red-400 hover:text-red-300 disabled:opacity-50"
                          >
                            Yes, delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmId(null)}
                            className="text-gray-400 hover:text-white"
                          >
                            No
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmId(c._id)}
                          className="ml-auto text-[11px] text-gray-500 hover:text-red-400 transition-colors cursor-pointer"
                        >
                          Delete
                        </button>
                      ))}
                  </div>
                  <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-gray-300">
                    {splitMentions(
                      c.text,
                      members.map((m) => m.name),
                    ).map((part, i) =>
                      part.mention ? (
                        <span
                          key={i}
                          className="rounded bg-blue-600/20 px-1 font-medium text-blue-300"
                        >
                          {part.text}
                        </span>
                      ) : (
                        <span key={i}>{part.text}</span>
                      ),
                    )}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-2">
        <div className="relative">
          {mention && suggestions.length > 0 && (
            <ul className="absolute bottom-full left-0 z-50 mb-1 w-64 overflow-hidden rounded-lg border border-gray-700 bg-gray-900 shadow-2xl">
              {suggestions.map((m, i) => (
                <li key={m._id}>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      pickSuggestion(m);
                    }}
                    className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm cursor-pointer ${
                      i === highlighted
                        ? "bg-blue-600/20 text-white"
                        : "text-gray-300 hover:bg-gray-800"
                    }`}
                  >
                    <span className="flex h-6 w-6 items-center justify-center rounded-full border border-blue-500/30 bg-blue-600/20 text-[10px] font-semibold uppercase text-blue-400">
                      {m.name.charAt(0)}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate">{m.name}</span>
                      <span className="block truncate text-xs text-gray-500">
                        {m.email}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <textarea
            ref={textareaRef}
            rows={2}
            maxLength={1000}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setMention(
                findMentionQuery(
                  e.target.value,
                  e.target.selectionStart ?? e.target.value.length,
                ),
              );
              setHighlighted(0);
            }}
            onKeyDown={(e) => {
              if (mention && suggestions.length > 0) {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setHighlighted((h) => (h + 1) % suggestions.length);
                  return;
                }
                if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setHighlighted(
                    (h) => (h - 1 + suggestions.length) % suggestions.length,
                  );
                  return;
                }
                if (e.key === "Enter" || e.key === "Tab") {
                  e.preventDefault();
                  pickSuggestion(suggestions[highlighted]);
                  return;
                }
                if (e.key === "Escape") {
                  e.stopPropagation();
                  setMention(null);
                  return;
                }
              }
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) handleSubmit();
            }}
            placeholder="Write a comment... @ to mention (Ctrl+Enter to send)"
            className="w-full rounded-lg border border-gray-700 bg-gray-800 px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:border-blue-500 focus:outline-none"
          />
        </div>

        {error && (
          <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-400">
            {error}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving || !text.trim()}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? "Sending..." : "Comment"}
          </button>
        </div>
      </form>
    </div>
  );
}
