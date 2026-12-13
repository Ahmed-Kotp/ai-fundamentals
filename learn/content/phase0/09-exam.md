---
title: "🏁 Phase 0 exam"
time: ~45 min
goal: Prove that you own the foundations. Closed book: no scrolling back to earlier lessons. Wrong answers here are your review list, not a failure.
---

> 📕 **Rules:** answer from memory. One attempt per question. When you finish, type `review 0.9` in the Claude chat: Claude will grade everything, explain your mistakes, and decide with you whether anything needs a re-do before Phase 1.

## Part A: multiple choice

::: mcq id=x1 kind=exam
You run `python3 train.py`. Which sequence is correct?
---- option
Python converts the file to C, compiles it, and runs the machine code
---- option correct
CPython parses the file, compiles it to bytecode, and its virtual machine executes the bytecode
---- option
The shell interprets the Python code directly
---- explain
Parse → compile to bytecode → the VM executes it (lesson 0.1).
:::

::: mcq id=x2 kind=exam
Line 1 prints, line 50 has `print(totl)` (a typo). Lines 2–49 print too. What kind of error happens on line 50, and why did the earlier lines run?
---- option correct
`NameError`, a runtime error, so the code before it executed normally
---- option
`SyntaxError`, which only stops the line it's on
---- option
`TypeError`, because `totl` has the wrong type
---- explain
Undefined names are only discovered when that line executes (lesson 0.1).
:::

::: mcq id=x3 kind=exam
`which -a python3` prints `/Users/me/p/.venv/bin/python3`, then `/opt/homebrew/bin/python3`, then `/usr/bin/python3`. What can you conclude?
---- option
Three different Python versions are installed
---- option correct
A venv is active in this shell, because its `bin/` is first on PATH, so `python3` runs the venv's interpreter
---- option
Homebrew's Python will be used, since Homebrew always wins
---- explain
PATH order = priority, and an active venv puts its bin first (lessons 0.2, 0.4).
:::

::: mcq id=x4 kind=exam
`src/train.py` does `pd.read_csv("data/train.csv")`. It works from the project root but fails when run from inside `src/`. The robust fix?
---- option
Always `cd src` first
---- option correct
Build the path from the file's location: `Path(__file__).resolve().parent.parent / "data" / "train.csv"`
---- option
Copy the data into `src/`
---- explain
Relative paths depend on the cwd; `__file__` doesn't (lesson 0.2).
:::

::: mcq id=x5 kind=exam
You have a file `notebooks/torch.py`. In `notebooks/test.ipynb`, `import torch; torch.tensor([1])` fails with `AttributeError`. Why?
---- option
torch isn't installed
---- option correct
The notebook's folder is first in `sys.path`, so `import torch` found your `torch.py` instead of the real library (shadowing)
---- option
Notebooks don't support tensors
---- explain
First match in `sys.path` wins (lesson 0.3).
:::

::: mcq id=x6 kind=exam
From the project root, `python src/predict.py` gives `ModuleNotFoundError: No module named 'src'`. The fix?
---- option
`pip install src`
---- option correct
Run `python -m src.predict` from the project root
---- option
Rename `src` to `source`
---- explain
`-m` makes the current folder `sys.path[0]`, so the `src` package can be found (lesson 0.3).
:::

::: mcq id=x7 kind=exam
What's inside `.venv/bin/python`?
---- option
A full private copy of CPython compiled for this project
---- option correct
A symlink to the base interpreter. The venv works because of `pyvenv.cfg`, which switches `sys.prefix` and therefore `site-packages`
---- option
A shell script that downloads Python
---- explain
Same interpreter, different site-packages (lesson 0.4).
:::

::: mcq id=x8 kind=exam
Which statement about activation is TRUE?
---- option
You must activate a venv for its packages to be importable
---- option
Activation is permanent until you restart the Mac
---- option correct
Activation only changes PATH (and a couple of variables) in the current shell; `.venv/bin/python script.py` works without it
---- explain
Activation is a convenience for one shell session (lesson 0.4).
:::

::: mcq id=x9 kind=exam
`pip install` prints hundreds of lines of compiler output and fails. You're on a brand-new Python version. Most likely cause?
---- option correct
No pre-built wheel for your Python version or platform, so pip tried to build from source
---- option
PyPI is down
---- option
You need to use `sudo`
---- explain
Missing wheel → source build → needs compilers (lesson 0.5). **Never use `sudo pip`.**
:::

::: mcq id=x10 kind=exam
You want teammates to recreate **exactly** your environment, every package at the same version. You give them:
---- option
`requirements.txt` with just `pandas` and `torch`
---- option correct
The output of `pip freeze` (exact `==` pins of every package)
---- option
Your `.venv` folder, zipped
---- explain
A freeze works like a lockfile. A zipped venv contains absolute paths and machine-specific binaries (lessons 0.4, 0.5).
:::

::: mcq id=x11 kind=exam
Why is a NumPy vectorized operation so much faster than a Python loop?
---- option
NumPy uses the GPU automatically
---- option correct
One compiled loop runs over raw contiguous numbers, instead of executing bytecode and handling a full Python object for every element
---- option
NumPy rounds numbers to make them smaller
---- explain
Lesson 0.6, and the reason behind the PDF's *"never Python for loops over rows"*.
:::

