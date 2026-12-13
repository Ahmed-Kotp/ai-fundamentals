---
title: Modules, imports & sys.path
time: ~40 min
goal: Know exactly what `import` does, where Python looks for code, why projects use a `src/` folder, and how to diagnose the import errors that block every beginner.
---

## 0. Warm-up (spaced review)

::: mcq id=w-path kind=warmup
From lesson 0.2: when you type `python3`, how does the shell decide which program to run?
---- option
It always uses `/usr/bin/python3`
---- option correct
It searches the folders in the PATH environment variable, left to right, and runs the first match
---- option
It uses the most recently installed Python
---- explain
PATH lookup, left to right, first match wins. Keep this in mind: Python's **import system works the same way**, with its own list of folders.
:::

::: mcq id=w-compile kind=warmup
From lesson 0.1: a file has a NameError on line 10. Do lines 1–9 run?
---- option correct
Yes: NameError is a runtime error, raised only when line 10 executes
---- option
No: Python checks all names before running
---- explain
Only *syntax* errors are found before execution. Name lookups happen at runtime.
:::

## 1. Module = a `.py` file

In Python:
- a **module** is simply **one `.py` file** (`features.py` is the module `features`)
- a **package** is a **folder of modules** (usually containing an `__init__.py` file)

The import syntax maps closely to ES modules:

| JS / TS (ES modules) | Python |
|---|---|
| `import * as math from "math"` | `import math` |
| `import { sqrt, pi } from "math"` | `from math import sqrt, pi` |
| `import * as np from "numpy"` | `import numpy as np` |
| `import { readCsv as load } from "x"` | `from x import read_csv as load` |
| `import { build } from "./src/features"` | `from src.features import build` |

**Big difference:** in Python there are **no `./` file paths** in normal imports. You write a **name** (`math`, `numpy`, `src.features`), and Python **searches** for it in a list of folders (section 2).

::: example id=ex-imports
import math
from math import sqrt, pi
import json as j

print(math.floor(3.7))
print(sqrt(16), round(pi, 4))
print(j.dumps({"model": "mlp", "layers": [64, 32]}))   # like JSON.stringify
:::

### `import` *runs* the module, once

When you import a module for the first time, Python:
1. **finds** the file (searching `sys.path`, see section 2)
2. **compiles** it to bytecode (cached in `__pycache__`, see 0.1)
3. **executes the whole file, top to bottom**, creating a *module object*
4. **caches** the module object in `sys.modules`. Any later `import` of the same name just returns the cached object.

Node's `require` behaves exactly the same way: a module runs once and is cached.

::: predict id=p-import-once
This code **creates** a module file `greetings.py` that prints a message when it runs, then imports it **three times**.
How many times will `greetings module is running!` appear?
---- code
from pathlib import Path

Path("greetings.py").write_text(
    'print("greetings module is running!")\n'
    'NAME = "greetings"\n'
)

import greetings
import greetings
import greetings

print("NAME =", greetings.NAME)
---- answer
**Once.** The first `import` executes the file and caches the module in `sys.modules`. The 2nd and 3rd imports find it in the cache and don't run it again.

Consequences you'll meet:
- Top-level code in a module (e.g. loading a big model) runs **at import time**, once.
- In a **notebook**, if you edit `features.py`, re-running `import features` does **nothing**, because it's cached. You need to restart the kernel or use `%autoreload` (lesson 0.7).
:::

## 2. `sys.path`: where Python looks

`sys.path` is a **list of folders**. `import x` searches them **in order** for `x.py` or a package folder `x/`, and **the first match wins**. Sound familiar? It's PATH again, but for imports.

The order is normally:
1. **The folder of the script you ran** (or the current folder for `-m`, the REPL and notebooks)
2. Folders in the `PYTHONPATH` environment variable (if set)
3. The **standard library** (`json`, `math`, `pathlib`…, which ship with Python)
4. **`site-packages`**: where `pip install` puts third-party packages (numpy, pandas…)

::: example id=ex-syspath
import sys

for i, folder in enumerate(sys.path):
    print(i, folder)
:::

