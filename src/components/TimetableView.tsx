import { useMemo, useState, type FormEvent } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import type {
  DayOfWeek,
  ExamItem,
  SessionType,
  StudyTask,
  Subject,
  TimetableSlot,
} from "../types";
import {
  buildMonthCalendar,
  DAYS_OF_WEEK,
  formatDisplayDate,
  formatTime12h,
  generateId,
  getCurrentDayOfWeek,
  getDurationMinutes,
  getTodayISO,
} from "../utils/date";
import { Modal } from "./Modal";

interface TimetableViewProps {
  subjects: Subject[];
  timetable: TimetableSlot[];
  tasks: StudyTask[];
  exams: ExamItem[];
  onAddSlot: (slot: TimetableSlot) => void;
  onUpdateSlot: (slot: TimetableSlot) => void;
  onDeleteSlot: (slotId: string) => void;
}

type TimetableMode = "daily" | "weekly" | "calendar";

const SESSION_TYPES: SessionType[] = ["Lecture", "Lab", "Self-Study", "Revision"];

export function TimetableView({
  subjects,
  timetable,
  tasks,
  exams,
  onAddSlot,
  onUpdateSlot,
  onDeleteSlot,
}: TimetableViewProps) {
  const [mode, setMode] = useState<TimetableMode>("weekly");
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(getCurrentDayOfWeek());
  const [calendarDate, setCalendarDate] = useState(() => new Date());
  const [selectedISO, setSelectedISO] = useState<string>(getTodayISO());

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TimetableSlot | null>(null);
  const [form, setForm] = useState({
    day: getCurrentDayOfWeek() as DayOfWeek,
    startTime: "09:00",
    endTime: "10:30",
    subjectId: subjects[0]?.id ?? "",
    topic: "",
    sessionType: "Self-Study" as SessionType,
    location: "Study Desk",
  });

  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const openAdd = (defaultDay?: DayOfWeek) => {
    setEditing(null);
    setForm({
      day: defaultDay ?? selectedDay,
      startTime: "09:00",
      endTime: "10:30",
      subjectId: subjects[0]?.id ?? "",
      topic: "",
      sessionType: "Self-Study",
      location: "Study Desk",
    });
    setModalOpen(true);
  };

  const openEdit = (slot: TimetableSlot) => {
    setEditing(slot);
    setForm({
      day: slot.day,
      startTime: slot.startTime,
      endTime: slot.endTime,
      subjectId: slot.subjectId,
      topic: slot.topic,
      sessionType: slot.sessionType,
      location: slot.location,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.subjectId || !form.topic.trim()) return;
    const payload: TimetableSlot = {
      id: editing ? editing.id : generateId("tt"),
      day: form.day,
      startTime: form.startTime,
      endTime: form.endTime,
      subjectId: form.subjectId,
      topic: form.topic.trim(),
      sessionType: form.sessionType,
      location: form.location.trim() || "Study Desk",
    };
    if (editing) {
      onUpdateSlot(payload);
    } else {
      onAddSlot(payload);
    }
    setModalOpen(false);
  };

  const daySessions = useMemo(
    () =>
      timetable
        .filter((s) => s.day === selectedDay)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [timetable, selectedDay]
  );

  const monthCells = useMemo(
    () => buildMonthCalendar(calendarDate.getFullYear(), calendarDate.getMonth()),
    [calendarDate]
  );

  const monthLabel = calendarDate.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const eventsByDate = useMemo(() => {
    const map = new Map<string, { tasks: StudyTask[]; exams: ExamItem[] }>();
    for (const task of tasks) {
      const entry = map.get(task.dueDate) ?? { tasks: [], exams: [] };
      entry.tasks.push(task);
      map.set(task.dueDate, entry);
    }
    for (const exam of exams) {
      const entry = map.get(exam.examDate) ?? { tasks: [], exams: [] };
      entry.exams.push(exam);
      map.set(exam.examDate, entry);
    }
    return map;
  }, [tasks, exams]);

  const selectedDayEvents = eventsByDate.get(selectedISO) ?? { tasks: [], exams: [] };

  const changeMonth = (delta: number) => {
    setCalendarDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Study Timetable & Calendar
          </h1>
          <p className="mt-1 text-sm text-slate-600 tabular-nums">
            {timetable.length} weekly study blocks across {subjects.length} subjects
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-1">
            {(
              [
                { id: "daily", label: "Daily" },
                { id: "weekly", label: "Weekly" },
                { id: "calendar", label: "Calendar" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  mode === tab.id
                    ? "bg-[#1D4ED8] text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => openAdd()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            Add session
          </button>
        </div>
      </div>

      {/* DAILY VIEW */}
      {mode === "daily" && (
        <div className="space-y-4">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {DAYS_OF_WEEK.map((day) => {
              const count = timetable.filter((s) => s.day === day).length;
              const active = selectedDay === day;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`rounded-xl border px-4 py-2.5 text-left transition-colors shrink-0 whitespace-nowrap ${
                    active
                      ? "border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]"
                      : "border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:text-slate-900"
                  }`}
                >
                  <div className="text-sm font-semibold">{day.slice(0, 3)}</div>
                  <div className="mt-0.5 font-mono text-xs opacity-80 tabular-nums">
                    {count} {count === 1 ? "slot" : "slots"}
                  </div>
                </button>
              );
            })}
          </div>

          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">{selectedDay} Schedule</h2>
                <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                  {daySessions.reduce(
                    (acc, s) => acc + getDurationMinutes(s.startTime, s.endTime),
                    0
                  )}{" "}
                  total minutes planned
                </p>
              </div>
              <button
                type="button"
                onClick={() => openAdd(selectedDay)}
                className="text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap"
              >
                + Add for {selectedDay.slice(0, 3)}
              </button>
            </div>

            {daySessions.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-sm font-medium text-slate-700">
                  No study sessions scheduled for {selectedDay}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Use this day for buffer revision or add a new study block.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {daySessions.map((slot) => {
                  const subject = subjectMap.get(slot.subjectId);
                  return (
                    <div
                      key={slot.id}
                      className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-start gap-4 min-w-0">
                        <div className="w-[104px] shrink-0 font-mono text-xs tabular-nums">
                          <p className="font-semibold text-slate-900">
                            {formatTime12h(slot.startTime)}
                          </p>
                          <p className="text-slate-500">{formatTime12h(slot.endTime)}</p>
                        </div>
                        <div className="min-w-0">
                          <p
                            className="font-mono text-xs font-semibold"
                            style={{ color: subject?.color ?? "#1D4ED8" }}
                          >
                            {subject?.code ?? "CSE"} · {slot.sessionType}
                          </p>
                          <h3 className="mt-0.5 text-sm font-semibold text-slate-900">
                            {subject?.name ?? "Study Block"} — {slot.topic}
                          </h3>
                          <p className="mt-1 flex items-center gap-3 text-xs text-slate-500">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5" />
                              {slot.location}
                            </span>
                            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                              <Clock className="h-3.5 w-3.5" />
                              {getDurationMinutes(slot.startTime, slot.endTime)} min
                            </span>
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEdit(slot)}
                          aria-label={`Edit ${slot.topic}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSlot(slot.id)}
                          aria-label={`Delete ${slot.topic}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* WEEKLY GRID VIEW */}
      {mode === "weekly" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {DAYS_OF_WEEK.map((day) => {
            const slots = timetable
              .filter((s) => s.day === day)
              .sort((a, b) => a.startTime.localeCompare(b.startTime));
            const isToday = day === getCurrentDayOfWeek();

            return (
              <section
                key={day}
                className={`flex flex-col rounded-2xl border bg-white p-4 ${
                  isToday ? "border-blue-300" : "border-slate-200"
                }`}
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      {day}
                      {isToday && (
                        <span className="ml-2 text-xs font-medium text-[#1D4ED8]">Today</span>
                      )}
                    </h2>
                    <p className="font-mono text-xs text-slate-400 tabular-nums">
                      {slots.length} {slots.length === 1 ? "session" : "sessions"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openAdd(day)}
                    aria-label={`Add session on ${day}`}
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-blue-50 hover:text-[#1D4ED8]"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                {slots.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-400">Open study day</p>
                ) : (
                  <div className="mt-3 space-y-2.5 flex-1">
                    {slots.map((slot) => {
                      const subject = subjectMap.get(slot.subjectId);
                      return (
                        <div
                          key={slot.id}
                          className="group rounded-xl bg-[#F8FAFF] px-3 py-2.5 transition-colors hover:bg-[#EFF6FF]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[11px] font-medium text-[#1D4ED8] tabular-nums">
                              {formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)}
                            </span>
                            <div className="flex items-center gap-0.5 opacity-70 group-hover:opacity-100">
                              <button
                                type="button"
                                onClick={() => openEdit(slot)}
                                aria-label={`Edit ${slot.topic}`}
                                className="rounded p-1 text-slate-400 hover:text-slate-700"
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteSlot(slot.id)}
                                aria-label={`Delete ${slot.topic}`}
                                className="rounded p-1 text-slate-400 hover:text-rose-600"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                          <p className="mt-1 text-xs font-semibold text-slate-900">
                            {subject?.code ?? "CSE"} · {subject?.name ?? "Study"}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-600 leading-snug">{slot.topic}</p>
                          <p className="mt-1 text-[11px] text-slate-400">
                            {slot.sessionType} · {slot.location}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* MONTHLY CALENDAR VIEW */}
      {mode === "calendar" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-8">
            <div className="flex items-center justify-between pb-4">
              <h2 className="text-base font-semibold text-slate-900">{monthLabel}</h2>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => changeMonth(-1)}
                  aria-label="Previous month"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const now = new Date();
                    setCalendarDate(now);
                    setSelectedISO(getTodayISO());
                  }}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => changeMonth(1)}
                  aria-label="Next month"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 border-b border-slate-100 pb-2 text-center text-xs font-medium text-slate-500">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>

            <div className="mt-2 grid grid-cols-7 gap-1">
              {monthCells.map((cell) => {
                const entry = eventsByDate.get(cell.iso);
                const hasExam = (entry?.exams.length ?? 0) > 0;
                const hasTask = (entry?.tasks.length ?? 0) > 0;
                const isSelected = cell.iso === selectedISO;

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => setSelectedISO(cell.iso)}
                    className={`flex min-h-[68px] flex-col items-start rounded-xl border p-2 text-left transition-colors ${
                      isSelected
                        ? "border-[#1D4ED8] bg-[#EFF6FF]"
                        : cell.isCurrentMonth
                        ? "border-transparent hover:bg-slate-50"
                        : "border-transparent opacity-40 hover:opacity-70"
                    }`}
                  >
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        cell.isToday
                          ? "flex h-6 w-6 items-center justify-center rounded-md bg-[#1D4ED8] font-semibold text-white"
                          : "font-medium text-slate-700"
                      }`}
                    >
                      {cell.dayNumber}
                    </span>
                    <div className="mt-auto space-y-0.5 w-full overflow-hidden">
                      {hasExam && (
                        <div className="truncate text-[10px] font-semibold text-rose-600">
                          {entry!.exams.length} exam{entry!.exams.length > 1 ? "s" : ""}
                        </div>
                      )}
                      {hasTask && (
                        <div className="truncate text-[10px] font-medium text-[#1D4ED8]">
                          {entry!.tasks.length} task{entry!.tasks.length > 1 ? "s" : ""}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-4">
            <h2 className="text-base font-semibold text-slate-900">
              {formatDisplayDate(selectedISO)}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Tasks and exams scheduled on this date
            </p>

            {selectedDayEvents.exams.length === 0 && selectedDayEvents.tasks.length === 0 ? (
              <p className="mt-8 text-sm text-slate-500">
                Nothing due on this date. Select a highlighted day to inspect assignments or exams.
              </p>
            ) : (
              <div className="mt-5 space-y-5">
                {selectedDayEvents.exams.length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold text-rose-600">Examinations</h3>
                    <div className="mt-2 divide-y divide-slate-100">
                      {selectedDayEvents.exams.map((exam) => (
                        <div key={exam.id} className="py-2.5">
                          <p className="text-sm font-semibold text-slate-900">
                            {subjectMap.get(exam.subjectId)?.name ?? "Exam"}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {exam.title} · {exam.examTime} · {exam.venue}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedDayEvents.tasks.length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold text-[#1D4ED8]">Tasks & Assignments</h3>
                    <div className="mt-2 divide-y divide-slate-100">
                      {selectedDayEvents.tasks.map((task) => (
                        <div key={task.id} className="py-2.5">
                          <p
                            className={`text-sm font-medium ${
                              task.completed ? "text-slate-400 line-through" : "text-slate-900"
                            }`}
                          >
                            {task.title}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {subjectMap.get(task.subjectId)?.code ?? "CSE"} · {task.type} ·{" "}
                            {task.priority} priority
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editing ? "Edit Study Session" : "Add Study Session"}
        subtitle="Schedule a lecture, lab, self-study, or revision block."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Day of week</label>
              <select
                value={form.day}
                onChange={(e) => setForm({ ...form, day: e.target.value as DayOfWeek })}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              >
                {DAYS_OF_WEEK.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Subject</label>
              <select
                required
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
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700">Start time</label>
              <input
                type="time"
                required
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">End time</label>
              <input
                type="time"
                required
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Topic / Activity</label>
            <input
              type="text"
              required
              placeholder="e.g., Practice Dijkstra's Shortest Path"
              value={form.topic}
              onChange={(e) => setForm({ ...form, topic: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Session type</label>
              <select
                value={form.sessionType}
                onChange={(e) => setForm({ ...form, sessionType: e.target.value as SessionType })}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              >
                {SESSION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Location</label>
              <input
                type="text"
                placeholder="Study Desk / Room 204"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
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
              {editing ? "Save session" : "Add session"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
