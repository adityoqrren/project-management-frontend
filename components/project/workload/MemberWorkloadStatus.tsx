
import type { ProjectWorkload } from "@/types/project";

type Props = {
  status: ProjectWorkload["status"];
};

const statusStyles = {
  todo: {
    label: "To do",
    color: "bg-slate-400",
  },
  inProgress: {
    label: "In progress",
    color: "bg-blue-500",
  },
  done: {
    label: "Done",
    color: "bg-emerald-500",
  },
};

export default function MemberWorkloadStatus({ status }: Props) {
  const items = [
    ...status.members.map((member) => ({
      id: member.memberId,
      name: member.name,
      todo: member.todo,
      inProgress: member.inProgress,
      done: member.done,
    })),
    {
      id: "unassigned",
      name: "Unassigned",
      todo: status.unassigned.todo,
      inProgress: status.unassigned.inProgress,
      done: status.unassigned.done,
    },
  ];

  return (
    <section className="rounded-xl border bg-card p-5">
      <div className="mb-5">
        <h2 className="text-lg font-semibold">
          Member Workload Status
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Task status breakdown for each member.
        </p>
      </div>

      <div className="mb-5 flex flex-wrap gap-4">
        {Object.entries(statusStyles).map(([key, value]) => (
          <div key={key} className="flex items-center gap-2">
            <span className={`h-2.5 w-2.5 rounded-full ${value.color}`} />
            <span className="text-xs text-muted-foreground">
              {value.label}
            </span>
          </div>
        ))}
      </div>

      <div className="space-y-5">
        {items.map((item) => {
          const total = item.todo + item.inProgress + item.done;

          return (
            <div key={item.id}>
              <div className="mb-2 flex items-center justify-between gap-3">
                <p className="truncate text-sm font-medium">
                  {item.name}
                </p>
                <p className="shrink-0 text-xs text-muted-foreground">
                  {total} tasks
                </p>
              </div>

              <div
                className="flex h-3 overflow-hidden rounded-full bg-muted"
                role="img"
                aria-label={`${item.name}: ${item.todo} to do, ${item.inProgress} in progress, ${item.done} done`}
              >
                {total > 0 && (
                  <>
                    <div
                      className={statusStyles.todo.color}
                      style={{ width: `${(item.todo / total) * 100}%` }}
                    />
                    <div
                      className={statusStyles.inProgress.color}
                      style={{
                        width: `${(item.inProgress / total) * 100}%`,
                      }}
                    />
                    <div
                      className={statusStyles.done.color}
                      style={{ width: `${(item.done / total) * 100}%` }}
                    />
                  </>
                )}
              </div>

              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span>To do: {item.todo}</span>
                <span>In progress: {item.inProgress}</span>
                <span>Done: {item.done}</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
