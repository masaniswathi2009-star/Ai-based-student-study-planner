import "dotenv/config";
import express, { type Request, type Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: "1mb" }));

interface SubjectInput {
  code?: string;
  name?: string;
  progress?: number;
  weeklyHours?: number;
}

interface TaskInput {
  title?: string;
  subjectName?: string;
  dueDate?: string;
  priority?: string;
  type?: string;
  completed?: boolean;
}

interface ExamInput {
  subjectName?: string;
  title?: string;
  examDate?: string;
  syllabusCovered?: number;
}

interface SuggestionRequestBody {
  studentName?: string;
  semester?: string;
  focusMode?: string;
  customGoal?: string;
  subjects?: SubjectInput[];
  tasks?: TaskInput[];
  exams?: ExamInput[];
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

function sanitizeText(value: unknown, maxLen = 160): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, maxLen);
}

app.get("/api/health", (_req: Request, res: Response) => {
  res.json({ status: "ok" });
});

app.post("/api/ai/suggestions", async (req: Request, res: Response) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        "Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets to generate AI study suggestions.",
    });
    return;
  }

  const body = (req.body ?? {}) as SuggestionRequestBody;
  const studentName = sanitizeText(body.studentName, 60) || "Student";
  const semester = sanitizeText(body.semester, 60) || "B.Tech CSE";
  const focusMode = sanitizeText(body.focusMode, 60) || "Balanced Routine";
  const customGoal = sanitizeText(body.customGoal, 280);

  const subjects = Array.isArray(body.subjects)
    ? body.subjects.slice(0, 12).map((s) => ({
        code: sanitizeText(s?.code, 20),
        name: sanitizeText(s?.name, 80),
        progress: Number.isFinite(Number(s?.progress)) ? Math.max(0, Math.min(100, Number(s?.progress))) : 0,
        weeklyHours: Number.isFinite(Number(s?.weeklyHours)) ? Math.max(0, Math.min(40, Number(s?.weeklyHours))) : 4,
      }))
    : [];

  const tasks = Array.isArray(body.tasks)
    ? body.tasks.slice(0, 20).map((t) => ({
        title: sanitizeText(t?.title, 100),
        subjectName: sanitizeText(t?.subjectName, 80),
        dueDate: sanitizeText(t?.dueDate, 30),
        priority: sanitizeText(t?.priority, 20),
        type: sanitizeText(t?.type, 30),
        completed: Boolean(t?.completed),
      }))
    : [];

  const exams = Array.isArray(body.exams)
    ? body.exams.slice(0, 10).map((e) => ({
        subjectName: sanitizeText(e?.subjectName, 80),
        title: sanitizeText(e?.title, 80),
        examDate: sanitizeText(e?.examDate, 30),
        syllabusCovered: Number.isFinite(Number(e?.syllabusCovered))
          ? Math.max(0, Math.min(100, Number(e?.syllabusCovered)))
          : 0,
      }))
    : [];

  if (subjects.length === 0) {
    res.status(400).json({
      error: "Select at least one subject so the study advisor can tailor your suggestions.",
    });
    return;
  }

  const prompt = [
    `Student: ${studentName} (${semester})`,
    `Focus Mode: ${focusMode}`,
    customGoal ? `Student Goal: ${customGoal}` : "",
    "",
    "Selected Subjects:",
    ...subjects.map(
      (s) => `- ${s.code ? `${s.code}: ` : ""}${s.name} (syllabus ${s.progress}%, target ${s.weeklyHours} hrs/week)`
    ),
    "",
    "Pending Tasks & Assignments:",
    ...(tasks.filter((t) => !t.completed).length > 0
      ? tasks
          .filter((t) => !t.completed)
          .map((t) => `- [${t.priority || "Medium"}] ${t.title} (${t.subjectName}, ${t.type}, due ${t.dueDate})`)
      : ["- No pending tasks listed"]),
    "",
    "Upcoming Examinations:",
    ...(exams.length > 0
      ? exams.map((e) => `- ${e.title} for ${e.subjectName} on ${e.examDate} (${e.syllabusCovered}% syllabus ready)`)
      : ["- No upcoming exams listed"]),
    "",
    "Provide practical, beginner-friendly, actionable CSE study suggestions tailored specifically to these subjects, tasks, and exams.",
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      store: false,
      system_instruction:
        "You are a concise, supportive Computer Science & Engineering academic study advisor. " +
        "Return a clean, structured JSON study plan tailored to the student's selected subjects, pending tasks, and upcoming exams. " +
        "Keep every suggestion concrete, specific to CSE topics where relevant (like active recall, dry-running algorithms, SQL query drills, OS scheduling traces, past papers), and easy for a college student to follow immediately. Avoid generic filler.",
      input: prompt,
      generation_config: {
        thinking_level: "low",
      },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            headline: {
              type: "string",
              description: "One clear, encouraging summary headline (under 14 words).",
            },
            overview: {
              type: "string",
              description: "Two short sentences summarizing the recommended study approach.",
            },
            tips: {
              type: "array",
              description: "4 to 6 actionable study tips linked to the selected subjects or tasks.",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  subject: { type: "string" },
                  technique: { type: "string" },
                  advice: { type: "string" },
                  durationMinutes: { type: "integer" },
                },
                required: ["title", "subject", "technique", "advice", "durationMinutes"],
              },
            },
            dailySequence: {
              type: "array",
              description: "A 3 to 5 step ordered study block plan for the next study session.",
              items: {
                type: "object",
                properties: {
                  slot: { type: "string" },
                  focus: { type: "string" },
                  action: { type: "string" },
                },
                required: ["slot", "focus", "action"],
              },
            },
            quickReminder: {
              type: "string",
              description: "One practical reminder about time management, breaks, or exam readiness.",
            },
          },
          required: ["headline", "overview", "tips", "dailySequence", "quickReminder"],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({
        error: "The study advisor returned an empty response. Please try again.",
      });
      return;
    }

    const parsed = JSON.parse(rawText);
    res.json({ suggestion: parsed });
  } catch (err: unknown) {
    const status =
      typeof err === "object" && err !== null && "status" in err
        ? Number((err as { status?: number }).status)
        : 500;
    const message = err instanceof Error ? err.message : "Failed to generate study suggestions.";

    if (status === 429) {
      res.status(429).json({
        error:
          "Rate limit reached on the Gemini API. Please wait a moment and try again, or check your quota in Settings > Secrets.",
      });
      return;
    }
    if (status === 400 || status === 403) {
      res.status(status).json({
        error:
          "Unable to authenticate with the Gemini API. Please verify GEMINI_API_KEY in Settings > Secrets.",
      });
      return;
    }

    console.error("AI suggestions error:", message);
    res.status(500).json({
      error: "Could not generate study suggestions right now. Please try again shortly.",
    });
  }
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === "production";

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(port, "0.0.0.0", () => {
    console.log(`PlanWise server running on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
