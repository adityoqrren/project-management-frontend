
import type { ProjectWorkload } from "@/types/project";

type Props = {
  distribution: ProjectWorkload["distribution"];
};

export default function MemberWorkloadDistribution({
  distribution,
}: Props) {
  const items = [
    ...distribution.members.map((member) => ({
      id: member.memberId,
      name: member.name,
      taskCount: member.taskCount,
      percentage: member.percentage,
    })),
    {
      id: "unassigned",
      name: "Unassigned",
      taskCount: distribution.unassigned.taskCount,
      percentage: distribution.unassigned.percentage,
    },
  ];

  return (
    <section className="rounded-xl border bg-card p-5">
      <div className="mb-5">
        <h2 className="text-lg font-semibold">
          Member Workload Distribution
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Task distribution across project members.
        </p>
      </div>

      <div className="mb-6">
        <p className="text-sm text-muted-foreground">Total tasks</p>
        <p className="text-2xl font-semibold">
          {distribution.totalTasks}
        </p>
      </div>

      <div className="space-y-5">
        {items.map((item) => (
          <div key={item.id}>
            <div className="mb-2 flex items-center justify-between gap-3">
              <p className="truncate text-sm font-medium">
                {item.name}
              </p>
              <p className="shrink-0 text-sm text-muted-foreground">
                {item.taskCount} tasks · {item.percentage}%
              </p>
            </div>

            <div
              className="h-2.5 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-label={`${item.name} workload`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={item.percentage}
            >
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{
                  width: `${Math.min(item.percentage, 100)}%`,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
