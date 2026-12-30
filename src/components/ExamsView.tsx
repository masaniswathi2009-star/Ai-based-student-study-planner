import { useMemo, useState, type FormEvent } from "react";
import { Check, GraduationCap, Pencil, Plus, Trash2 } from "lucide-react";
import type { ExamItem, Subject } from "../types";
import {
  formatCountdownLabel,
  formatDisplayDate,
  generateId,
  getDaysRemaining,
  getTodayISO,
} from "../utils/date";
import { Modal } from "./Modal";

interface ExamsViewProps {
  subjects: Subject[];
  exams: ExamItem[];
  onAddExam: (exam: ExamItem) => void;
  onUpdateExam: (exam: ExamItem) => void;
  onDeleteExam: (examId: string) => void;
}

export function ExamsView({
  subjects,
  exams,
  onAddExam,
  onUpdateExam,
  onDeleteExam,
}: ExamsViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ExamItem | null>(null);
  const [newRevisionText, setNewRevisionText] = useState<Record<string, string>>({});

  const [form, setForm] = useState({
    subjectId: subjects[0]?.id ?? "",
    title: "Mid-Semester Examination",
    examDate: getTodayISO(),
    examTime: "09:30 AM",
    duration: "3 hrs",
    venue: "Exam Hall A",
    syllabusCovered: 50,
  });

  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const sortedExams = useMemo(
    () => [...exams].sort((a, b) => a.examDate.localeCompare(b.examDate)),
    [exams]
  );

  const openAdd = () => {
    setEditing(null);
    setForm({
      subjectId: subjects[0]?.id ?? "",
      title: "Mid-Semester Examination",
      examDate: getTodayISO(),
      examTime: "09:30 AM",
      duration: "3 hrs",
      venue: "Exam Hall A",
      syllabusCovered: 50,
    });
    setModalOpen(true);
  };

  const openEdit = (exam: ExamItem) => {
    setEditing(exam);
    setForm({
      subjectId: exam.subjectId,
      title: exam.title,
      examDate: exam.examDate,
      examTime: exam.examTime,
      duration: exam.duration,
      venue: exam.venue,
      syllabusCovered: exam.syllabusCovered,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.subjectId || !form.title.trim()) return;
    const payload: ExamItem = {
      id: editing ? editing.id : generateId("exam"),
      subjectId: form.subjectId,
      title: form.title.trim(),
      examDate: form.examDate,
      examTime: form.examTime.trim() || "09:30 AM",
      duration: form.duration.trim() || "3 hrs",
      venue: form.venue.trim() || "Exam Hall",
      syllabusCovered: Math.max(0, Math.min(100, Number(form.syllabusCovered) || 0)),
      revisions: editing ? editing.revisions : [],
    };
    if (editing) {
      onUpdateExam(payload);
    } else {
      onAddExam(payload);
    }
    setModalOpen(false);
  };

  const toggleRevision = (exam: ExamItem, revId: string) => {
    const nextRevs = exam.revisions.map((r) => (r.id === revId ? { ...r, done: !r.done } : r));
    const doneCount = nextRevs.filter((r) => r.done).length;
    const nextCoverage =
      nextRevs.length > 0 ? Math.round((doneCount / nextRevs.length) * 100) : exam.syllabusCovered;
    onUpdateExam({ ...exam, revisions: nextRevs, syllabusCovered: nextCoverage });
  };

  const addRevision = (exam: ExamItem) => {
    const topic = (newRevisionText[exam.id] ?? "").trim();
    if (!topic) return;
    const nextRevs = [
      ...exam.revisions,
      {
        id: generateId("rev"),
        topic,
        targetDate: exam.examDate,
        done: false,
      },
    ];
    onUpdateExam({ ...exam, revisions: nextRevs });
    setNewRevisionText((prev) => ({ ...prev, [exam.id]: "" }));
  };

  const removeRevision = (exam: ExamItem, revId: string) => {
    const nextRevs = exam.revisions.filter((r) => r.id !== revId);
    onUpdateExam({ ...exam, revisions: nextRevs });
  };

  const avgReadiness =
    exams.length > 0
      ? Math.round(exams.reduce((sum, e) => sum + e.syllabusCovered, 0) / exams.length)
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Exam Preparation
          </h1>
          <p className="mt-1 text-sm text-slate-600 tabular-nums">
            {exams.length} scheduled exams · {avgReadiness}% average syllabus readiness
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          Add exam
        </button>
      </div>

      {sortedExams.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center px-6">
          <GraduationCap className="mx-auto h-10 w-10 text-blue-300" />
          <h2 className="mt-4 text-base font-semibold text-slate-900">No exams scheduled</h2>
          <p className="mt-1 text-sm text-slate-500">
            Add your upcoming exam dates to organize revision checklists and countdowns.
          </p>
          <button
            type="button"
            onClick={openAdd}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1E40AF]"
          >
            <Plus className="h-4 w-4" />
            Add your first exam
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          {sortedExams.map((exam) => {
            const subject = subjectMap.get(exam.subjectId);
            const days = getDaysRemaining(exam.examDate);
            const completedRev = exam.revisions.filter((r) => r.done).length;

            return (
              <article
                key={exam.id}
                className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p
                      className="font-mono text-xs font-semibold"
                      style={{ color: subject?.color ?? "#1D4ED8" }}
                    >
                      {subject?.code ?? "EXAM"} · {exam.title}
                    </p>
                    <h2 className="mt-1 text-lg font-semibold text-slate-900">
                      {subject?.name ?? "Examination"}
                    </h2>
                    <p className="mt-1 text-xs text-slate-500 tabular-nums">
                      {formatDisplayDate(exam.examDate)} · {exam.examTime} ({exam.duration}) ·{" "}
                      {exam.venue}
                    </p>
                  </div>
                  <div className="flex items-start gap-2 shrink-0">
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums pt-1 ${
                        days <= 7 ? "text-rose-600" : "text-[#1D4ED8]"
                      }`}
                    >
                      {formatCountdownLabel(days)}
                    </span>
                    <button
                      type="button"
                      onClick={() => openEdit(exam)}
                      aria-label={`Edit ${subject?.name ?? "exam"}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteExam(exam.id)}
                      aria-label={`Delete ${subject?.name ?? "exam"}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Syllabus Readiness */}
                <div className="mt-5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">Syllabus readiness</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {exam.syllabusCovered}%
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${exam.syllabusCovered}%`,
                        backgroundColor: subject?.color ?? "#1D4ED8",
                      }}
                    />
                  </div>
                </div>

                {/* Revision Checklist */}
                <div className="mt-5 pt-4 border-t border-slate-100 flex-1 flex flex-col">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-slate-700">Revision checklist</h3>
                    <span className="font-mono text-xs text-slate-500 tabular-nums">
                      {completedRev}/{exam.revisions.length} completed
                    </span>
                  </div>

                  {exam.revisions.length > 0 ? (
                    <div className="mt-3 space-y-2 flex-1">
                      {exam.revisions.map((rev) => (
                        <div
                          key={rev.id}
                          className="flex items-center justify-between gap-2 py-1"
                        >
                          <button
                            type="button"
                            onClick={() => toggleRevision(exam, rev.id)}
                            className="flex items-center gap-2.5 text-left min-w-0 flex-1"
                          >
                            <span
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                                rev.done
                                  ? "border-[#1D4ED8] bg-[#1D4ED8] text-white"
                                  : "border-slate-300 bg-white text-transparent"
                              }`}
                            >
                              <Check className="h-3 w-3" />
                            </span>
                            <span
                              className={`truncate text-sm ${
                                rev.done ? "text-slate-400 line-through" : "text-slate-700"
                              }`}
                            >
                              {rev.topic}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => removeRevision(exam, rev.id)}
                            aria-label={`Remove ${rev.topic}`}
                            className="text-slate-300 hover:text-rose-500 p-1"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 text-xs text-slate-400">
                      Break this exam into revision topics below.
                    </p>
                  )}

                  <div className="mt-4 flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Add revision topic..."
                      value={newRevisionText[exam.id] ?? ""}
                      onChange={(e) =>
                        setNewRevisionText((prev) => ({ ...prev, [exam.id]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addRevision(exam);
                        }
                      }}
                      className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => addRevision(exam)}
                      className="rounded-lg bg-[#EFF6FF] px-3 py-1.5 text-xs font-medium text-[#1D4ED8] hover:bg-blue-100 whitespace-nowrap"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editing ? "Edit Examination" : "Schedule Examination"}
        subtitle="Add exam date, timing, venue, and current syllabus coverage."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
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
              <label className="block text-xs font-medium text-slate-700">Exam title</label>
              <input
                type="text"
                required
                placeholder="Mid-Semester Examination"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">Exam date</label>
              <input
                type="date"
                required
                value={form.examDate}
                onChange={(e) => setForm({ ...form, examDate: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Time</label>
              <input
                type="text"
                placeholder="09:30 AM"
                value={form.examTime}
                onChange={(e) => setForm({ ...form, examTime: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Duration</label>
              <input
                type="text"
                placeholder="3 hrs"
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Venue / Seat</label>
              <input
                type="text"
                placeholder="Exam Hall A · Seat 14"
                value={form.venue}
                onChange={(e) => setForm({ ...form, venue: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 tabular-nums">
                Syllabus covered ({form.syllabusCovered}%)
              </label>
              <input
                type="range"
                min={0}
                max={100}
                value={form.syllabusCovered}
                onChange={(e) => setForm({ ...form, syllabusCovered: Number(e.target.value) })}
                className="mt-3 w-full accent-[#1D4ED8]"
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
              {editing ? "Save exam" : "Schedule exam"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
