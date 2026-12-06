
"use client";

import MemberWorkloadDistribution from "@/components/project/workload/MemberWorkloadDistribution";
import MemberWorkloadStatus from "@/components/project/workload/MemberWorkloadStatus";
import { ApiError } from "@/lib/errors";
import { getProjectWorkload } from "@/lib/project";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";

export default function ProjectWorkloadPage() {
    const params = useParams<{ projectId: string }>();
    const projectId = params.projectId;

    const { data, isLoading, isError, error, refetch } = useQuery({
        queryKey: ["projectWorkload", projectId],
        queryFn: () => getProjectWorkload(projectId),
        enabled: !!projectId,
    });

    if (isLoading) {
        return (
            <div className="space-y-4">
                <div className="h-8 w-56 animate-pulse rounded bg-muted" />
                <div className="h-64 animate-pulse rounded-xl bg-muted" />
                <div className="h-64 animate-pulse rounded-xl bg-muted" />
            </div>
        );
    }

    if (isError || !data?.data) {
        const status = error instanceof ApiError ? error.statusCode : undefined;
        const isForbidden = status === 403;
        const isNotFound = status === 404;

        return (
            <div className="rounded-xl border p-6">
                <h2 className="font-semibold">
                    {isForbidden
                        ? "Access Forbidden"
                        : isNotFound
                            ? "Project Not Found"
                            : "Unable to Load Workload"}
                </h2>

                <p className="mt-1 text-sm text-muted-foreground">
                    {error instanceof Error
                        ? error.message
                        : "Something went wrong while loading project workload."}
                </p>

                {!isForbidden && !isNotFound && (
                    <button
                        type="button"
                        onClick={() => refetch()}
                        className="mt-4 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
                    >
                        Try Again
                    </button>
                )}
            </div>
        );
    }

    const workload = data.data;

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-semibold tracking-tight">
                    Team Workload
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    Overview of task distribution and progress across project members.
                </p>
            </div>

            <MemberWorkloadDistribution
                distribution={workload.distribution}
            />

            <MemberWorkloadStatus status={workload.status} />
        </div>
    );
}
