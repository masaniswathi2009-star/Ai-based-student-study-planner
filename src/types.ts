export type DayOfWeek =
  | "Monday"
  | "Tuesday"
  | "Wednesday"
  | "Thursday"
  | "Friday"
  | "Saturday"
  | "Sunday";

export type PriorityLevel = "High" | "Medium" | "Low";
export type TaskType = "Assignment" | "Homework" | "Lab Record" | "Project" | "Revision";
export type SessionType = "Lecture" | "Lab" | "Self-Study" | "Revision";

export type NavView =
  | "dashboard"
  | "subjects"
  | "timetable"
  | "tasks"
  | "exams"
  | "progress"
  | "reminders"
  | "ai-suggestions";

export interface StudentProfile {
  name: string;
  rollNumber: string;
  program: string;
  semester: string;
  university: string;
  avatarUrl: string;
  dailyGoalHours: number;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  instructor: string;
  credits: number;
  targetWeeklyHours: number;
  completedModules: number;
  totalModules: number;
  color: string;
  room: string;
  notes: string;
}

export interface TimetableSlot {
  id: string;
  day: DayOfWeek;
  startTime: string; // HH:mm 24h
  endTime: string; // HH:mm 24h
  subjectId: string;
  topic: string;
  sessionType: SessionType;
  location: string;
}

export interface StudyTask {
  id: string;
  title: string;
  subjectId: string;
  type: TaskType;
  priority: PriorityLevel;
  dueDate: string; // YYYY-MM-DD
  estimatedMinutes: number;
  completed: boolean;
  notes: string;
}

export interface RevisionItem {
  id: string;
  topic: string;
  targetDate: string; // YYYY-MM-DD
  done: boolean;
}

export interface ExamItem {
  id: string;
  subjectId: string;
  title: string;
  examDate: string; // YYYY-MM-DD
  examTime: string; // e.g. "09:30 AM"
  duration: string; // e.g. "3 hrs"
  venue: string;
  syllabusCovered: number; // 0-100
  revisions: RevisionItem[];
}

export interface WeeklyHourEntry {
  day: string;
  planned: number;
  actual: number;
}

export interface StudySuggestionTip {
  title: string;
  subject: string;
  technique: string;
  advice: string;
  durationMinutes: number;
}

export interface StudySequenceStep {
  slot: string;
  focus: string;
  action: string;
}

export interface AIStudySuggestion {
  headline: string;
  overview: string;
  tips: StudySuggestionTip[];
  dailySequence: StudySequenceStep[];
  quickReminder: string;
  generatedAt: string;
}

export interface PlannerState {
  profile: StudentProfile;
  subjects: Subject[];
  timetable: TimetableSlot[];
  tasks: StudyTask[];
  exams: ExamItem[];
  weeklyHours: WeeklyHourEntry[];
}
