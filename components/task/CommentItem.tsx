"use client";

import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { CommentPayload, isCommentEditExpired, TaskComment } from "@/lib/taskcomment";
import { formatDateTimeStringLocal } from "@/utils/formatter";
import MentionTextarea, { MentionDraft, MentionMember } from "./MentionTextArea";
import MentionPopover from "./MentionPopover";
import { useCommentEditRestriction } from "@/hooks/useCommentEditRestriction";
import { ToastType, useToast } from "@/context/ToastContext";

interface CommentItemProps {
  comment: TaskComment;
  currentUserId?: string;
  canManageTask: boolean;
  members: MentionMember[];
  onUpdate: (
    commentId: string,
    payload: CommentPayload
  ) => void;
  onDelete: (commentId: string) => void;
  isUpdating: boolean;
  isDeleting: boolean;
  isReadOnly: boolean;
}

function renderCommentContent(comment: TaskComment) {
  const mentions = [...comment.mentions].sort(
    (a, b) => a.startIndex - b.startIndex
  );

  const elements: React.ReactNode[] = [];
  let currentIndex = 0;

  mentions.forEach((mention) => {
    if (
      mention.startIndex < currentIndex ||
      mention.startIndex < 0 ||
      mention.endIndex > comment.content.length ||
      mention.endIndex <= mention.startIndex
    ) {
      return;
    }

    const mentionText = comment.content.slice(
      mention.startIndex,
      mention.endIndex
    );

    if (mentionText !== `@${mention.username}`) {
      return;
    }

    if (mention.startIndex > currentIndex) {
      elements.push(
        <span key={`text-${currentIndex}`}>
          {comment.content.slice(
            currentIndex,
            mention.startIndex
          )}
        </span>
      );
    }

    elements.push(
      <MentionPopover
        key={mention.id}
        mention={mention}
      />
    );

    currentIndex = mention.endIndex;
  });

  if (currentIndex < comment.content.length) {
    elements.push(
      <span key={`text-${currentIndex}`}>
        {comment.content.slice(currentIndex)}
      </span>
    );
  }

  return elements;
}

export default function CommentItem({
  comment,
  currentUserId,
  canManageTask,
  members,
  onUpdate,
  onDelete,
  isUpdating,
  isDeleting,
  isReadOnly,
}: CommentItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [content, setContent] = useState(comment.content);
  const [mentions, setMentions] = useState<MentionDraft[]>(
    () =>
      comment.mentions.map((mention) => ({
        userId: mention.userId,
        username: mention.username,
        startIndex: mention.startIndex,
        endIndex: mention.endIndex,
      }))
  );

  const {showToast} = useToast();

  const isOwner = comment.user.id === currentUserId;

  const isEditExpired = useCommentEditRestriction(
    comment.createdAt
  );

  const handleStartEdit = () => {
    setContent(comment.content);

    setMentions(
      comment.mentions.map((mention) => ({
        userId: mention.userId,
        username: mention.username,
        startIndex: mention.startIndex,
        endIndex: mention.endIndex,
      }))
    );

    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setContent(comment.content);

    setMentions(
      comment.mentions.map((mention) => ({
        userId: mention.userId,
        username: mention.username,
        startIndex: mention.startIndex,
        endIndex: mention.endIndex,
      }))
    );

    setIsEditing(false);
  };

  const handleSaveEdit = () => {
    if (isEditing && isCommentEditExpired(comment.createdAt)) {
      showToast("The comment editing period has expired.", ToastType.error);
      return;
    }

    const leadingWhitespace =
      content.length - content.trimStart().length;

    const trimmedContent = content.trim();

    if (!trimmedContent || isUpdating) return;

    const payload: CommentPayload = {
      content: trimmedContent,
      mentions: mentions
        .map((mention) => ({
          userId: mention.userId,
          startIndex: mention.startIndex - leadingWhitespace,
          endIndex: mention.endIndex - leadingWhitespace,
        }))
        .filter(
          (mention) =>
            mention.startIndex >= 0 &&
            mention.endIndex <= trimmedContent.length
        ),
    };

    if (trimmedContent !== comment.content ||
      JSON.stringify(payload.mentions) !==
      JSON.stringify(
        comment.mentions.map((mention) => ({
          userId: mention.userId,
          startIndex: mention.startIndex,
          endIndex: mention.endIndex,
        }))
      )) {
      onUpdate(comment.id, payload);
    }

    setIsEditing(false);
  };

  return (
    <div className="border-b pb-5 last:border-b-0">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p>
            <span className="text-sm font-medium text-gray-900">
              {comment.user.name}
            </span>
          </p>

          <p className="text-xs font-light text-gray-900">
            @{comment.user.username}
          </p>

          <p className="mt-0.5 text-xs text-gray-400">
            {formatDateTimeStringLocal(comment.createdAt)}
            {comment.updatedAt !== comment.createdAt && " · edited"}
          </p>
        </div>

        {(isOwner || canManageTask) && !isEditing && !isReadOnly && (
          <div className="flex shrink-0 items-center gap-1">
            {/** only owner comment can edit */}
            {isOwner && !isEditExpired && (
              <button
                type="button"
                onClick={handleStartEdit}
                disabled={isUpdating || isDeleting}
                className="
                  rounded-md
                  p-1.5
                  text-gray-400
                  hover:bg-gray-100
                  hover:text-gray-700
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                "
                title="Edit comment"
              >
                <Pencil className="size-4" />
              </button>
            )}
            {/** only owner who can manage task and comment owner can delete */}
            {(canManageTask || isOwner) && (
              <button
                type="button"
                onClick={() => onDelete(comment.id)}
                disabled={isUpdating || isDeleting}
                className="
                  rounded-md
                  p-1.5
                  text-gray-400
                  hover:bg-red-50
                  hover:text-red-600
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                "
                title="Delete comment"
              >
                <Trash2 className="size-4" />
              </button>
            )}
          </div>
        )}
      </div>

      {isEditing && !isReadOnly ? (
        <div className="mt-3">

          <MentionTextarea
            value={content}
            mentions={mentions}
            members={members}
            onChange={(nextValue, nextMentions) => {
              setContent(nextValue);
              setMentions(nextMentions);
            }}
            placeholder="Edit your comment..."
            rows={3}
            disabled={isUpdating}
            className="
              w-full
              resize-none
              rounded-md
              border
              px-3
              py-2
              text-sm
              focus:outline-none
              focus:ring-2
              focus:ring-blue-400
              disabled:bg-gray-100
            "
          />

          <div className="mt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={handleCancelEdit}
              disabled={isUpdating}
              className="
                rounded-md
                px-3
                py-1.5
                text-sm
                text-gray-600
                hover:bg-gray-100
              "
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleSaveEdit}
              disabled={!content.trim() || isUpdating}
              className="
                rounded-md
                bg-black
                px-3
                py-1.5
                text-sm
                text-white
                hover:bg-gray-800
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
            >
              {isUpdating ? "Saving..." : "Save"}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3 whitespace-pre-wrap wrap-break-word text-sm leading-6 text-gray-700">
          {renderCommentContent(comment)}
        </div>
      )}
    </div>
  );
}