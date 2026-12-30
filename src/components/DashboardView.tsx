import { useMemo, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  Check,
  Clock,
  GraduationCap,
  Plus,
  Sparkles,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import type { NavView, PlannerState } from "../types";
import {
  formatCountdownLabel,
  formatDisplayDate,
  formatTime12h,
  getCurrentDayOfWeek,
  getDaysRemaining,
  getDurationMinutes,
} from "../utils/date";
import { STUDY_BANNER_URL } from "../data/sampleData";

interface DashboardViewProps {
  state: PlannerState;
  onNavigate: (view: NavView) => void;
  onToggleTask: (taskId: string) => void;
  onOpenAddTask: () => void;
}

export function DashboardView({
  state,
  onNavigate,
  onToggleTask,
  onOpenAddTask,
}: DashboardViewProps) {
  const [bannerFailed, setBannerFailed] = useState(false);

  const todayName = getCurrentDayOfWeek();
  const todayFormatted = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  const subjectMap = useMemo(
    () => new Map(state.subjects.map((s) => [s.id, s])),
    [state.subjects]
  );

  const todaySessions = useMemo(
    () =>
      state.timetable
        .filter((slot) => slot.day === todayName)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [state.timetable, todayName]
  );

  const todayScheduledMinutes = useMemo(
    () => todaySessions.reduce((acc, s) => acc + getDurationMinutes(s.startTime, s.endTime), 0),
    [todaySessions]
  );

  const completedTasks = state.tasks.filter((t) => t.completed);
  const pendingTasks = state.tasks.filter((t) => !t.completed);
  const completionRate =
    state.tasks.length > 0 ? Math.round((completedTasks.length / state.tasks.length) * 100) : 0;

  const upcomingExams = useMemo(
    () =>
      [...state.exams]
        .sort((a, b) => a.examDate.localeCompare(b.examDate))
        .filter((e) => getDaysRemaining(e.examDate) >= 0),
    [state.exams]
  );
  const nextExam = upcomingExams[0];

  const priorityTasks = useMemo(
    () =>
      [...pendingTasks]
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 4),
    [pendingTasks]
  );

  const reminders = useMemo(() => {
    const taskReminders = pendingTasks.map((t) => ({
      id: `rem-task-${t.id}`,
      kind: "Assignment" as const,
      title: t.title,
      subject: subjectMap.get(t.subjectId)?.code ?? "Course",
      date: t.dueDate,
      days: getDaysRemaining(t.dueDate),
      detail: `${t.type} · ${t.priority} priority`,
    }));

    const examReminders = state.exams.map((e) => ({
      id: `rem-exam-${e.id}`,
      kind: "Exam" as const,
      title: `${subjectMap.get(e.subjectId)?.name ?? "Exam"}`,
      subject: subjectMap.get(e.subjectId)?.code ?? "Exam",
      date: e.examDate,
      days: getDaysRemaining(e.examDate),
      detail: `${e.title} · ${e.examTime}`,
    }));

    return [...taskReminders, ...examReminders]
      .filter((r) => r.days >= -2)
      .sort((a, b) => a.days - b.days)
      .slice(0, 5);
  }, [pendingTasks, state.exams, subjectMap]);

  const taskChartData = [
    { name: "Completed", value: completedTasks.length, color: "#1D4ED8" },
    { name: "Pending", value: pendingTasks.length, color: "#DBEAFE" },
  ];

  const weeklyTotalActual = state.weeklyHours.reduce((sum, entry) => sum + entry.actual, 0);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-blue-100 bg-white">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="relative z-10 flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
            <div>
              <p className="text-xs font-medium text-[#1D4ED8]">{todayFormatted}</p>
              <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Welcome back, {state.profile.name.split(" ")[0]}
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600">
                {state.profile.program} · {state.profile.semester}. You have{" "}
                <span className="font-semibold text-slate-900 tabular-nums">
                  {todaySessions.length}
                </span>{" "}
                scheduled {todaySessions.length === 1 ? "session" : "sessions"} today and{" "}
                <span className="font-semibold text-slate-900 tabular-nums">
                  {pendingTasks.length}
                </span>{" "}
                pending {pendingTasks.length === 1 ? "task" : "tasks"} to track.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenAddTask}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" />
                Add task
              </button>
              <button
                type="button"
                onClick={() => onNavigate("ai-suggestions")}
                className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-[#EFF6FF] px-4 py-2.5 text-sm font-medium text-[#1D4ED8] transition-colors hover:bg-blue-100 whitespace-nowrap shrink-0"
              >
                <Sparkles className="h-4 w-4" />
                Get AI study tips
              </button>
            </div>
          </div>

          <div className="relative min-h-[180px] lg:col-span-5 overflow-hidden bg-blue-50">
            {!bannerFailed ? (
              <>
                <img
                  src={STUDY_BANNER_URL}
                  alt="Minimalist blue and white student study desk"
                  referrerPolicy="no-referrer"
                  onError={() => setBannerFailed(true)}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/65 via-[#1D4ED8]/15 to-transparent lg:bg-gradient-to-r lg:from-white lg:via-transparent lg:to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 lg:bottom-5 lg:left-auto lg:right-5 rounded-xl bg-white/90 px-4 py-2.5 backdrop-blur-sm border border-white/60">
                  <p className="text-xs text-slate-500">Weekly study target</p>
                  <p className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                    {weeklyTotalActual.toFixed(1)} hrs logged
                  </p>
                </div>
              </>
            ) : (
              <div className="flex h-full items-center justify-center bg-gradient-to-br from-blue-50 to-blue-100 p-6">
                <GraduationCap className="h-14 w-14 text-blue-300" />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* KPI Summary Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Today&apos;s schedule</span>
            <Clock className="h-4 w-4 text-[#1D4ED8]" />
          </div>
          <p className="mt-3 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {(todayScheduledMinutes / 60).toFixed(1)} hrs
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {todaySessions.length} {todaySessions.length === 1 ? "block" : "blocks"} on {todayName}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Pending tasks</span>
            <CalendarDays className="h-4 w-4 text-[#0284C7]" />
          </div>
          <p className="mt-3 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {pendingTasks.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {pendingTasks.filter((t) => t.priority === "High").length} high priority due soon
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Task completion</span>
            <Check className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-3 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {completionRate}%
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {completedTasks.length} of {state.tasks.length} tasks finished
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Next examination</span>
            <GraduationCap className="h-4 w-4 text-[#1D4ED8]" />
          </div>
          <p className="mt-3 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {nextExam ? formatCountdownLabel(getDaysRemaining(nextExam.examDate)) : "None"}
          </p>
          <p className="mt-1 truncate text-xs text-slate-500">
            {nextExam
              ? `${subjectMap.get(nextExam.subjectId)?.code ?? "Exam"} · ${formatDisplayDate(
                  nextExam.examDate
                )}`
              : "No upcoming exams"}
          </p>
        </div>
      </section>

      {/* Main Content 2-Column Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column */}
        <div className="space-y-6 lg:col-span-7">
          {/* Today's Study Schedule */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Today&apos;s Study Schedule
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {todayName} timetable · {todaySessions.length} planned sessions
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("timetable")}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap shrink-0"
              >
                Full timetable
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {todaySessions.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm font-medium text-slate-700">
                  No study sessions scheduled for {todayName}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Add classes or self-study blocks in your timetable.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate("timetable")}
                  className="mt-4 rounded-lg bg-[#EFF6FF] px-3.5 py-2 text-xs font-medium text-[#1D4ED8] hover:bg-blue-100"
                >
                  Plan today&apos;s blocks
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {todaySessions.map((slot) => {
                  const subject = subjectMap.get(slot.subjectId);
                  return (
                    <div
                      key={slot.id}
                      className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-start gap-4 min-w-0">
                        <div className="w-[96px] shrink-0 font-mono text-xs text-slate-500 tabular-nums pt-0.5">
                          <div className="font-semibold text-slate-900">
                            {formatTime12h(slot.startTime)}
                          </div>
                          <div>{formatTime12h(slot.endTime)}</div>
                        </div>
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-semibold text-slate-900">
                            {subject?.name ?? "Study Session"}
                          </h3>
                          <p className="mt-0.5 text-sm text-slate-600">{slot.topic}</p>
                          <p className="mt-1 text-xs text-slate-500">
                            {subject?.code ?? "CSE"} · {slot.sessionType} · {slot.location}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0 sm:text-right">
                        {getDurationMinutes(slot.startTime, slot.endTime)} min
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Weekly Study Hours Chart */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between gap-4 pb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Weekly Study Hours</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Planned vs. completed study time across this week
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("progress")}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap shrink-0"
              >
                View analytics
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={state.weeklyHours} barGap={6}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis
                    dataKey="day"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#64748B", fontSize: 12 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#64748B", fontSize: 12 }}
                    unit="h"
                    width={36}
                  />
                  <Tooltip
                    cursor={{ fill: "#F1F5F9" }}
                    contentStyle={{
                      backgroundColor: "#FFFFFF",
                      border: "1px solid #E2E8F0",
                      borderRadius: "10px",
                      fontSize: "12px",
                    }}
                  />
                  <Bar
                    dataKey="planned"
                    name="Planned (hrs)"
                    fill="#BFDBFE"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={26}
                  />
                  <Bar
                    dataKey="actual"
                    name="Completed (hrs)"
                    fill="#1D4ED8"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={26}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>

        {/* Right Column */}
        <div className="space-y-6 lg:col-span-5">
          {/* Task Progress Donut */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Tasks Overview</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Completed vs. pending assignments
                </p>
              </div>
              <span className="font-mono text-sm font-semibold text-[#1D4ED8] tabular-nums">
                {completionRate}%
              </span>
            </div>

            <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row">
              <div className="h-[150px] w-[150px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={taskChartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={68}
                      strokeWidth={0}
                    >
                      {taskChartData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        border: "1px solid #E2E8F0",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="w-full space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <span className="text-sm text-slate-600">Completed</span>
                  <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {completedTasks.length} tasks
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <span className="text-sm text-slate-600">Pending</span>
                  <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {pendingTasks.length} tasks
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600">Total active</span>
                  <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {state.tasks.length} tasks
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Priority Tasks Checklist */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <h2 className="text-base font-semibold text-slate-900">Next Tasks Due</h2>
              <button
                type="button"
                onClick={() => onNavigate("tasks")}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap shrink-0"
              >
                All tasks
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            {priorityTasks.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                All tasks are completed. Great work!
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {priorityTasks.map((task) => {
                  const subject = subjectMap.get(task.subjectId);
                  const days = getDaysRemaining(task.dueDate);
                  return (
                    <div key={task.id} className="flex items-start gap-3 py-3.5">
                      <button
                        type="button"
                        onClick={() => onToggleTask(task.id)}
                        aria-label={`Mark "${task.title}" complete`}
                        className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-slate-300 text-transparent transition-colors hover:border-[#1D4ED8] hover:bg-blue-50"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-900">{task.title}</p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {subject?.code ?? "CSE"} · {task.priority} priority ·{" "}
                          <span
                            className={`font-mono tabular-nums ${
                              days <= 1 ? "text-rose-600 font-medium" : "text-slate-500"
                            }`}
                          >
                            {formatCountdownLabel(days)}
                          </span>
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Upcoming Reminders */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <h2 className="text-base font-semibold text-slate-900">Upcoming Reminders</h2>
              <button
                type="button"
                onClick={() => onNavigate("reminders")}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap shrink-0"
              >
                See all
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {reminders.map((rem) => (
                <div key={rem.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">{rem.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {rem.kind} · {rem.subject} · {rem.detail}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 font-mono text-xs font-medium tabular-nums ${
                      rem.days <= 2
                        ? "text-rose-600"
                        : rem.days <= 7
                        ? "text-amber-700"
                        : "text-[#1D4ED8]"
                    }`}
                  >
                    {formatCountdownLabel(rem.days)}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
