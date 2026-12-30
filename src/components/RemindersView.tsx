import { useMemo, useState } from "react";
import { Bell, CalendarDays, Check, GraduationCap } from "lucide-react";
import type { ExamItem, NavView, StudyTask, Subject } from "../types";
import { formatCountdownLabel, formatDisplayDate, getDaysRemaining } from "../utils/date";

interface RemindersViewProps {
  subjects: Subject[];
  tasks: StudyTask[];
  exams: ExamItem[];
  onToggleTask: (taskId: string) => void;
  onNavigate: (view: NavView) => void;
}

type ReminderFilter = "all" | "assignments" | "exams" | "urgent";

export function RemindersView({
  subjects,
  tasks,
  exams,
  onToggleTask,
  onNavigate,
}: RemindersViewProps) {
  const [filter, setFilter] = useState<ReminderFilter>("all");
  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const items = useMemo(() => {
    const taskItems = tasks
      .filter((t) => !t.completed)
      .map((t) => ({
        id: `task-${t.id}`,
        rawTaskId: t.id,
        kind: "assignment" as const,
        title: t.title,
        subjectCode: subjectMap.get(t.subjectId)?.code ?? "CSE",
        subjectName: subjectMap.get(t.subjectId)?.name ?? "Course",
        color: subjectMap.get(t.subjectId)?.color ?? "#1D4ED8",
        date: t.dueDate,
        days: getDaysRemaining(t.dueDate),
        meta: `${t.type} · ${t.priority} priority · Est. ${t.estimatedMinutes} min`,
      }));

    const examItems = exams.map((e) => ({
      id: `exam-${e.id}`,
      rawTaskId: null as string | null,
      kind: "exam" as const,
      title: `${subjectMap.get(e.subjectId)?.name ?? "Examination"} — ${e.title}`,
      subjectCode: subjectMap.get(e.subjectId)?.code ?? "EXAM",
      subjectName: subjectMap.get(e.subjectId)?.name ?? "Exam",
      color: subjectMap.get(e.subjectId)?.color ?? "#1D4ED8",
      date: e.examDate,
      days: getDaysRemaining(e.examDate),
      meta: `${e.examTime} · ${e.duration} · ${e.venue} · ${e.syllabusCovered}% ready`,
    }));

    return [...taskItems, ...examItems].sort((a, b) => a.days - b.days);
  }, [tasks, exams, subjectMap]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (filter === "assignments") return item.kind === "assignment";
      if (filter === "exams") return item.kind === "exam";
      if (filter === "urgent") return item.days <= 7;
      return true;
    });
  }, [items, filter]);

  const dueThisWeek = items.filter((i) => i.days >= 0 && i.days <= 7).length;
  const upcomingExamCount = items.filter((i) => i.kind === "exam" && i.days >= 0).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Reminders
          </h1>
          <p className="mt-1 text-sm text-slate-600 tabular-nums">
            {dueThisWeek} deadlines within 7 days · {upcomingExamCount} upcoming examinations
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
          {(
            [
              { id: "all", label: `All (${items.length})` },
              { id: "urgent", label: `Due Soon (${dueThisWeek})` },
              { id: "assignments", label: "Assignments" },
              { id: "exams", label: "Exams" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                filter === tab.id
                  ? "bg-[#1D4ED8] text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center px-6">
          <Bell className="mx-auto h-10 w-10 text-blue-300" />
          <h2 className="mt-4 text-base font-semibold text-slate-900">No reminders in this view</h2>
          <p className="mt-1 text-sm text-slate-500">
            You are caught up on upcoming assignments and examinations for this filter.
          </p>
        </div>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
          {filtered.map((item) => {
            const isUrgent = item.days <= 2;
            const isSoon = item.days > 2 && item.days <= 7;

            return (
              <div
                key={item.id}
                className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between hover:bg-slate-50/60 transition-colors"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      item.kind === "exam"
                        ? "bg-blue-50 text-[#1D4ED8]"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {item.kind === "exam" ? (
                      <GraduationCap className="h-5 w-5" />
                    ) : (
                      <CalendarDays className="h-5 w-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium" style={{ color: item.color }}>
                      {item.kind === "exam" ? "Examination" : "Assignment"} · {item.subjectCode}
                    </p>
                    <h2 className="mt-0.5 text-sm font-semibold text-slate-900">{item.title}</h2>
                    <p className="mt-0.5 text-xs text-slate-500">{item.meta}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pl-14 sm:pl-0">
                  <div className="sm:text-right">
                    <p
                      className={`font-mono text-xs font-semibold tabular-nums ${
                        isUrgent
                          ? "text-rose-600"
                          : isSoon
                          ? "text-amber-700"
                          : "text-[#1D4ED8]"
                      }`}
                    >
                      {formatCountdownLabel(item.days)}
                    </p>
                    <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                      {formatDisplayDate(item.date)}
                    </p>
                  </div>

                  {item.rawTaskId ? (
                    <button
                      type="button"
                      onClick={() => onToggleTask(item.rawTaskId!)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-[#1D4ED8] hover:text-[#1D4ED8] whitespace-nowrap"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Mark done
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onNavigate("exams")}
                      className="rounded-lg bg-[#EFF6FF] px-3 py-1.5 text-xs font-medium text-[#1D4ED8] hover:bg-blue-100 whitespace-nowrap"
                    >
                      Open prep
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
