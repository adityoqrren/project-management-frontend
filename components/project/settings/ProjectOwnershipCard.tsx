
"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { useToast } from "@/context/ToastContext";
import { getProjectMembers, transferProjectOwnership } from "@/lib/project";
import { Member } from "@/types/project";


interface ProjectOwnershipCardProps {
  projectId: string;
}

export default function ProjectOwnershipCard({
  projectId,
}: ProjectOwnershipCardProps) {
  const [isMemberDialogOpen, setIsMemberDialogOpen] = useState(false);
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);

  const [searchKeyword, setSearchKeyword] = useState("");
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [draftMemberId, setDraftMemberId] = useState("");

  const queryClient = useQueryClient();
  const router = useRouter();
  const { showToast } = useToast();

  const {
    data: membersData,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["projectMembers", projectId],
    queryFn: () => getProjectMembers(projectId),
    enabled: !!projectId,
  });

  const members: Member[] = membersData?.data ?? [];

  const eligibleMembers = useMemo(() => {
    return members.filter(
      (member) =>
        member.role === "MEMBER" && member.isActive,
    );
  }, [members]);

  const filteredMembers = useMemo(() => {
    const normalizedKeyword = searchKeyword.trim().toLowerCase();

    if (!normalizedKeyword) {
      return eligibleMembers;
    }

    return eligibleMembers.filter((member) => {
      return (
        member.name.toLowerCase().includes(normalizedKeyword) ||
        (member.username ?? "").toLowerCase().includes(normalizedKeyword)
      );
    });
  }, [eligibleMembers, searchKeyword]);

  const draftMember = eligibleMembers.find(
    (member) => member.memberId === draftMemberId,
  );

  const handleOpenMemberDialog = () => {
    setDraftMemberId(selectedMember?.memberId ?? "");
    setSearchKeyword("");
    setIsMemberDialogOpen(true);
  };

  const handleCloseMemberDialog = () => {
    setDraftMemberId(selectedMember?.memberId ?? "");
    setSearchKeyword("");
    setIsMemberDialogOpen(false);
  };

  const handleConfirmMemberSelection = () => {
    if (!draftMember) return;

    setSelectedMember(draftMember);
    setIsMemberDialogOpen(false);
    setSearchKeyword("");
  };

  const handleCancelSelection = () => {
    setSelectedMember(null);
    setDraftMemberId("");
  };

  const transferMutation = useMutation({
    mutationFn: (memberId: string) =>
      transferProjectOwnership(projectId, memberId),

    onSuccess: async ({ message }) => {
      showToast(message);

      setIsConfirmDialogOpen(false);

      queryClient.removeQueries({
        queryKey: ["projects", projectId],
        exact: true,
      });

      await queryClient.invalidateQueries({
        queryKey: ["projects"],
      });

      await queryClient.invalidateQueries({
        queryKey: ["dashboardProjects"],
      });

      router.replace("/projects");
    },

    onError: (error) => {
      console.error(error);
    },
  });

  const handleTransfer = () => {
    if (!selectedMember) return;

    transferMutation.mutate(selectedMember.memberId);
  };

  const handleCancelConfirmation = () => {
    setIsConfirmDialogOpen(false);
  };

  return (
    <>
      <section className="rounded-xl border border-blue-200 p-6">
        <div>
          <h2 className="text-lg font-semibold">
            Project Ownership
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Transfer project ownership to another active project member.
          </p>
        </div>

        <div className="mt-6">
          {!selectedMember ? (
            <button
              type="button"
              onClick={handleOpenMemberDialog}
              disabled={isLoading || !!error || eligibleMembers.length === 0}
              className="
                rounded-md border border-gray-300 px-4 py-2
                text-sm font-medium text-gray-700
                hover:bg-gray-50
                disabled:cursor-not-allowed disabled:opacity-50
              "
            >
              Select new owner
            </button>
          ) : (
            <div className="space-y-4">
              <div>
                <p className="mb-2 text-sm font-medium text-gray-700">
                  Selected new owner:
                </p>

                <div className="rounded-lg border border-gray-200 p-4">
                  <p className="text-sm font-semibold text-gray-900">
                    {selectedMember.name}
                  </p>

                  <p className="mt-1 text-sm text-gray-500">
                    {selectedMember.username
                      ? `@${selectedMember.username}`
                      : "Project Member"}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-3 border-t pt-4">
                <button
                  type="button"
                  onClick={handleCancelSelection}
                  disabled={transferMutation.isPending}
                  className="
                    rounded-md border border-gray-300 px-4 py-2
                    text-sm font-medium text-gray-700
                    hover:bg-gray-50
                    disabled:cursor-not-allowed disabled:opacity-50
                  "
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={() => setIsConfirmDialogOpen(true)}
                  disabled={transferMutation.isPending}
                  className="
                    rounded-md bg-blue-600 px-4 py-2
                    text-sm font-medium text-white
                    hover:bg-blue-700
                    disabled:cursor-not-allowed disabled:opacity-50
                  "
                >
                  Transfer ownership
                </button>
              </div>
            </div>
          )}

          {!selectedMember && !isLoading && !error &&
            eligibleMembers.length === 0 && (
              <p className="mt-3 text-sm text-gray-500">
                There are no active members available for ownership transfer.
              </p>
            )}

          {isLoading && (
            <p className="mt-3 text-sm text-gray-400">
              Loading project members...
            </p>
          )}

          {error && (
            <p className="mt-3 text-sm text-red-500">
              Failed to load project members.
            </p>
          )}
        </div>
      </section>

      {/* Member selection dialog */}
      {isMemberDialogOpen && (
        <div
          className="
            fixed inset-0 z-50 flex items-center justify-center
            bg-black/50 p-4
          "
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="select-owner-title"
            className="
              w-full max-w-md rounded-xl bg-white p-6 shadow-xl
            "
          >
            <div>
              <h3
                id="select-owner-title"
                className="text-lg font-semibold text-gray-900"
              >
                Select new owner
              </h3>

              <p className="mt-1 text-sm text-gray-500">
                Choose an active member of this project.
              </p>
            </div>

            <div className="mt-5">
              <input
                type="text"
                value={searchKeyword}
                onChange={(event) =>
                  setSearchKeyword(event.target.value)
                }
                placeholder="Search by name or username..."
                autoComplete="off"
                className="
                  w-full rounded-md border border-gray-300 px-3 py-2
                  text-sm outline-none
                  focus:border-blue-500 focus:ring-1 focus:ring-blue-500
                "
              />
            </div>

            <div className="mt-4 max-h-64 space-y-2 overflow-y-auto">
              {filteredMembers.length === 0 ? (
                <p className="rounded-md bg-gray-50 p-4 text-center text-sm text-gray-500">
                  {eligibleMembers.length === 0
                    ? "There are no active members available."
                    : "No members found."}
                </p>
              ) : (
                filteredMembers.map((member) => {
                  const isSelected =
                    draftMemberId === member.memberId;

                  return (
                    <button
                      key={member.memberId}
                      type="button"
                      onClick={() =>
                        setDraftMemberId(member.memberId)
                      }
                      className={`
                        flex w-full items-center justify-between
                        rounded-lg border p-3 text-left transition
                        ${
                          isSelected
                            ? "border-blue-500 bg-blue-50"
                            : "border-gray-200 hover:bg-gray-50"
                        }
                      `}
                    >
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {member.name}
                        </p>

                        <p className="text-xs text-gray-500">
                          {member.username
                            ? `@${member.username}`
                            : "Project Member"}
                        </p>
                      </div>

                      {isSelected && (
                        <span className="text-sm font-medium text-blue-600">
                          Selected
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            <div className="mt-6 flex justify-end gap-3 border-t pt-4">
              <button
                type="button"
                onClick={handleCloseMemberDialog}
                className="
                  rounded-md border border-gray-300 px-4 py-2
                  text-sm font-medium text-gray-700
                  hover:bg-gray-50
                "
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmMemberSelection}
                disabled={!draftMember}
                className="
                  rounded-md bg-blue-600 px-4 py-2
                  text-sm font-medium text-white
                  hover:bg-blue-700
                  disabled:cursor-not-allowed disabled:opacity-50
                "
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={isConfirmDialogOpen}
        title="Transfer Project Ownership?"
        description={
          selectedMember
            ? `${selectedMember.name} will become the new project Leader. You will become a Member and your membership will be marked inactive. You will also lose access to this project.`
            : ""
        }
        confirmLabel="Transfer Ownership"
        loading={transferMutation.isPending}
        loadingLabel="Transferring Ownership..."
        onCancel={handleCancelConfirmation}
        onConfirm={handleTransfer}
      />
    </>
  );
}

