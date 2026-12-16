import { apiFetch } from "@/lib/api";
import { appendQueryParam } from "./utils";


export interface CommentUser {
  id: string;
  name: string;
  username: string;
  email?: string;
}

export interface CommentMention {
  id: string;
  userId: string;
  username: string;
  name: string;
  profilePicture: string | null;
  startIndex: number;
  endIndex: number;
}

export type CommentMentionInput = {
  userId: string;
  startIndex: number;
  endIndex: number;
};

export type CommentPayload = {
  content: string;
  mentions: CommentMentionInput[];
};

export interface TaskComment {
  id: string;
  taskId: string;
  userId: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  user: CommentUser;
  mentions: CommentMention[];
}

export interface CommentPagination {
  total: number;
  limit: number;
  nextCursor: string | null;
}

export interface GetTaskCommentsApiResponse {
  status: string;
  data: TaskComment[];
  pagination: CommentPagination;
}

export interface CreateTaskCommentApiResponse {
  status: string;
  message: string;
  data: TaskComment;
}

export interface UpdateTaskCommentApiResponse {
  status: string;
  message: string;
  data: TaskComment;
}

export interface DeleteTaskCommentApiResponse {
  status: string;
  message: string;
}

export type GetTaskCommentsParams = {
  cursor?: string;
  limit?: number;
};

export async function getTaskComments(
  taskId: string,
  params?: GetTaskCommentsParams
) {
  const query = new URLSearchParams();

  appendQueryParam(query, "cursor", params?.cursor);
  appendQueryParam(query, "limit", params?.limit);

  return apiFetch<GetTaskCommentsApiResponse>(
    `/api/tasks/${taskId}/comments?${query.toString()}`
  );
}


export async function createTaskComment(
  taskId: string,
  payload: CommentPayload
) {
  return apiFetch<CreateTaskCommentApiResponse>(
    `/api/tasks/${taskId}/comments`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export async function updateTaskComment(
  taskId: string,
  commentId: string,
  payload: CommentPayload
) {
  return apiFetch<UpdateTaskCommentApiResponse>(
    `/api/tasks/${taskId}/comments/${commentId}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
}


export async function deleteTaskComment(
  taskId: string,
  commentId: string
) {
  return apiFetch<DeleteTaskCommentApiResponse>(
    `/api/tasks/${taskId}/comments/${commentId}`,
    {
      method: "DELETE",
    }
  );
}

export const COMMENT_EDIT_WINDOW_MS = 1 * 10 * 1000;

export function isCommentEditExpired(createdAt: string): boolean {
  const createdTime = new Date(createdAt).getTime();

  if (!Number.isFinite(createdTime)) {
    return true;
  }

  return Date.now() >= createdTime + COMMENT_EDIT_WINDOW_MS;
}