Read your output: entry `0` is a temporary folder where this site runs your code (it's the "folder of the script"). Then the standard library (`.../lib/python3.14`), then `lib-dynload` (compiled C parts of the standard library), and finally `site-packages`.

::: example id=ex-module-file
import json, pathlib, sys

# Every imported module remembers where it came from
print("json    →", json.__file__)
print("pathlib →", pathlib.__file__)

# Some modules are compiled into the interpreter itself and have no file at all:
print("sys is built-in:", "sys" in sys.builtin_module_names)
:::

::: mcq id=q-site-packages
What is `site-packages`?
---- option
The folder where Python's standard library lives
---- option correct
The folder where `pip` installs third-party packages, like `node_modules`
---- option
A website listing available Python packages
---- option
A cache of compiled bytecode
---- explain
`site-packages` is Python's `node_modules`. In lesson 0.4 you'll see that **each virtual environment has its own `site-packages`**: that's the whole trick.
:::

## 3. The shadowing trap

Because the **script's own folder comes first** in `sys.path`, a file in your project with the **same name as a library** *hides* (shadows) the real one. This is one of the most common beginner bugs, and it produces a confusing error.

::: predict id=p-shadow
This code creates a file named `random.py` in the script's folder, then imports Python's built-in `random` module to roll a die.
**What happens?**
---- code
from pathlib import Path

Path("random.py").write_text('print("I am YOUR random.py, not the real one!")\n')

import random
print(random.randint(1, 6))
---- answer
Python finds **your** `random.py` first (the script folder is `sys.path[0]`), runs it, and then `random.randint` doesn't exist → **`AttributeError: module 'random' has no attribute 'randint'`**.

Python 3.14 is kind enough to add *"consider renaming ... since it has the same name as the standard library module"*. Older versions don't, so learn to recognise the symptom.

**Never name your files** `random.py`, `math.py`, `json.py`, `numpy.py`, `pandas.py`, `torch.py`, `sklearn.py`, `test.py`, `code.py`… A classic: someone names their first experiment `pandas.py`, and then `import pandas` imports *itself*.
:::

::: question id=q-shadow-diagnose
A teammate created `notebooks/numpy.py` for experiments. Now, in a notebook in the same `notebooks/` folder, `import numpy as np; np.array([1,2])` fails with `AttributeError: module 'numpy' has no attribute 'array'`.
Explain **exactly** why, using the words `sys.path`, *order* and *first match*, and say how to fix it.
:::

## 4. `__name__` and `if __name__ == "__main__":`

Every module has a built-in variable `__name__`:
- when the file is **run directly** (`python3 tools.py`) → `__name__ == "__main__"`
- when the file is **imported** (`import tools`) → `__name__ == "tools"`

So this common pattern means *"only run this part when the file is executed as a program, not when it's imported"*:

```python
def build_features(df):
    ...

if __name__ == "__main__":
    # runs for `python3 features.py`, but NOT for `from features import build_features`
    print("Running a quick self-test...")
```

Node equivalent: `if (require.main === module) { ... }`.

::: predict id=p-main-guard
We create `tools.py` with a print at the top level and another inside the `__main__` guard, then **import** it.
What gets printed?
---- code
from pathlib import Path

Path("tools.py").write_text('''
print("tools: top level, __name__ =", __name__)

def double(x):
    return x * 2

if __name__ == "__main__":
    print("tools: running as a program!")
''')

import tools
print("main script: __name__ =", __name__)
print("double(21) =", tools.double(21))
---- answer
```text
tools: top level, __name__ = tools
main script: __name__ = __main__
double(21) = 42
```

When imported, `tools.py` runs its top level with `__name__ == "tools"`, so the guarded block is **skipped**. The script we actually ran is the one named `__main__`.

Your project's `src/predict.py` will use this: it contains functions that other files import, **and** it can be run as a CLI.
:::

## 5. Packages, the `src/` layout and `python -m`

Your PDF's project structure:

```text
churn-ltv-pipeline/          ← you run commands from here (the project root)
├── src/
│   ├── __init__.py          ← makes src/ a package (can be empty)
│   ├── features.py
│   ├── train_ml.py          ← wants: from src.features import build_features
│   └── predict.py
└── notebooks/
```

There are two ways to run `train_ml.py`, and they set `sys.path[0]` **differently**:

| Command (from the project root) | `sys.path[0]` becomes | Does `from src.features import ...` work? |
|---|---|---|
| `python src/train_ml.py` | `churn-ltv-pipeline/src` (the **script's folder**) | ❌ `ModuleNotFoundError: No module named 'src'`, because there's no `src` *inside* `src/` |
| `python -m src.train_ml` | `churn-ltv-pipeline` (the **current folder**) | ✅ `src/` is found inside the project root |

**Rule:** in projects with a `src/` package, run scripts as modules from the project root: `python -m src.train_ml`. Notice there's **no `.py`**, and the path uses **dots**.

::: example id=ex-src-layout
# Build the PDF's layout in a temp folder and try both ways of running it
import subprocess, sys
from pathlib import Path

root = Path("churn-ltv-pipeline")
(root / "src").mkdir(parents=True)
(root / "src" / "__init__.py").write_text("")
(root / "src" / "features.py").write_text("def build_features():\n    return ['tenure', 'plan']\n")
(root / "src" / "train_ml.py").write_text(
    "import sys\n"
    "print('  sys.path[0] =', sys.path[0])\n"
    "from src.features import build_features\n"
    "print('  ✅ imported! features =', build_features())\n"
)

for cmd in (["src/train_ml.py"], ["-m", "src.train_ml"]):
    print("$ python", " ".join(cmd))
    r = subprocess.run([sys.executable, *cmd], cwd=root, capture_output=True, text=True)
    print(r.stdout, end="")
    if r.returncode != 0:
        print("  ❌", r.stderr.strip().splitlines()[-1])
    print()
:::

::: exercise id=e-find-module
Re-implement the core of Python's import search: `find_module(name, search_paths)` returns the path of the **first** match, checking in each folder, in order:
1. a file `<name>.py`, or
2. a package folder `<name>/__init__.py`

Return `None` if nothing matches. (It's very similar to your `which()` from lesson 0.2. That's the point!)
---- starter
from pathlib import Path

def find_module(name, search_paths):
    for folder in search_paths:
        # check folder/name.py, then folder/name/__init__.py
        ...
    return None
---- tests
import tempfile
from pathlib import Path as _P
_d = _P(tempfile.mkdtemp())
(_d / "proj").mkdir(); (_d / "lib").mkdir(); (_d / "site").mkdir()
(_d / "proj" / "random.py").write_text("")                 # a shadowing file!
(_d / "lib" / "random.py").write_text("")                  # the "real" one
(_d / "site" / "numpy").mkdir(); (_d / "site" / "numpy" / "__init__.py").write_text("")
_paths = [str(_d / "proj"), str(_d / "lib"), str(_d / "site")]
assert find_module("random", _paths) is not None, "returned None for a module that exists"
assert _P(find_module("random", _paths)) == _d / "proj" / "random.py", "first match should win (that's the shadowing bug!)"
assert _P(find_module("numpy", _paths)) == _d / "site" / "numpy" / "__init__.py", "packages are folders with __init__.py"
assert find_module("pandas", _paths) is None
print("✅ You just implemented the essence of Python's import system.")
---- hint
Build two candidates: `Path(folder) / f"{name}.py"` and `Path(folder) / name / "__init__.py"`. Check `.exists()` on each, in that order.
---- hint
```python
for folder in search_paths:
    as_file = Path(folder) / f"{name}.py"
    if as_file.exists():
        return str(as_file)
    as_pkg = Path(folder) / name / "__init__.py"
    ...
```
:::

## 6. Reading import errors

| Error | What it means | Usual fix |
|---|---|---|
| `ModuleNotFoundError: No module named 'pandas'` | Not found in **any** `sys.path` folder | Not installed **in the Python you're using**: wrong venv/kernel (lessons 0.4, 0.7), or a typo |
| `ModuleNotFoundError: No module named 'src'` | You ran `python src/x.py` | Run `python -m src.x` from the project root |
| `ImportError: cannot import name 'foo' from 'bar'` | `bar` was found, but has no `foo` | Typo, wrong version, or **shadowing** |
| `AttributeError: module 'x' has no attribute 'y'` | Found *a* module `x`, but not the one you think | **Shadowing**: check `x.__file__` |

> 🩺 **Debug tip:** when an import behaves strangely, print `module.__file__` and `sys.executable`. They tell you **which file** was imported and **which Python** imported it. Nine times out of ten, that's the answer.

## 7. Check yourself

::: mcq id=q-cached
You edit `src/features.py` while a Python REPL session is open, then type `import src.features` again. Do you get the new code?
---- option
Yes, `import` always re-reads the file
---- option correct
No, the module is cached in `sys.modules`, so the old version stays until the process restarts
---- option
Yes, but only if you save the file first
---- explain
Imports are cached per process. You'll handle this in notebooks with a kernel restart or `%autoreload`.
:::

::: mcq id=q-run-m
From the project root, which command lets `src/predict.py` use `from src.features import build`?
---- option
`python src/predict.py`
---- option correct
`python -m src.predict`
---- option
`python -m src/predict.py`
---- option
`cd src && python predict.py`
---- explain
`-m` puts the **current folder** (the project root) first in `sys.path`, so `src` is found as a package. Running the file path puts `src/` itself first instead.
:::

::: question id=q-explain-import kind=explain
Explain in your own words **what happens when Python executes `import pandas`**, step by step: where it looks, what it runs, and what happens the second time. Compare with Node's `require`.
:::
