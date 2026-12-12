"use client";

import { CommentMention } from "@/lib/taskcomment";
import Image from "next/image";
import { useState } from "react";

interface MentionPopoverProps {
  mention: CommentMention;
}

export default function MentionPopover({
  mention,
}: MentionPopoverProps) {
  const [isOpen, setIsOpen] = useState(false);

  console.log(`mention : ${JSON.stringify(mention.profilePicture)}`)

  return (
    <span className="relative inline-block">
      <button
        type="button"
        onClick={() => setIsOpen((previous) => !previous)}
        className="font-medium text-blue-600 hover:text-blue-800 hover:underline"
      >
        @{mention.username}
      </button>

      {isOpen && (
        <>
          <button
            type="button"
            aria-label="Close mention popover"
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setIsOpen(false)}
          />

          <div className="
            absolute
            left-0
            top-full
            z-50
            mt-2
            w-64
            rounded-lg
            border
            bg-white
            p-3
            shadow-lg
          ">
            <div className="flex items-center gap-3">
              {mention.profilePicture ? (
                <Image
                    src={mention.profilePicture}
                    alt={mention.name}
                    width={44}
                    height={44}
                    className="size-11 rounded-full object-cover"
                    unoptimized
                />
              ) : (
                <div className="
                  flex
                  size-11
                  items-center
                  justify-center
                  rounded-full
                  bg-gray-200
                  text-sm
                  font-semibold
                  text-gray-600
                ">
                  {mention.name.charAt(0).toUpperCase()}
                </div>
              )}

              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-gray-900">
                  {mention.name}
                </p>

                <p className="truncate text-xs text-gray-500">
                  @{mention.username}
                </p>
              </div>
            </div>
          </div>
        </>
      )}
    </span>
  );
}