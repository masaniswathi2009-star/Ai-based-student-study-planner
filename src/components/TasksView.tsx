import { useMemo, useState, type FormEvent } from "react";
import { Check, Pencil, Plus, Search, Trash2 } from "lucide-react";
import type { PriorityLevel, StudyTask, Subject, TaskType } from "../types";
import {
  formatCountdownLabel,
  formatDisplayDate,
  generateId,
  getDaysRemaining,
  getTodayISO,
} from "../utils/date";
import { Modal } from "./Modal";

interface TasksViewProps {
  subjects: Subject[];
  tasks: StudyTask[];
  onAddTask: (task: StudyTask) => void;
  onUpdateTask: (task: StudyTask) => void;
  onDeleteTask: (taskId: string) => void;
  onToggleTask: (taskId: string) => void;
  openAddSignal?: number;
}

const TASK_TYPES: TaskType[] = ["Assignment", "Homework", "Lab Record", "Project", "Revision"];
const PRIORITIES: PriorityLevel[] = ["High", "Medium", "Low"];

export function TasksView({
  subjects,
  tasks,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onToggleTask,
}: TasksViewProps) {
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "completed">("all");
  const [subjectFilter, setSubjectFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [query, setQuery] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StudyTask | null>(null);
  const [form, setForm] = useState({
    title: "",
    subjectId: subjects[0]?.id ?? "",
    type: "Assignment" as TaskType,
    priority: "Medium" as PriorityLevel,
    dueDate: getTodayISO(),
    estimatedMinutes: 60,
    notes: "",
  });

  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      title: "",
      subjectId: subjects[0]?.id ?? "",
      type: "Assignment",
      priority: "Medium",
      dueDate: getTodayISO(),
      estimatedMinutes: 60,
      notes: "",
    });
    setModalOpen(true);
  };

  const openEdit = (task: StudyTask) => {
    setEditing(task);
    setForm({
      title: task.title,
      subjectId: task.subjectId,
      type: task.type,
      priority: task.priority,
      dueDate: task.dueDate,
      estimatedMinutes: task.estimatedMinutes,
      notes: task.notes,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const payload: StudyTask = {
      id: editing ? editing.id : generateId("task"),
      title: form.title.trim(),
      subjectId: form.subjectId || subjects[0]?.id || "",
      type: form.type,
      priority: form.priority,
      dueDate: form.dueDate,
      estimatedMinutes: Math.max(10, Number(form.estimatedMinutes) || 60),
      completed: editing ? editing.completed : false,
      notes: form.notes.trim(),
    };
    if (editing) {
      onUpdateTask(payload);
    } else {
      onAddTask(payload);
    }
    setModalOpen(false);
  };

  const filteredTasks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...tasks]
      .filter((t) => {
        if (statusFilter === "pending" && t.completed) return false;
        if (statusFilter === "completed" && !t.completed) return false;
        if (subjectFilter !== "all" && t.subjectId !== subjectFilter) return false;
        if (priorityFilter !== "all" && t.priority !== priorityFilter) return false;
        if (q) {
          const subjectName = subjectMap.get(t.subjectId)?.name.toLowerCase() ?? "";
          return (
            t.title.toLowerCase().includes(q) ||
            t.type.toLowerCase().includes(q) ||
            subjectName.includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
  }, [tasks, statusFilter, subjectFilter, priorityFilter, query, subjectMap]);

  const completedCount = tasks.filter((t) => t.completed).length;
  const pendingCount = tasks.length - completedCount;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Tasks & Assignments
          </h1>
          <p className="mt-1 text-sm text-slate-600 tabular-nums">
            {pendingCount} pending · {completedCount} completed · {tasks.length} total items
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          Add task
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            {(
              [
                { id: "all", label: `All (${tasks.length})` },
                { id: "pending", label: `Pending (${pendingCount})` },
                { id: "completed", label: `Done (${completedCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === tab.id
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by subject"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#1D4ED8] focus:outline-none"
          >
            <option value="all">All subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} · {s.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#1D4ED8] focus:outline-none"
          >
            <option value="all">All priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p} priority
              </option>
            ))}
          </select>
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search tasks..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
          />
        </div>
      </div>

      {/* Task List Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {filteredTasks.length === 0 ? (
          <div className="py-14 text-center px-6">
            <p className="text-sm font-medium text-slate-700">No matching tasks found</p>
            <p className="mt-1 text-xs text-slate-500">
              Try clearing your filters or add a new assignment.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="w-12 px-4 py-3 text-center">Done</th>
                  <th className="px-4 py-3">Task & Details</th>
                  <th className="px-4 py-3 whitespace-nowrap">Subject</th>
                  <th className="px-4 py-3 whitespace-nowrap">Priority</th>
                  <th className="px-4 py-3 whitespace-nowrap">Due Date</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTasks.map((task) => {
                  const subject = subjectMap.get(task.subjectId);
                  const days = getDaysRemaining(task.dueDate);
                  return (
                    <tr key={task.id} className="transition-colors hover:bg-slate-50/60">
                      <td className="px-4 py-3.5 text-center">
                        <button
                          type="button"
                          onClick={() => onToggleTask(task.id)}
                          aria-label={
                            task.completed
                              ? `Mark "${task.title}" pending`
                              : `Mark "${task.title}" completed`
                          }
                          className={`mx-auto flex h-5 w-5 items-center justify-center rounded-md border transition-colors ${
                            task.completed
                              ? "border-[#1D4ED8] bg-[#1D4ED8] text-white"
                              : "border-slate-300 bg-white text-transparent hover:border-[#1D4ED8]"
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      </td>
                      <td className="px-4 py-3.5">
                        <p
                          className={`text-sm font-medium ${
                            task.completed ? "text-slate-400 line-through" : "text-slate-900"
                          }`}
                        >
                          {task.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                          {task.type} · Est. {task.estimatedMinutes} min
                          {task.notes ? ` · ${task.notes}` : ""}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className="font-mono text-xs font-semibold"
                          style={{ color: subject?.color ?? "#1D4ED8" }}
                        >
                          {subject?.code ?? "CSE"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`text-xs font-medium ${
                            task.priority === "High"
                              ? "text-rose-600"
                              : task.priority === "Medium"
                              ? "text-amber-700"
                              : "text-slate-500"
                          }`}
                        >
                          {task.priority}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-mono text-xs text-slate-900 tabular-nums">
                          {formatDisplayDate(task.dueDate)}
                        </div>
                        {!task.completed && (
                          <div
                            className={`font-mono text-[11px] tabular-nums ${
                              days < 0
                                ? "text-rose-600 font-medium"
                                : days <= 2
                                ? "text-amber-700"
                                : "text-slate-500"
                            }`}
                          >
                            {formatCountdownLabel(days)}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(task)}
                            aria-label={`Edit ${task.title}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTask(task.id)}
                            aria-label={`Delete ${task.title}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        open={modalOpen}
        title={editing ? "Edit Task" : "Add Task or Assignment"}
        subtitle="Track assignments, homework, lab records, and exam revision work."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700">Task title</label>
            <input
              type="text"
              required
              placeholder="e.g., Implement Merge Sort & Quick Sort Lab"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Subject</label>
              <select
                value={form.subjectId}
                onChange={(e) => setForm({ ...form, subjectId: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Category</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as TaskType })}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              >
                {TASK_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as PriorityLevel })}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Due date</label>
              <input
                type="date"
                required
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Est. minutes</label>
              <input
                type="number"
                min={10}
                max={600}
                value={form.estimatedMinutes}
                onChange={(e) => setForm({ ...form, estimatedMinutes: Number(e.target.value) })}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Notes</label>
            <textarea
              rows={2}
              placeholder="Submission link, chapter numbers, or requirements..."
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E40AF]"
            >
              {editing ? "Save task" : "Add task"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
