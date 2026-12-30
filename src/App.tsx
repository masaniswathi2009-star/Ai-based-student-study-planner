import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Menu, Plus } from "lucide-react";
import type {
  AIStudySuggestion,
  ExamItem,
  NavView,
  PlannerState,
  PriorityLevel,
  StudyTask,
  Subject,
  TaskType,
  TimetableSlot,
} from "./types";
import { createInitialPlannerState } from "./data/sampleData";
import { generateId, getDaysRemaining, getTodayISO } from "./utils/date";
import { Sidebar } from "./components/Sidebar";
import { DashboardView } from "./components/DashboardView";
import { SubjectsView } from "./components/SubjectsView";
import { TimetableView } from "./components/TimetableView";
import { TasksView } from "./components/TasksView";
import { ExamsView } from "./components/ExamsView";
import { ProgressView } from "./components/ProgressView";
import { RemindersView } from "./components/RemindersView";
import { AISuggestionsView } from "./components/AISuggestionsView";
import { Modal } from "./components/Modal";

const STORAGE_KEY = "planwise-student-planner-v1";
const SUGGESTION_KEY = "planwise-ai-suggestion-v1";

const VIEW_LABELS: Record<NavView, string> = {
  dashboard: "Dashboard",
  subjects: "Subjects",
  timetable: "Timetable & Calendar",
  tasks: "Tasks & Assignments",
  exams: "Exam Prep",
  progress: "Progress Tracking",
  reminders: "Reminders",
  "ai-suggestions": "AI Study Tips",
};

function loadInitialState(): PlannerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PlannerState;
      if (parsed && Array.isArray(parsed.subjects) && Array.isArray(parsed.tasks)) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors and return fresh demo state
  }
  return createInitialPlannerState();
}

