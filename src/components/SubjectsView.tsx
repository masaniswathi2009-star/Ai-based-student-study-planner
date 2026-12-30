import { useState, type FormEvent } from "react";
import { BookOpen, Minus, Pencil, Plus, Trash2 } from "lucide-react";
import type { Subject, StudyTask } from "../types";
import { SUBJECT_COLORS } from "../data/sampleData";
import { generateId } from "../utils/date";
import { Modal } from "./Modal";

interface SubjectsViewProps {
  subjects: Subject[];
  tasks: StudyTask[];
  onAddSubject: (subject: Subject) => void;
  onUpdateSubject: (subject: Subject) => void;
  onDeleteSubject: (subjectId: string) => void;
}

const emptyForm = {
  code: "",
  name: "",
  instructor: "",
  credits: 3,
  targetWeeklyHours: 5,
  completedModules: 0,
  totalModules: 6,
  room: "",
  color: SUBJECT_COLORS[0],
  notes: "",
};

export function SubjectsView({
  subjects,
  tasks,
  onAddSubject,
  onUpdateSubject,
  onDeleteSubject,
}: SubjectsViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Subject | null>(null);
  const [form, setForm] = useState(emptyForm);

  const openAdd = () => {
    setEditing(null);
    setForm({
      ...emptyForm,
      color: SUBJECT_COLORS[subjects.length % SUBJECT_COLORS.length],
    });
    setModalOpen(true);
  };

  const openEdit = (subject: Subject) => {
    setEditing(subject);
    setForm({
      code: subject.code,
      name: subject.name,
      instructor: subject.instructor,
      credits: subject.credits,
      targetWeeklyHours: subject.targetWeeklyHours,
      completedModules: subject.completedModules,
      totalModules: subject.totalModules,
      room: subject.room,
      color: subject.color,
      notes: subject.notes,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const total = Math.max(1, Number(form.totalModules) || 1);
    const completed = Math.max(0, Math.min(total, Number(form.completedModules) || 0));

    const payload: Subject = {
      id: editing ? editing.id : generateId("sub"),
      code: form.code.trim().toUpperCase() || "CSE",
      name: form.name.trim(),
      instructor: form.instructor.trim() || "Faculty Member",
      credits: Math.max(1, Math.min(10, Number(form.credits) || 3)),
      targetWeeklyHours: Math.max(1, Math.min(30, Number(form.targetWeeklyHours) || 4)),
      completedModules: completed,
      totalModules: total,
      room: form.room.trim() || "Lecture Hall",
      color: form.color,
      notes: form.notes.trim(),
    };

    if (editing) {
      onUpdateSubject(payload);
    } else {
      onAddSubject(payload);
    }
    setModalOpen(false);
  };

  const adjustModules = (subject: Subject, delta: number) => {
    const next = Math.max(0, Math.min(subject.totalModules, subject.completedModules + delta));
    if (next !== subject.completedModules) {
      onUpdateSubject({ ...subject, completedModules: next });
    }
  };

  const totalCredits = subjects.reduce((acc, s) => acc + s.credits, 0);
  const totalWeeklyHours = subjects.reduce((acc, s) => acc + s.targetWeeklyHours, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Subject Management
          </h1>
          <p className="mt-1 text-sm text-slate-600 tabular-nums">
            {subjects.length} active subjects · {totalCredits} total credits · {totalWeeklyHours}{" "}
            target study hrs/week
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          Add subject
        </button>
      </div>

      {subjects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center px-6">
          <BookOpen className="mx-auto h-10 w-10 text-blue-300" />
          <h2 className="mt-4 text-base font-semibold text-slate-900">No subjects added yet</h2>
          <p className="mt-1 text-sm text-slate-500">
            Start by adding your current semester courses to plan timetables and exams.
          </p>
          <button
            type="button"
            onClick={openAdd}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1E40AF]"
          >
            <Plus className="h-4 w-4" />
            Add your first subject
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {subjects.map((subject) => {
            const percent = Math.round((subject.completedModules / subject.totalModules) * 100);
            const subjectTasks = tasks.filter((t) => t.subjectId === subject.id);
            const pendingCount = subjectTasks.filter((t) => !t.completed).length;

            return (
              <article
                key={subject.id}
                className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 transition-colors hover:border-blue-200"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p
                      className="font-mono text-xs font-semibold tracking-tight"
                      style={{ color: subject.color }}
                    >
                      {subject.code}
                    </p>
                    <h2 className="mt-1 text-base font-semibold text-slate-900 leading-snug">
                      {subject.name}
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      {subject.instructor} · {subject.room}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(subject)}
                      aria-label={`Edit ${subject.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSubject(subject.id)}
                      aria-label={`Delete ${subject.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {subject.notes && (
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">{subject.notes}</p>
                )}

                {/* Progress bar */}
                <div className="mt-5 pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">Syllabus progress</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {subject.completedModules}/{subject.totalModules} units · {percent}%
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${percent}%`, backgroundColor: subject.color }}
                    />
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500 tabular-nums">
                      {subject.credits} credits · {subject.targetWeeklyHours}h/wk · {pendingCount}{" "}
                      pending
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => adjustModules(subject, -1)}
                        disabled={subject.completedModules <= 0}
                        aria-label={`Decrease completed units for ${subject.name}`}
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustModules(subject, 1)}
                        disabled={subject.completedModules >= subject.totalModules}
                        aria-label={`Increase completed units for ${subject.name}`}
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editing ? "Edit Subject" : "Add New Subject"}
        subtitle="Track course details, credits, and weekly study targets."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">Course code</label>
              <input
                type="text"
                required
                placeholder="CS306"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">Subject name</label>
              <input
                type="text"
                required
                placeholder="Compiler Design"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Instructor</label>
              <input
                type="text"
                placeholder="Dr. R. Subramanian"
                value={form.instructor}
                onChange={(e) => setForm({ ...form, instructor: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Classroom / Lab</label>
              <input
                type="text"
                placeholder="Block A · 205"
                value={form.room}
                onChange={(e) => setForm({ ...form, room: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-medium text-slate-700">Credits</label>
              <input
                type="number"
                min={1}
                max={10}
                value={form.credits}
                onChange={(e) => setForm({ ...form, credits: Number(e.target.value) })}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Hrs / week</label>
              <input
                type="number"
                min={1}
                max={30}
                value={form.targetWeeklyHours}
                onChange={(e) => setForm({ ...form, targetWeeklyHours: Number(e.target.value) })}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Done units</label>
              <input
                type="number"
                min={0}
                max={20}
                value={form.completedModules}
                onChange={(e) => setForm({ ...form, completedModules: Number(e.target.value) })}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Total units</label>
              <input
                type="number"
                min={1}
                max={20}
                value={form.totalModules}
                onChange={(e) => setForm({ ...form, totalModules: Number(e.target.value) })}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Focus notes</label>
            <textarea
              rows={2}
              placeholder="Key chapters, formulas, or lab requirements..."
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700">Accent shade</span>
            <div className="mt-2 flex items-center gap-2.5">
              {SUBJECT_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setForm({ ...form, color: hex })}
                  aria-label={`Select color ${hex}`}
                  className={`h-7 w-7 rounded-full border-2 transition-transform ${
                    form.color === hex ? "scale-110 border-slate-900" : "border-transparent"
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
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
              {editing ? "Save changes" : "Add subject"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
