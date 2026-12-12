
"use client";

import {
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from "react";

export interface MentionMember {
  userId: string;
  name: string;
  username?: string;
  photoProfile?: string | null;
  isActive: boolean;
}

export interface MentionDraft {
  userId: string;
  username: string;
  startIndex: number;
  endIndex: number;
}

interface MentionTextareaProps {
  value: string;
  mentions: MentionDraft[];
  members: MentionMember[];
  onChange: (
    value: string,
    mentions: MentionDraft[]
  ) => void;
  placeholder?: string;
  rows?: number;
  disabled?: boolean;
  className?: string;
}

interface MentionQuery {
  startIndex: number;
  endIndex: number;
  query: string;
}

function getMentionQuery(
  value: string,
  cursorPosition: number
): MentionQuery | null {
  const textBeforeCursor = value.slice(0, cursorPosition);

  const match = textBeforeCursor.match(
    /(^|[\s(])@([a-zA-Z0-9_.-]*)$/
  );

  if (!match) return null;

  const query = match[2];

  return {
    startIndex: cursorPosition - query.length - 1,
    endIndex: cursorPosition,
    query,
  };
}

function updateMentionPositions(
  previousValue: string,
  nextValue: string,
  mentions: MentionDraft[]
): MentionDraft[] {
  let prefixLength = 0;

  while (
    prefixLength < previousValue.length &&
    prefixLength < nextValue.length &&
    previousValue[prefixLength] === nextValue[prefixLength]
  ) {
    prefixLength++;
  }

  let suffixLength = 0;

  while (
    suffixLength < previousValue.length - prefixLength &&
    suffixLength < nextValue.length - prefixLength &&
    previousValue[previousValue.length - 1 - suffixLength] ===
    nextValue[nextValue.length - 1 - suffixLength]
  ) {
    suffixLength++;
  }

  const oldChangeEnd = previousValue.length - suffixLength;
  const offset = nextValue.length - previousValue.length;

  return mentions
    .map((mention) => {
      if (mention.endIndex <= prefixLength) {
        return mention;
      }

      if (mention.startIndex >= oldChangeEnd) {
        return {
          ...mention,
          startIndex: mention.startIndex + offset,
          endIndex: mention.endIndex + offset,
        };
      }

      return null;
    })
    .filter(
      (mention): mention is MentionDraft => mention !== null
    )
    .filter(
      (mention) =>
        nextValue.slice(
          mention.startIndex,
          mention.endIndex
        ) === `@${mention.username}`
    );
}

export default function MentionTextarea({
  value,
  mentions,
  members,
  onChange,
  placeholder = "Write a comment...",
  rows = 3,
  disabled = false,
  className = "",
}: MentionTextareaProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [mentionQuery, setMentionQuery] =
    useState<MentionQuery | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);

  const activeMembers = members.filter(
    (member) =>
      member.isActive &&
      Boolean(member.username)
  );

  const filteredMembers = mentionQuery
    ? activeMembers.filter((member) => {
      const query = mentionQuery.query.toLowerCase();

      return (
        member.username?.toLowerCase().includes(query) ||
        member.name.toLowerCase().includes(query)
      );
    })
    : [];

  const isSuggestionOpen = filteredMembers.length > 0;

  const handleChange = (
    event: ChangeEvent<HTMLTextAreaElement>
  ) => {
    const nextValue = event.target.value;
    const cursorPosition = event.target.selectionStart;

    const nextMentions = updateMentionPositions(
      value,
      nextValue,
      mentions
    );

    // Validate mention positions

    // console.log("Mention count:", nextMentions.length);

    // console.table(
    //   nextMentions.map((mention) => {
    //     const actual = nextValue.slice(
    //       mention.startIndex,
    //       mention.endIndex
    //     );

    //     return {
    //       username: mention.username,
    //       expected: `@${mention.username}`,
    //       actual,
    //       isValid: actual === `@${mention.username}`,
    //       startIndex: mention.startIndex,
    //       endIndex: mention.endIndex,
    //     };
    //   })
    // );

    onChange(nextValue, nextMentions);

    const query = getMentionQuery(
      nextValue,
      cursorPosition
    );

    const isExistingMention = query
      ? nextMentions.some(
        (mention) =>
          mention.startIndex === query.startIndex &&
          mention.endIndex === query.endIndex &&
          nextValue.slice(
            mention.startIndex,
            mention.endIndex
          ) === `@${mention.username}`
      )
      : false;

    setMentionQuery(
      isExistingMention ? null : query
    );

    setActiveIndex(0);
  };

  const handleSelectMember = (member: MentionMember) => {
    if (!mentionQuery || !member.username) return;

    const textarea = textareaRef.current;

    if (!textarea) return;

    const mentionText = `@${member.username}`;
    const before = value.slice(0, mentionQuery.startIndex);
    const after = value.slice(mentionQuery.endIndex);

    const nextValue = `${before}${mentionText} ${after}`;

    const nextMention: MentionDraft = {
      userId: member.userId,
      username: member.username,
      startIndex: mentionQuery.startIndex,
      endIndex:
        mentionQuery.startIndex + mentionText.length,
    };

    const nextMentions = updateMentionPositions(
      value,
      nextValue,
      mentions
    );

    const isDuplicate = nextMentions.some(
      (mention) =>
        mention.startIndex === nextMention.startIndex &&
        mention.endIndex === nextMention.endIndex
    );

    if (!isDuplicate) {
      nextMentions.push(nextMention);
    }

    nextMentions.sort(
      (a, b) => a.startIndex - b.startIndex
    );

    onChange(nextValue, nextMentions);

    setMentionQuery(null);
    setActiveIndex(0);

    const nextCursorPosition =
      mentionQuery.startIndex + mentionText.length + 1;

    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(
        nextCursorPosition,
        nextCursorPosition
      );
    });
  };

  const handleKeyDown = (
    event: KeyboardEvent<HTMLTextAreaElement>
  ) => {
    if (!isSuggestionOpen) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();

      setActiveIndex((previous) =>
        (previous + 1) % filteredMembers.length
      );

      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();

      setActiveIndex((previous) =>
        (previous - 1 + filteredMembers.length) %
        filteredMembers.length
      );

      return;
    }

    if (event.key === "Enter" || event.key === "Tab") {
      event.preventDefault();

      handleSelectMember(filteredMembers[activeIndex]);

      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      setMentionQuery(null);
    }
  };

  return (
    <div className="relative">
      <textarea
        ref={textareaRef}
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onClick={() => {
          const textarea = textareaRef.current;

          if (!textarea) return;

          const query = getMentionQuery(
            value,
            textarea.selectionStart
          );

          setMentionQuery(query);
          setActiveIndex(0);
        }}
        onBlur={() => {
          // Keep suggestions available while selecting a member.
        }}
        placeholder={placeholder}
        rows={rows}
        disabled={disabled}
        className={className}
      />

      {isSuggestionOpen && !disabled && (
        <div className="
          absolute
          left-0
          top-full
          z-50
          mt-1
          max-h-56
          w-full
          overflow-y-auto
          rounded-md
          border
          bg-white
          py-1
          shadow-lg
        ">
          {filteredMembers.map((member, index) => (
            <button
              key={member.userId}
              type="button"
              onMouseDown={(event) => {
                event.preventDefault();
                handleSelectMember(member);
              }}
              className={`
                flex
                w-full
                items-center
                gap-3
                px-3
                py-2
                text-left
                hover:bg-gray-100
                ${index === activeIndex
                  ? "bg-gray-100"
                  : ""
                }
              `}
            >
              {member.photoProfile ? (
                <img
                  src={member.photoProfile}
                  alt={member.name}
                  className="size-8 rounded-full object-cover"
                />
              ) : (
                <div className="
                  flex
                  size-8
                  items-center
                  justify-center
                  rounded-full
                  bg-gray-200
                  text-xs
                  font-semibold
                  text-gray-600
                ">
                  {member.name.charAt(0).toUpperCase()}
                </div>
              )}

              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-gray-800">
                  {member.name}
                </p>

                <p className="truncate text-xs text-gray-500">
                  @{member.username}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