function loadSavedSuggestion(): AIStudySuggestion | null {
  try {
    const raw = localStorage.getItem(SUGGESTION_KEY);
    return raw ? (JSON.parse(raw) as AIStudySuggestion) : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [state, setState] = useState<PlannerState>(loadInitialState);
  const [activeView, setActiveView] = useState<NavView>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickTaskOpen, setQuickTaskOpen] = useState(false);
  const [lastSuggestion, setLastSuggestion] = useState<AIStudySuggestion | null>(
    loadSavedSuggestion
  );

  const [quickTaskForm, setQuickTaskForm] = useState({
    title: "",
    subjectId: state.subjects[0]?.id ?? "",
    type: "Assignment" as TaskType,
    priority: "Medium" as PriorityLevel,
    dueDate: getTodayISO(),
    estimatedMinutes: 60,
    notes: "",
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  const handleSaveSuggestion = (suggestion: AIStudySuggestion) => {
    setLastSuggestion(suggestion);
    try {
      localStorage.setItem(SUGGESTION_KEY, JSON.stringify(suggestion));
    } catch {
      // ignore quota errors
    }
  };

  const pendingTaskCount = useMemo(
    () => state.tasks.filter((t) => !t.completed).length,
    [state.tasks]
  );

  const urgentReminderCount = useMemo(() => {
    const urgentTasks = state.tasks.filter(
      (t) => !t.completed && getDaysRemaining(t.dueDate) <= 7
    ).length;
    const urgentExams = state.exams.filter(
      (e) => getDaysRemaining(e.examDate) >= 0 && getDaysRemaining(e.examDate) <= 14
    ).length;
    return urgentTasks + urgentExams;
  }, [state.tasks, state.exams]);

  // Subject handlers
  const handleAddSubject = (subject: Subject) => {
    setState((prev) => ({ ...prev, subjects: [...prev.subjects, subject] }));
  };

  const handleUpdateSubject = (subject: Subject) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) => (s.id === subject.id ? subject : s)),
    }));
  };

  const handleDeleteSubject = (subjectId: string) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.filter((s) => s.id !== subjectId),
      timetable: prev.timetable.filter((t) => t.subjectId !== subjectId),
      tasks: prev.tasks.filter((t) => t.subjectId !== subjectId),
      exams: prev.exams.filter((e) => e.subjectId !== subjectId),
    }));
  };

  // Timetable handlers
  const handleAddSlot = (slot: TimetableSlot) => {
    setState((prev) => ({ ...prev, timetable: [...prev.timetable, slot] }));
  };

  const handleUpdateSlot = (slot: TimetableSlot) => {
    setState((prev) => ({
      ...prev,
      timetable: prev.timetable.map((s) => (s.id === slot.id ? slot : s)),
    }));
  };

  const handleDeleteSlot = (slotId: string) => {
    setState((prev) => ({
      ...prev,
      timetable: prev.timetable.filter((s) => s.id !== slotId),
    }));
  };

  // Task handlers
  const handleAddTask = (task: StudyTask) => {
    setState((prev) => ({ ...prev, tasks: [task, ...prev.tasks] }));
  };

  const handleUpdateTask = (task: StudyTask) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === task.id ? task : t)),
    }));
  };

  const handleDeleteTask = (taskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
    }));
  };

  const handleToggleTask = (taskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t)),
    }));
  };

  // Exam handlers
  const handleAddExam = (exam: ExamItem) => {
    setState((prev) => ({ ...prev, exams: [...prev.exams, exam] }));
  };

  const handleUpdateExam = (exam: ExamItem) => {
    setState((prev) => ({
      ...prev,
      exams: prev.exams.map((e) => (e.id === exam.id ? exam : e)),
    }));
  };

  const handleDeleteExam = (examId: string) => {
    setState((prev) => ({
      ...prev,
      exams: prev.exams.filter((e) => e.id !== examId),
    }));
  };

  // Weekly hours logger
  const handleUpdateWeeklyHour = (day: string, actual: number) => {
    setState((prev) => ({
      ...prev,
      weeklyHours: prev.weeklyHours.map((entry) =>
        entry.day === day ? { ...entry, actual } : entry
      ),
    }));
  };

  const handleResetDemo = () => {
    const fresh = createInitialPlannerState();
    setState(fresh);
    setLastSuggestion(null);
    try {
      localStorage.removeItem(SUGGESTION_KEY);
    } catch {
      // ignore
    }
  };

  const openQuickAddTask = () => {
    setQuickTaskForm({
      title: "",
      subjectId: state.subjects[0]?.id ?? "",
      type: "Assignment",
      priority: "Medium",
      dueDate: getTodayISO(),
      estimatedMinutes: 60,
      notes: "",
    });
    setQuickTaskOpen(true);
  };

  const handleQuickTaskSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!quickTaskForm.title.trim()) return;
    handleAddTask({
      id: generateId("task"),
      title: quickTaskForm.title.trim(),
      subjectId: quickTaskForm.subjectId || state.subjects[0]?.id || "",
      type: quickTaskForm.type,
      priority: quickTaskForm.priority,
      dueDate: quickTaskForm.dueDate,
      estimatedMinutes: Math.max(10, Number(quickTaskForm.estimatedMinutes) || 60),
      completed: false,
      notes: quickTaskForm.notes.trim(),
    });
    setQuickTaskOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F4F7FC] text-[#0F172A]">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        profile={state.profile}
        pendingTaskCount={pendingTaskCount}
        urgentReminderCount={urgentReminderCount}
        onResetDemo={handleResetDemo}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="lg:pl-[252px] flex min-h-screen flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-400 whitespace-nowrap">PlanWise</span>
              <span className="hidden sm:inline text-slate-300">/</span>
              <span className="truncate font-semibold text-slate-900">
                {VIEW_LABELS[activeView]}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={openQuickAddTask}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            Quick add task
          </button>
        </header>

        {/* Main Viewport */}
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {activeView === "dashboard" && (
            <DashboardView
              state={state}
              onNavigate={setActiveView}
              onToggleTask={handleToggleTask}
              onOpenAddTask={openQuickAddTask}
            />
          )}
          {activeView === "subjects" && (
            <SubjectsView
              subjects={state.subjects}
              tasks={state.tasks}
              onAddSubject={handleAddSubject}
              onUpdateSubject={handleUpdateSubject}
              onDeleteSubject={handleDeleteSubject}
            />
          )}
          {activeView === "timetable" && (
            <TimetableView
              subjects={state.subjects}
              timetable={state.timetable}
              tasks={state.tasks}
              exams={state.exams}
              onAddSlot={handleAddSlot}
              onUpdateSlot={handleUpdateSlot}
              onDeleteSlot={handleDeleteSlot}
            />
          )}
          {activeView === "tasks" && (
            <TasksView
              subjects={state.subjects}
              tasks={state.tasks}
              onAddTask={handleAddTask}
              onUpdateTask={handleUpdateTask}
              onDeleteTask={handleDeleteTask}
              onToggleTask={handleToggleTask}
            />
          )}
          {activeView === "exams" && (
            <ExamsView
              subjects={state.subjects}
              exams={state.exams}
              onAddExam={handleAddExam}
              onUpdateExam={handleUpdateExam}
              onDeleteExam={handleDeleteExam}
            />
          )}
          {activeView === "progress" && (
            <ProgressView state={state} onUpdateWeeklyHour={handleUpdateWeeklyHour} />
          )}
          {activeView === "reminders" && (
            <RemindersView
              subjects={state.subjects}
              tasks={state.tasks}
              exams={state.exams}
              onToggleTask={handleToggleTask}
              onNavigate={setActiveView}
            />
          )}
          {activeView === "ai-suggestions" && (
            <AISuggestionsView
              state={state}
              lastSuggestion={lastSuggestion}
              onSaveSuggestion={handleSaveSuggestion}
            />
          )}
        </main>
      </div>

      {/* Global Quick Add Task Modal */}
      <Modal
        open={quickTaskOpen}
        title="Add Task or Assignment"
        subtitle="Quickly log homework, lab records, or revision tasks from anywhere."
        onClose={() => setQuickTaskOpen(false)}
      >
        <form onSubmit={handleQuickTaskSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700">Task title</label>
            <input
              type="text"
              required
              placeholder="e.g., Revise deadlock avoidance examples"
              value={quickTaskForm.title}
              onChange={(e) => setQuickTaskForm({ ...quickTaskForm, title: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Subject</label>
              <select
                value={quickTaskForm.subjectId}
                onChange={(e) => setQuickTaskForm({ ...quickTaskForm, subjectId: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              >
                {state.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Type</label>
              <select
                value={quickTaskForm.type}
                onChange={(e) =>
                  setQuickTaskForm({ ...quickTaskForm, type: e.target.value as TaskType })
                }
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              >
                {(["Assignment", "Homework", "Lab Record", "Project", "Revision"] as TaskType[]).map(
                  (t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  )
                )}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">Priority</label>
              <select
                value={quickTaskForm.priority}
                onChange={(e) =>
                  setQuickTaskForm({
                    ...quickTaskForm,
                    priority: e.target.value as PriorityLevel,
                  })
                }
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              >
                {(["High", "Medium", "Low"] as PriorityLevel[]).map((p) => (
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
                value={quickTaskForm.dueDate}
                onChange={(e) => setQuickTaskForm({ ...quickTaskForm, dueDate: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Est. minutes</label>
              <input
                type="number"
                min={10}
                max={600}
                value={quickTaskForm.estimatedMinutes}
                onChange={(e) =>
                  setQuickTaskForm({
                    ...quickTaskForm,
                    estimatedMinutes: Number(e.target.value),
                  })
                }
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Notes</label>
            <textarea
              rows={2}
              placeholder="Optional submission details or chapters..."
              value={quickTaskForm.notes}
              onChange={(e) => setQuickTaskForm({ ...quickTaskForm, notes: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setQuickTaskOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E40AF]"
            >
              Add task
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
