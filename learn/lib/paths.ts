import path from "node:path";

// `npm run dev` runs inside Route-AI/learn, so the project root is one level up.
export const LEARN_ROOT = process.cwd();
export const PROJECT_ROOT = path.resolve(LEARN_ROOT, "..");
export const CONTENT_DIR = path.join(LEARN_ROOT, "content");
export const PROGRESS_FILE = path.join(LEARN_ROOT, "progress", "progress.json");
export const RUNTIME_DIR = path.join(LEARN_ROOT, ".runtime");
export const VENV_PYTHON = path.join(PROJECT_ROOT, ".venv", "bin", "python");
