export type Interp = "auto" | "venv" | "system";

export type Block =
  | { type: "md"; text: string }
  | { type: "example"; id?: string; code: string; interp?: Interp; title?: string }
  | { type: "predict"; id: string; prompt: string; code: string; answer: string; interp?: Interp }
  | { type: "exercise"; id: string; prompt: string; starter: string; tests: string; hints: string[]; interp?: Interp }
  | { type: "mcq"; id: string; prompt: string; options: { text: string; correct: boolean }[]; explain: string; kind?: string }
  | { type: "question"; id: string; prompt: string; kind?: string }
  | { type: "terminal"; id: string; prompt: string; ask: string }
  | { type: "deep"; prompt: string; title?: string }
  | { type: "note"; prompt: string; title?: string };

export type Lesson = { meta: Record<string, string>; blocks: Block[] };

export type LessonRef = {
  id: string; // e.g. "0-1"
  num: string; // e.g. "0.1"
  title: string;
  minutes?: number;
  file?: string;
  interactive?: string[]; // ids of blocks that count towards completion
};

export type Phase = { id: string; title: string; subtitle?: string; lessons: LessonRef[]; coming?: string[] };

export type Curriculum = { phases: Phase[] };

export type Entry = {
  kind?: string;
  value?: string;
  code?: string;
  choice?: number;
  correct?: boolean;
  passed?: boolean;
  attempts?: number;
  prediction?: string;
  ran?: boolean;
  hintsUsed?: number;
  updated?: string;
};

export type Progress = { lessons: Record<string, Record<string, Entry>> };

export type RunResult = {
  stdout: string;
  stderr: string;
  returncode: number;
  duration: number;
  interpreter: string;
  label: string;
  images: string[];
  passed?: boolean;
};
