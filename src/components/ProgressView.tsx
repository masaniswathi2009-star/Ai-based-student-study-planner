import { useMemo } from "react";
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
  Legend,
} from "recharts";
import type { PlannerState } from "../types";

interface ProgressViewProps {
  state: PlannerState;
  onUpdateWeeklyHour: (day: string, actual: number) => void;
}

export function ProgressView({ state, onUpdateWeeklyHour }: ProgressViewProps) {
  const completedTasks = state.tasks.filter((t) => t.completed).length;
  const pendingTasks = state.tasks.length - completedTasks;
  const taskCompletionPct =
    state.tasks.length > 0 ? Math.round((completedTasks / state.tasks.length) * 100) : 0;

  const avgSyllabusPct =
    state.subjects.length > 0
      ? Math.round(
          state.subjects.reduce(
            (sum, s) => sum + (s.completedModules / Math.max(1, s.totalModules)) * 100,
            0
          ) / state.subjects.length
        )
      : 0;

  const totalPlannedHrs = state.weeklyHours.reduce((sum, d) => sum + d.planned, 0);
  const totalActualHrs = state.weeklyHours.reduce((sum, d) => sum + d.actual, 0);

  const pieData = [
    { name: "Completed", value: completedTasks, color: "#1D4ED8" },
    { name: "Pending", value: pendingTasks, color: "#DBEAFE" },
  ];

  const subjectChartData = useMemo(
    () =>
      state.subjects.map((s) => {
        const subjectTasks = state.tasks.filter((t) => t.subjectId === s.id);
        const done = subjectTasks.filter((t) => t.completed).length;
        const syllabusPct = Math.round((s.completedModules / Math.max(1, s.totalModules)) * 100);
        const taskPct = subjectTasks.length > 0 ? Math.round((done / subjectTasks.length) * 100) : 0;
        return {
          code: s.code,
          name: s.name,
          syllabus: syllabusPct,
          tasks: taskPct,
          doneTasks: done,
          totalTasks: subjectTasks.length,
          units: `${s.completedModules}/${s.totalModules}`,
        };
      }),
    [state.subjects, state.tasks]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Progress Tracking
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Visual breakdown of completed tasks, subject syllabus coverage, and weekly study hours.
        </p>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Task completion rate</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#1D4ED8] tabular-nums">
            {taskCompletionPct}%
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {completedTasks} completed · {pendingTasks} pending
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Average syllabus covered</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {avgSyllabusPct}%
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Across {state.subjects.length} active subjects
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Study hours this week</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {totalActualHrs.toFixed(1)}h
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            of {totalPlannedHrs.toFixed(1)}h planned target
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Revision items finished</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {state.exams.reduce((sum, e) => sum + e.revisions.filter((r) => r.done).length, 0)} /{" "}
            {state.exams.reduce((sum, e) => sum + e.revisions.length, 0)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Across {state.exams.length} upcoming exams</p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Completed vs Pending */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <h2 className="text-base font-semibold text-slate-900">Completed vs. Pending Tasks</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Current assignment and study task distribution
          </p>
          <div className="mt-4 h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="48%"
                  innerRadius={62}
                  outerRadius={92}
                  strokeWidth={0}
                >
                  {pieData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    border: "1px solid #E2E8F0",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: "12px" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Subject Progress Bar Chart */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <h2 className="text-base font-semibold text-slate-900">Subject-wise Progress</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Syllabus unit completion compared to finished subject tasks (%)
          </p>
          <div className="mt-4 h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectChartData} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis
                  dataKey="code"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748B", fontSize: 12 }}
                />
                <YAxis
                  domain={[0, 100]}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748B", fontSize: 12 }}
                  unit="%"
                  width={42}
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
                <Legend iconType="circle" wrapperStyle={{ fontSize: "12px" }} />
                <Bar
                  dataKey="syllabus"
                  name="Syllabus %"
                  fill="#1D4ED8"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={28}
                />
                <Bar
                  dataKey="tasks"
                  name="Tasks Done %"
                  fill="#60A5FA"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Weekly Hours Logger + Subject Table */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <h2 className="text-base font-semibold text-slate-900">Log Weekly Study Hours</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Update actual hours studied each day to keep dashboard charts current
          </p>
          <div className="mt-4 divide-y divide-slate-100">
            {state.weeklyHours.map((entry) => (
              <div key={entry.day} className="flex items-center justify-between gap-4 py-2.5">
                <div className="w-12 text-sm font-medium text-slate-900">{entry.day}</div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  step={0.5}
                  value={entry.actual}
                  onChange={(e) => onUpdateWeeklyHour(entry.day, Number(e.target.value))}
                  aria-label={`Actual study hours for ${entry.day}`}
                  className="flex-1 accent-[#1D4ED8]"
                />
                <span className="w-20 text-right font-mono text-xs text-slate-700 tabular-nums">
                  {entry.actual.toFixed(1)} / {entry.planned.toFixed(1)}h
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white lg:col-span-7">
          <div className="border-b border-slate-100 p-6 pb-4">
            <h2 className="text-base font-semibold text-slate-900">Course Breakdown</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Detailed syllabus and assignment status by subject
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="px-6 py-3">Subject</th>
                  <th className="px-4 py-3 text-right">Units</th>
                  <th className="px-4 py-3 text-right">Syllabus</th>
                  <th className="px-6 py-3 text-right">Tasks Done</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {subjectChartData.map((row) => (
                  <tr key={row.code} className="hover:bg-slate-50/50">
                    <td className="px-6 py-3">
                      <div className="text-sm font-medium text-slate-900">{row.name}</div>
                      <div className="font-mono text-xs text-slate-500">{row.code}</div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {row.units}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-[#1D4ED8] tabular-nums">
                      {row.syllabus}%
                    </td>
                    <td className="px-6 py-3 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {row.doneTasks}/{row.totalTasks}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