::: mcq id=x12 kind=exam
In a notebook, `%pip install x` is preferred over `!pip install x` because…
---- option
`%` is faster
---- option correct
`%pip` always targets the kernel's own Python, while `!pip` runs whichever pip a fresh shell finds on PATH
---- option
`!` commands are deprecated
---- explain
Lesson 0.7.
:::

::: mcq id=x13 kind=exam
You add `models/` to `.gitignore`, but `models/best.pt`, which you committed last week, still shows up as modified. Why?
---- option
`.gitignore` is cached; restart Git
---- option correct
`.gitignore` only affects untracked files. The file is already tracked, so you need `git rm --cached models/best.pt`
---- option
`.pt` files can't be ignored
---- explain
Lesson 0.8.
:::

::: mcq id=x14 kind=exam
For scikit-learn, 2,000 sensor windows each summarised by 12 statistics should form an `X` of shape:
---- option correct
`(2000, 12)`
---- option
`(12, 2000)`
---- option
`(2000,)`
---- explain
`(n_samples, n_features)`, always (lesson 0.6).
:::

::: mcq id=x15 kind=exam
What does `y.backward()` do in PyTorch?
---- option
Reverses the tensor
---- option
Undoes the last operation
---- option correct
Computes the gradient of `y` with respect to every tensor that has `requires_grad=True` (autograd), storing it in `.grad`
---- explain
Lesson 0.6. This is the engine of neural-network training.
:::

## Part B: predict

::: predict id=x-predict-1
A module `config.py` contains `print("loading config")` at the top level. `main.py` contains:

```python
import config
import config
from config import *
```

How many times is `loading config` printed when you run `python main.py`?
---- code
from pathlib import Path
Path("config.py").write_text('print("loading config")\nLR = 0.001\n')

import config
import config
from config import *
print("LR =", LR)
---- answer
**Once.** All three statements go through the same import system, and after the first one the module is cached in `sys.modules`.
:::

## Part C: write code

::: exercise id=x-ex-report interp=venv
Write `env_report()` that returns a **dict** describing the current environment:

```python
{
    "python": "3.14",          # major.minor as a string
    "in_venv": True,           # sys.prefix != sys.base_prefix
    "numpy": "2.x.y",          # numpy.__version__
    "has_torch": True,         # whether torch can be imported (use try/except ImportError)
}
```

New piece: `try:` / `except ImportError:` works like `try { } catch { }`, but it only catches that **type** of error.
---- starter
import sys

def env_report():
    report = {}
    # fill in the 4 keys
    ...
    return report

print(env_report())
---- tests
import sys as _s
_r = env_report()
assert isinstance(_r, dict), "must return a dict"
assert set(_r) == {"python", "in_venv", "numpy", "has_torch"}, f"keys should be exactly python, in_venv, numpy, has_torch, got {set(_r)}"
assert _r["python"] == f"{_s.version_info.major}.{_s.version_info.minor}", _r["python"]
assert _r["in_venv"] is True, "this runs in your .venv, so in_venv should be True"
import numpy as _np
assert _r["numpy"] == _np.__version__
assert _r["has_torch"] in (True, False)
---- hint
For torch:
```python
try:
    import torch
    report["has_torch"] = True
except ImportError:
    report["has_torch"] = False
```
:::

## Part D: explain

::: question id=x-q1 kind=explain
A teammate's notebook says `ModuleNotFoundError: No module named 'sklearn'`, but they swear they ran `pip install scikit-learn`. Write the **step-by-step diagnosis** you'd walk them through, using what you learned in lessons 0.2–0.7.
:::

::: question id=x-q2 kind=explain
Explain the full chain of what happens when you type `python -m pip install pandas` in an **activated** venv: which `python` runs and why, where pip downloads from, what file it picks, where the files end up, and how `import pandas` will later find them.
:::

## Part E: the build challenge ⌨️

::: terminal id=x-challenge
**From scratch, without looking at previous lessons**, build a new mini-project:

1. Create `~/Desktop/Route-AI/playground/phase0-challenge` and make it a **Git repo**.
2. Give it its **own** virtual environment and install **numpy** into it.
3. Create `requirements.txt` (direct deps) and a correct `.gitignore`.
4. Create the package `src/` with a module `src/envcheck.py` that, **when run as a program**, prints:
   - the Python version
   - whether it's running in a venv
   - the numpy version
   - the folder the script lives in (using `__file__`)

   …and does **nothing** when imported. (Which pattern does that?)
5. Run it **as a module** from the project root.
6. Make **at least 3 atomic commits**.

Then run:

```bash
cat .gitignore requirements.txt
python -m src.envcheck
python -c "import src.envcheck; print('imported fine, printed nothing above')"
git log --oneline
git status --short --ignored
```
---- ask
Paste **all** the output from those commands.
:::

---

### 🎉 Done?

Type **`review 0.9`** in the Claude chat. After the review, Claude will open **Phase 1: Python for JS/TS developers**.
