
"use client";

import { COMMENT_EDIT_WINDOW_MS } from "@/lib/taskcomment";
import { useSyncExternalStore } from "react";

function subscribe(callback: () => void) {
  const timeout = setTimeout(
    callback,
    1000
  );

  return () => clearTimeout(timeout);
}

function getSnapshot() {
  return Date.now();
}

function getServerSnapshot() {
  return 0;
}

export function useCommentEditRestriction(createdAt: string) {
  const currentTime = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const createdTime = new Date(createdAt).getTime();
  const deadline = createdTime + COMMENT_EDIT_WINDOW_MS;

  return (
    !Number.isFinite(createdTime) ||
    currentTime >= deadline
  );
}
