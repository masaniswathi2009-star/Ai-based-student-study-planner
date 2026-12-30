import { useMemo, useState } from "react";
import { AlertCircle, Check, Clock, RefreshCw, Sparkles } from "lucide-react";
import type { AIStudySuggestion, PlannerState } from "../types";
import { STUDY_BANNER_URL } from "../data/sampleData";

interface AISuggestionsViewProps {
  state: PlannerState;
  lastSuggestion: AIStudySuggestion | null;
  onSaveSuggestion: (suggestion: AIStudySuggestion) => void;
}

const FOCUS_MODES = [
  "Balanced Routine",
  "Exam Preparation",
  "Assignment Sprint",
  "Concept Mastery",
] as const;

export function AISuggestionsView({
  state,
  lastSuggestion,
  onSaveSuggestion,
}: AISuggestionsViewProps) {
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>(() =>
    state.subjects.slice(0, 3).map((s) => s.id)
  );
  const [focusMode, setFocusMode] = useState<string>(FOCUS_MODES[0]);
  const [customGoal, setCustomGoal] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bannerFailed, setBannerFailed] = useState(false);

  const subjectMap = useMemo(
    () => new Map(state.subjects.map((s) => [s.id, s])),
    [state.subjects]
  );

  const toggleSubject = (id: string) => {
    setSelectedSubjectIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectAllSubjects = () => {
    setSelectedSubjectIds(state.subjects.map((s) => s.id));
  };

  const clearSubjects = () => {
    setSelectedSubjectIds([]);
  };

  const handleGenerate = async () => {
    if (selectedSubjectIds.length === 0) {
      setError("Please select at least one subject to receive tailored study suggestions.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const selectedSubjects = state.subjects
        .filter((s) => selectedSubjectIds.includes(s.id))
        .map((s) => ({
          code: s.code,
          name: s.name,
          progress: Math.round((s.completedModules / Math.max(1, s.totalModules)) * 100),
          weeklyHours: s.targetWeeklyHours,
        }));

      const relevantTasks = state.tasks
        .filter((t) => selectedSubjectIds.includes(t.subjectId))
        .map((t) => ({
          title: t.title,
          subjectName: subjectMap.get(t.subjectId)?.name ?? "Course",
          dueDate: t.dueDate,
          priority: t.priority,
          type: t.type,
          completed: t.completed,
        }));

      const relevantExams = state.exams
        .filter((e) => selectedSubjectIds.includes(e.subjectId))
        .map((e) => ({
          subjectName: subjectMap.get(e.subjectId)?.name ?? "Course",
          title: e.title,
          examDate: e.examDate,
          syllabusCovered: e.syllabusCovered,
        }));

      const response = await fetch("/api/ai/suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentName: state.profile.name,
          semester: `${state.profile.program}, ${state.profile.semester}`,
          focusMode,
          customGoal: customGoal.trim(),
          subjects: selectedSubjects,
          tasks: relevantTasks,
          exams: relevantExams,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data?.error || "Unable to generate study suggestions right now.");
        return;
      }

      if (!data?.suggestion) {
        setError("Received an unexpected response format from the study advisor.");
        return;
      }

      onSaveSuggestion({
        ...data.suggestion,
        generatedAt: new Date().toLocaleString("en-US", {
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
        }),
      });
    } catch {
      setError("Could not reach the study advisor server. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-blue-100 bg-white">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="p-6 sm:p-8 lg:col-span-8">
            <p className="text-xs font-semibold text-[#1D4ED8]">Personalized Study Advisor</p>
            <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              AI Study Suggestions
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
              Select the subjects you want to prioritize. PlanWise analyzes your pending tasks,
              syllabus progress, and upcoming examination dates to generate focused CSE study tips
              and a session plan.
            </p>
          </div>
          <div className="relative hidden lg:block lg:col-span-4 bg-blue-50">
            {!bannerFailed ? (
              <img
                src={STUDY_BANNER_URL}
                alt="Study workspace with notebook and pen"
                referrerPolicy="no-referrer"
                onError={() => setBannerFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center bg-gradient-to-br from-blue-50 to-blue-100">
                <Sparkles className="h-10 w-10 text-blue-300" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-white via-white/20 to-transparent" />
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Controls Panel */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5 space-y-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900">1. Select subjects</h2>
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={selectAllSubjects}
                  className="font-medium text-[#1D4ED8] hover:underline"
                >
                  Select all
                </button>
                <span className="text-slate-300">/</span>
                <button
                  type="button"
                  onClick={clearSubjects}
                  className="text-slate-500 hover:text-slate-900"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="mt-3 space-y-2">
              {state.subjects.map((subject) => {
                const active = selectedSubjectIds.includes(subject.id);
                const pendingCount = state.tasks.filter(
                  (t) => t.subjectId === subject.id && !t.completed
                ).length;

                return (
                  <button
                    key={subject.id}
                    type="button"
                    onClick={() => toggleSubject(subject.id)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                      active
                        ? "border-[#1D4ED8] bg-[#EFF6FF]"
                        : "border-slate-200 bg-white hover:border-blue-200"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          active
                            ? "border-[#1D4ED8] bg-[#1D4ED8] text-white"
                            : "border-slate-300 text-transparent"
                        }`}
                      >
                        <Check className="h-3 w-3" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {subject.name}
                        </p>
                        <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                          {subject.code} · {pendingCount} pending{" "}
                          {pendingCount === 1 ? "task" : "tasks"}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-slate-900">2. Choose study focus</h2>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {FOCUS_MODES.map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setFocusMode(mode)}
                  className={`rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                    focusMode === mode
                      ? "border-[#1D4ED8] bg-[#1D4ED8] text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:text-slate-900"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="custom-goal" className="block text-sm font-semibold text-slate-900">
              3. Optional study goal
            </label>
            <textarea
              id="custom-goal"
              rows={2}
              placeholder="e.g., I have 3 hours tonight and struggle with dynamic programming transitions..."
              value={customGoal}
              onChange={(e) => setCustomGoal(e.target.value)}
              className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading || selectedSubjectIds.length === 0}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                Generating study plan...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Generate study suggestions
              </>
            )}
          </button>
        </section>

        {/* Results Panel */}
        <section className="lg:col-span-7 space-y-5">
          {error && (
            <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div>
                <p className="font-semibold">Unable to generate suggestions</p>
                <p className="mt-1 text-rose-700">{error}</p>
              </div>
            </div>
          )}

          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
              <div className="h-6 w-2/3 rounded-lg bg-slate-100 animate-pulse" />
              <div className="h-4 w-full rounded-lg bg-slate-100 animate-pulse" />
              <div className="h-4 w-5/6 rounded-lg bg-slate-100 animate-pulse" />
              <div className="grid grid-cols-1 gap-4 pt-3 sm:grid-cols-2">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-28 rounded-xl bg-slate-100 animate-pulse" />
                ))}
              </div>
            </div>
          ) : lastSuggestion ? (
            <div className="space-y-5">
              <div className="rounded-2xl border border-blue-200 bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#1D4ED8]">
                    Recommended Study Plan
                  </span>
                  <span className="font-mono text-xs text-slate-400">
                    Generated {lastSuggestion.generatedAt}
                  </span>
                </div>
                <h2 className="mt-2 font-display text-xl font-bold text-slate-900">
                  {lastSuggestion.headline}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {lastSuggestion.overview}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="text-base font-semibold text-slate-900">Actionable Study Tips</h3>
                <div className="mt-4 divide-y divide-slate-100">
                  {lastSuggestion.tips.map((tip, index) => (
                    <div key={`${tip.title}-${index}`} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-medium text-[#1D4ED8]">
                          {tip.subject} · {tip.technique}
                        </p>
                        <span className="inline-flex items-center gap-1 font-mono text-xs text-slate-500 tabular-nums">
                          <Clock className="h-3.5 w-3.5" />
                          {tip.durationMinutes} min
                        </span>
                      </div>
                      <h4 className="mt-1 text-sm font-semibold text-slate-900">{tip.title}</h4>
                      <p className="mt-1 text-sm leading-relaxed text-slate-600">{tip.advice}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="text-base font-semibold text-slate-900">
                  Suggested Session Sequence
                </h3>
                <div className="mt-4 divide-y divide-slate-100">
                  {lastSuggestion.dailySequence.map((step, index) => (
                    <div key={`${step.slot}-${index}`} className="flex gap-4 py-3.5 first:pt-0 last:pb-0">
                      <span className="font-mono text-xs font-semibold text-[#1D4ED8] w-20 shrink-0 tabular-nums pt-0.5">
                        {step.slot}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900">{step.focus}</p>
                        <p className="mt-0.5 text-sm text-slate-600">{step.action}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-blue-100 bg-[#EFF6FF] p-5">
                <p className="text-xs font-semibold text-[#1D4ED8]">Quick Reminder</p>
                <p className="mt-1 text-sm text-slate-700">{lastSuggestion.quickReminder}</p>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
              <Sparkles className="mx-auto h-10 w-10 text-blue-300" />
              <h2 className="mt-4 text-base font-semibold text-slate-900">
                Ready to build your study tips
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
                Pick one or more CSE subjects on the left, choose your focus mode, and generate
                tailored tips based on your live tasks and upcoming exams.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
