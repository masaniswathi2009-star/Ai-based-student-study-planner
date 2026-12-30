import { useState } from "react";
import {
  LayoutDashboard,
  BookOpen,
  CalendarDays,
  CheckSquare,
  GraduationCap,
  BarChart3,
  Bell,
  Sparkles,
  RotateCcw,
  X,
} from "lucide-react";
import type { NavView, StudentProfile } from "../types";

interface SidebarProps {
  activeView: NavView;
  onSelectView: (view: NavView) => void;
  profile: StudentProfile;
  pendingTaskCount: number;
  urgentReminderCount: number;
  onResetDemo: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: NavView;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "subjects", label: "Subjects", icon: BookOpen },
  { id: "timetable", label: "Timetable & Calendar", icon: CalendarDays },
  { id: "tasks", label: "Tasks & Assignments", icon: CheckSquare },
  { id: "exams", label: "Exam Prep", icon: GraduationCap },
  { id: "progress", label: "Progress Tracking", icon: BarChart3 },
  { id: "reminders", label: "Reminders", icon: Bell },
  { id: "ai-suggestions", label: "AI Study Tips", icon: Sparkles },
];

export function Sidebar({
  activeView,
  onSelectView,
  profile,
  pendingTaskCount,
  urgentReminderCount,
  onResetDemo,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const initials = profile.name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const handleNavClick = (id: NavView) => {
    onSelectView(id);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200/80">
      {/* Brand */}
      <div className="flex h-16 shrink-0 items-center justify-between px-6 border-b border-slate-100">
        <button
          type="button"
          onClick={() => handleNavClick("dashboard")}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1D4ED8] text-white">
            <GraduationCap className="h-4 w-4" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-slate-900">
            PlanWise
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-5" aria-label="Primary navigation">
        <div className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            const count =
              item.id === "tasks"
                ? pendingTaskCount
                : item.id === "reminders"
                ? urgentReminderCount
                : 0;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? "bg-[#EFF6FF] text-[#1D4ED8]"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 ${
                      isActive ? "text-[#1D4ED8]" : "text-slate-400"
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {count > 0 && (
                  <span
                    className={`font-mono text-xs tabular-nums shrink-0 ${
                      isActive ? "text-[#1D4ED8] font-semibold" : "text-slate-400"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Student Profile & Reset */}
      <div className="border-t border-slate-100 p-4">
        <div className="flex items-center gap-3">
          {!imgFailed ? (
            <img
              src={profile.avatarUrl}
              alt={profile.name}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-10 w-10 shrink-0 rounded-full object-cover border border-blue-100"
            />
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-semibold text-[#1D4ED8]">
              {initials}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-900">{profile.name}</p>
            <p className="truncate text-xs text-slate-500">
              {profile.semester} · {profile.rollNumber}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onResetDemo}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset sample data
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-[252px]">
        {navContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full w-[272px] max-w-[85vw] shadow-xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
