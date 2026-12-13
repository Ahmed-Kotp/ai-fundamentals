import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { PROJECT_ROOT, RUNTIME_DIR, VENV_PYTHON } from "./paths";
import type { Interp, RunResult } from "./types";

const TIMEOUT_MS = 90_000; // first `import torch` can take a while

// Loaded automatically by Python at startup (via PYTHONPATH) to:
//  - hide itself from sys.path so lessons about sys.path show the real thing
//  - provide a matplotlib backend that saves figures as PNGs so the page can display them
const SITECUSTOMIZE = `
import os, sys, importlib.abc, importlib.util
_d = os.path.dirname(os.path.abspath(__file__))
if _d in sys.path:
    sys.path.remove(_d)
os.environ.pop("PYTHONPATH", None)

# matplotlib backend "module://_learn_backend": draws with Agg and saves every figure as a PNG
# when plt.show() is called (and at exit for figures never shown), so the web page can display it.
_BACKEND_SRC = '''
import atexit, os
from matplotlib.backends.backend_agg import FigureCanvasAgg as FigureCanvas
from matplotlib.backend_bases import FigureManagerBase as FigureManager
import matplotlib.pyplot as _plt

_count = [0]

def show(*args, **kwargs):
    out = os.environ.get("LEARN_PLOT_DIR")
    for num in _plt.get_fignums():
        _plt.figure(num).savefig(os.path.join(out, f"plot_{_count[0]:03d}.png"), dpi=110, bbox_inches="tight")
        _count[0] += 1
    _plt.close("all")

atexit.register(show)
'''

class _Loader(importlib.abc.Loader):
    def create_module(self, spec):
        return None
    def exec_module(self, module):
        exec(_BACKEND_SRC, module.__dict__)

class _Finder(importlib.abc.MetaPathFinder):
    def find_spec(self, name, path, target=None):
        if name == "_learn_backend":
            return importlib.util.spec_from_loader(name, _Loader())
        return None

sys.meta_path.append(_Finder())
`;

/** The "global" Python 3 found on PATH, skipping any virtual environment. */
export function systemPython(): string {
  for (const dir of (process.env.PATH ?? "").split(path.delimiter)) {
    if (dir.includes(".venv") || dir.includes("node_modules")) continue;
    const cand = path.join(dir, "python3");
    if (fs.existsSync(cand)) return cand;
  }
  return "python3";
}

export function pickInterpreter(kind: Interp = "auto"): { py: string | null; label: string } {
  if (kind === "system") return { py: systemPython(), label: "system" };
  if (fs.existsSync(VENV_PYTHON)) return { py: VENV_PYTHON, label: "venv" };
  if (kind === "venv") return { py: null, label: "venv" };
  return { py: systemPython(), label: "system" };
}

export async function runPython(code: string, interp: Interp = "auto"): Promise<RunResult> {
  const { py, label } = pickInterpreter(interp);
  if (!py) {
    return {
      stdout: "",
      stderr:
        "This block needs your project's virtual environment (Route-AI/.venv), which doesn't exist yet.\n" +
        "You create it in lesson 0.4. Come back after that.",
      returncode: -1, duration: 0, interpreter: "(none)", label, images: [],
    };
  }
  const helper = path.join(RUNTIME_DIR, "helper");
  fs.mkdirSync(helper, { recursive: true });
  fs.writeFileSync(path.join(helper, "sitecustomize.py"), SITECUSTOMIZE);
  const runDir = fs.mkdtempSync(path.join(RUNTIME_DIR, "run_"));
  const plotDir = path.join(runDir, ".plots");
  fs.mkdirSync(plotDir);
  fs.writeFileSync(path.join(runDir, "main.py"), code);

  const env: NodeJS.ProcessEnv = { ...process.env };
  delete env.VIRTUAL_ENV;
  delete env.PYTHONHOME;
  delete env.NODE_OPTIONS;
  Object.assign(env, {
    PYTHONPATH: helper,
    PYTHONIOENCODING: "utf-8",
    PYTHONDONTWRITEBYTECODE: "1",
    MPLBACKEND: "module://_learn_backend",
    LEARN_PLOT_DIR: plotDir,
    LEARN_PROJECT: PROJECT_ROOT,
  });

  const t0 = Date.now();
  const result = await new Promise<{ out: string; err: string; rc: number }>((resolve) => {
    const child = spawn(py, ["main.py"], { cwd: runDir, env });
    let out = "";
    let err = "";
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, TIMEOUT_MS);
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("error", (e) => {
      clearTimeout(timer);
      resolve({ out, err: `Could not start Python (${py}): ${e.message}`, rc: -1 });
    });
    child.on("close", (rc) => {
      clearTimeout(timer);
      if (timedOut) err += `\n⏱️ Stopped: the code ran longer than ${TIMEOUT_MS / 1000}s (infinite loop?)`;
      resolve({ out, err, rc: rc ?? -9 });
    });
  });

  const images = fs
    .readdirSync(plotDir)
    .filter((f) => f.endsWith(".png"))
    .sort()
    .map((f) => fs.readFileSync(path.join(plotDir, f)).toString("base64"));
  fs.rmSync(runDir, { recursive: true, force: true });

  return {
    stdout: result.out,
    stderr: result.err.split(runDir + path.sep).join(""),
    returncode: result.rc,
    duration: (Date.now() - t0) / 1000,
    interpreter: py,
    label,
    images,
  };
}
