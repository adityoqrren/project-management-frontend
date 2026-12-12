"use client";

import { useState } from "react";
import { InfiniteData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import {
  CommentPayload,
  createTaskComment,
  deleteTaskComment,
  getTaskComments,
  GetTaskCommentsApiResponse,
  updateTaskComment,
} from "@/lib/taskcomment";
import CommentItem from "./CommentItem";
import ConfirmDialog from "../ui/ConfirmDialog";
import { getProjectMembers } from "@/lib/project";
import MentionTextarea, { MentionDraft } from "./MentionTextArea";
import { ToastType, useToast } from "@/context/ToastContext";

interface CommentsSectionProps {
  taskId: string;
  projectId: string;
  canManageTask: boolean;
  isReadOnly: boolean;
}

const COMMENT_LIMIT = 3;

export default function CommentsSection({
  taskId,
  projectId,
  canManageTask,
  isReadOnly,
}: CommentsSectionProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [content, setContent] = useState("");
  const [mentions, setMentions] = useState<MentionDraft[]>([]);

  const [deleteCommentId, setDeleteCommentId] =
    useState<string | null>(null);

  const {
    data,
    isLoading,
    isError,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteQuery({
    queryKey: ["taskComments", taskId],

    queryFn: ({ pageParam }: { pageParam: string | undefined }) =>
      getTaskComments(taskId, {
        cursor: pageParam,
        limit: COMMENT_LIMIT,
      }),

    initialPageParam: undefined,

    getNextPageParam: (lastPage) =>
      lastPage.pagination.nextCursor ?? undefined,

    enabled: !!taskId,
  });

  const { data: membersResponse } = useQuery({
    queryKey: ["projectMembers", projectId],
    queryFn: () => getProjectMembers(projectId),
    enabled: Boolean(projectId),
  });

  const projectMembers = (membersResponse?.data ?? [])
    .filter((member) => member.isActive)
    .map((member) => ({
      userId: member.userId,
      name: member.name,
      username: member.username,
      photoProfile: member.photoProfile,
      isActive: member.isActive,
    }));

  const createMutation = useMutation({
    mutationFn: (payload: CommentPayload) =>
      createTaskComment(taskId, payload),

    onSuccess: (response) => {
      const newComment = response.data;

      queryClient.setQueryData(
        ["taskComments", taskId],
        (oldData: InfiniteData<GetTaskCommentsApiResponse> | undefined) => {
          if (!oldData) return oldData;

          const firstPage = oldData.pages[0];

          return {
            ...oldData,
            pages: oldData.pages.map((page, index) =>
              index === 0
                ? {
                  ...page,
                  data: [newComment, ...page.data],
                  pagination: {
                    ...page.pagination,
                    total: page.pagination.total + 1,
                  },
                }
                : page
            ),
          };
        }
      );

      setContent("");
      setMentions([]);
    },

    onError: (error) => {
      console.error(error);
      showToast("Failed to create comment", ToastType.error);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      commentId,
      payload,
    }: {
      commentId: string;
      payload: CommentPayload;
    }) => updateTaskComment(taskId, commentId, payload),

    onSuccess: (response) => {
      const updatedComment = response.data;

      queryClient.setQueryData(
        ["taskComments", taskId],
        (oldData: InfiniteData<GetTaskCommentsApiResponse> | undefined) => {
          if (!oldData) return oldData;

          return {
            ...oldData,
            pages: oldData.pages.map((page) => ({
              ...page,
              data: page.data.map((comment) =>
                comment.id === updatedComment.id
                  ? updatedComment
                  : comment
              ),
            })),
          };
        }
      );
    },

    onError: (error) => {
      console.error(error);
      showToast("Failed to update comment", ToastType.error);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (commentId: string) =>
      deleteTaskComment(taskId, commentId),

    onSuccess: () => {
      setDeleteCommentId(null);

      queryClient.setQueryData<InfiniteData<GetTaskCommentsApiResponse>>(
        ["taskComments", taskId],
        (oldData) => {
          if (!oldData) return oldData;

          return {
            ...oldData,
            pages: oldData.pages.map((page) => ({
              ...page,
              data: page.data.filter(
                (comment) => comment.id !== deleteCommentId
              ),
            })),
          };
        }
      );
    },
  });

  const comments =
    data?.pages.flatMap((page) => page.data) ?? [];
  const totalComments =
    data?.pages[0]?.pagination.total ?? 0;

  const handleSubmit = () => {
    if (isReadOnly) return;

    const leadingWhitespace = content.length - content.trimStart().length;
    const trimmedContent = content.trim();

    if (!trimmedContent || createMutation.isPending) {
      return;
    }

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

    createMutation.mutate(payload);
  };

  const handleUpdate = (
    commentId: string,
    payload: CommentPayload
  ) => {
    updateMutation.mutate({
      commentId,
      payload,
    });
  };

  const handleDelete = (commentId: string) => {
    if (isReadOnly) return;
    setDeleteCommentId(commentId);
  };

  const confirmDelete = () => {
    if (isReadOnly || !deleteCommentId) {
      return;
    }

    deleteMutation.mutate(deleteCommentId);
  };

  return (
    <>
      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-gray-500">
            Comments
          </h2>

          {totalComments > 0 && (
            <span className="text-xs text-gray-400">
              {totalComments}{" "}
              {totalComments === 1 ? "comment" : "comments"}
            </span>
          )}
        </div>

        {/* Write comment */}
        {!isReadOnly && (
          <div className="mt-6 mx-1">
            <MentionTextarea
              value={content}
              mentions={mentions}
              members={projectMembers}
              onChange={(nextValue, nextMentions) => {
                setContent(nextValue);
                setMentions(nextMentions);
              }}
              placeholder="Write a comment..."
              rows={3}
              disabled={createMutation.isPending}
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

            <div className="mt-2 flex justify-end">
              <button
                type="button"
                onClick={handleSubmit}
                disabled={
                  !content.trim() ||
                  createMutation.isPending
                }
                className="
                rounded-md
                bg-black
                px-4
                py-2
                text-sm
                text-white
                hover:bg-gray-800
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
              >
                {createMutation.isPending
                  ? "Commenting..."
                  : "Comment"}
              </button>
            </div>
          </div>
        )}

        <div className="mt-3 border-t">
          {/* Loading */}
          {isLoading && (
            <div className="space-y-5 py-5">
              {[1, 2].map((item) => (
                <div
                  key={item}
                  className="animate-pulse space-y-3"
                >
                  <div className="h-4 w-32 rounded bg-gray-200" />
                  <div className="h-3 w-24 rounded bg-gray-200" />
                  <div className="h-4 w-3/4 rounded bg-gray-200" />
                </div>
              ))}
            </div>
          )}

          {/* Error */}
          {isError && (
            <div className="py-6 text-sm text-red-500">
              Failed to load comments.
            </div>
          )}

          {/* Empty */}
          {!isLoading &&
            !isError &&
            comments.length === 0 && (
              <div className="py-8 text-center">
                <p className="text-sm text-gray-500">
                  No comments yet.
                </p>

                <p className="mt-1 text-xs text-gray-400">
                  Be the first to leave a comment.
                </p>
              </div>
            )}

          {/* Comments */}
          {!isLoading &&
            !isError &&
            comments.length > 0 && (
              <div className="divide-y">
                {comments.map((comment) => (
                  <div
                    key={comment.id}
                    className="py-5 first:pt-5"
                  >
                    <CommentItem
                      comment={comment}
                      currentUserId={user?.id}
                      canManageTask={canManageTask}
                      members={projectMembers}
                      isReadOnly={isReadOnly}
                      onUpdate={handleUpdate}
                      onDelete={handleDelete}
                      isUpdating={updateMutation.isPending}
                      isDeleting={
                        deleteMutation.isPending &&
                        deleteCommentId === comment.id
                      }
                    />
                  </div>
                ))}
              </div>
            )}
        </div>

        {/* Pagination */}

        {hasNextPage && (
          <button
            type="button"
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
            className="
      mt-5
      w-full
      rounded-md
      border
      px-4
      py-2
      text-sm
      text-gray-600
      hover:bg-gray-50
      disabled:cursor-not-allowed
      disabled:opacity-50
    "
          >
            {isFetchingNextPage
              ? "Loading..."
              : "Load more"}
          </button>
        )}

      </section>

      <ConfirmDialog
        open={!!deleteCommentId}
        title="Delete comment"
        description="Are you sure you want to delete this comment?"
        onCancel={() => setDeleteCommentId(null)}
        onConfirm={confirmDelete}
        loading={deleteMutation.isPending}
      />
    </>
  );
}