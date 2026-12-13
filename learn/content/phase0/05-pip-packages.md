---
title: pip, PyPI, wheels & dependencies
time: ~50 min
goal: Install the ML stack yourself, one package at a time, understanding what pip downloads, why installs fail, and how to make an environment reproducible.
---

## 0. Warm-up (spaced review)

::: mcq id=w-activate kind=warmup
From lesson 0.4: you open a brand-new terminal and Cursor did **not** auto-activate. You type `pip install numpy`. What's the risk?
---- option
None, pip always installs into the project's venv
---- option correct
`pip` may resolve (via PATH) to a different Python's pip, not the venv's, so the package goes to the wrong place (or Homebrew refuses)
---- option
pip will create a new venv automatically
---- explain
Which `pip` runs is decided by **PATH**, exactly like `python3`. That's why this lesson teaches `python -m pip`.
:::

::: mcq id=w-modulenotfound kind=warmup
From lesson 0.3: `ModuleNotFoundError: No module named 'pandas'` most often means…
---- option
pandas has a bug
---- option correct
pandas isn't installed in the `site-packages` of the interpreter that's running your code
---- option
You need to restart your Mac
---- explain
"Installed" is always **per interpreter or venv**. The first thing to check is `sys.executable`: which Python is running?
:::

## 1. PyPI and pip

| Node | Python |
|---|---|
| npm registry (npmjs.com) | **PyPI**, the Python Package Index (pypi.org) |
| `npm` | **`pip`** |
| `node_modules/` | the venv's `site-packages/` |
| `npm install x` | `python -m pip install x` |
| `npm ls` | `python -m pip list` |
| `npm uninstall x` | `python -m pip uninstall x` |
| `npm view x` / package page | `python -m pip show x` |

### Always use `python -m pip`

`pip` is just another command found through PATH, so it might belong to a *different* Python than the one you think. `python -m pip` means *"run the pip module **of this exact Python**"*, so the package always goes where that Python will look for it.

::: terminal id=t-pip-version
Activate your venv (if your prompt doesn't already show `(.venv)`) and upgrade pip:

```bash
cd ~/Desktop/Route-AI
source .venv/bin/activate
python -m pip --version
python -m pip install --upgrade pip
python -m pip --version
```
---- ask
Paste the output of both `pip --version` commands. The path in the output proves **which environment** pip belongs to. Which one is it?
:::

## 2. Distribution name ≠ import name

In npm, the name you install is the name you import. In Python it **often isn't**:

| You install (PyPI name) | You import |
|---|---|
| `scikit-learn` | `sklearn` |
| `pillow` | `PIL` |
| `opencv-python` | `cv2` |
| `python-dateutil` | `dateutil` |
| `torch` | `torch` ✓ |
| `numpy` | `numpy` ✓ |

The **distribution** is the thing on PyPI; the **import package** is the folder that lands in `site-packages`. One distribution can contain several import packages.

::: mcq id=q-dist-name
`import sklearn` fails with `ModuleNotFoundError`. What do you install?
---- option
`pip install sklearn`
---- option correct
`python -m pip install scikit-learn`
---- option
`pip install scikit`
---- explain
The PyPI distribution is **`scikit-learn`**, and it provides the import package `sklearn`. (The PyPI name `sklearn` is a deliberately broken placeholder that tells you to install scikit-learn instead.)
:::

## 3. Wheels: what pip actually downloads

Many ML libraries are mostly **C / C++ / Fortran code** with a Python layer on top. That code must be **compiled for your exact OS, CPU and Python version**. Package authors compile it in advance and upload the results as **wheels** (`.whl` files: zip archives ready to unpack into `site-packages`).

A wheel's file name says exactly who it's for:

```text
numpy-2.3.4-cp314-cp314-macosx_14_0_arm64.whl
│     │     │     │     └─ platform: macOS 14+, Apple Silicon (arm64)
│     │     │     └─ ABI: compiled against CPython 3.14's internals
│     │     └─ Python tag: CPython 3.14
│     └─ version
└─ distribution name
```

pip picks the wheel that **matches your machine**. If **no wheel matches** (e.g. a brand-new Python version that the library hasn't built for yet), pip falls back to the **source distribution** (`.tar.gz`) and tries to **compile it on your machine**. That needs compilers, takes a long time and often fails with a giant error. **If you see a huge compile error during `pip install`, the real cause is usually "no wheel for my Python version".**

`py3-none-any` means *pure Python: works everywhere* (no compiled code).

> 💡 Remember the download that failed when I first tried to set up your machine? The file was `debugpy-1.8.22-cp314-cp314-macosx_15_0_universal2.whl`. Now you can read it: debugpy, version 1.8.22, for CPython 3.14, macOS 15+, `universal2` = a single build for both Intel and Apple Silicon.

::: exercise id=e-wheel
Write `parse_wheel(filename)` that splits a wheel file name into a **dict** with the keys `name`, `version`, `python` and `platform`.

```python
parse_wheel("numpy-2.3.4-cp314-cp314-macosx_14_0_arm64.whl")
# → {"name": "numpy", "version": "2.3.4", "python": "cp314", "platform": "macosx_14_0_arm64"}
```

Wheel names have 5 parts joined by `-` (name, version, python tag, ABI tag, platform), followed by `.whl`.

What you need (very close to JS):
- `s.removesuffix(".whl")`: removes a suffix if present
- `s.split("-")` → a list. Unpack it: `a, b, c, d, e = parts` (like `const [a, b, c, d, e] = parts`)
- a dict literal: `{"name": a, "version": b}` (keys **need quotes** in Python)
---- starter
def parse_wheel(filename):
    ...

print(parse_wheel("numpy-2.3.4-cp314-cp314-macosx_14_0_arm64.whl"))
---- tests
r = parse_wheel("numpy-2.3.4-cp314-cp314-macosx_14_0_arm64.whl")
assert r is not None, "returned None. Did you forget `return`?"
assert r == {"name": "numpy", "version": "2.3.4", "python": "cp314", "platform": "macosx_14_0_arm64"}, r
r = parse_wheel("requests-2.32.3-py3-none-any.whl")
assert r == {"name": "requests", "version": "2.32.3", "python": "py3", "platform": "any"}, r
r = parse_wheel("torch-2.9.0-cp314-none-macosx_11_0_arm64.whl")
assert r["platform"] == "macosx_11_0_arm64" and r["python"] == "cp314", r
---- hint
```python
name, version, python, abi, platform = filename.removesuffix(".whl").split("-")
```
Now return a dict built from these variables.
:::

::: mcq id=q-no-wheel
`pip install somelib` starts printing hundreds of lines about `gcc`, `clang` and "building wheel", then fails. What's the most likely cause?
---- option
The library is malware
---- option correct
No pre-built wheel exists for your Python version or platform, so pip tried to compile the source and your machine lacks the build tools
---- option
Your internet is too slow
---- option
You forgot to activate Git
---- explain
A source build means *no matching wheel*. Typical fixes: use a Python version the library supports (with its own venv), or wait for or upgrade to a library version that ships wheels for your Python.
:::

## 4. Dependencies

Packages depend on other packages. `pandas` needs `numpy`, `python-dateutil` and `tzdata` (the exact list changes between versions). pip reads these requirements and installs a set of versions that **satisfy everyone**. That's called **dependency resolution**, the same job npm does.

Differences from npm worth knowing:
- `site-packages` is **flat**: only **one version** of each package per environment. npm can nest several versions of a package in `node_modules`; pip can't. If two packages need incompatible versions of the same library, pip reports a **conflict**.
- Uninstalling a package does **not** remove its dependencies.

## 5. Install the ML stack, one package at a time

Now you install everything yourself. **After each install, run the `pip show` command** and read the `Requires:` line (what it depends on) and `Required-by:` (what depends on it).

> 🌐 **If a download fails** with a network error (e.g. *"not enough bytes were received"*), it's your connection. **Run the same command again**: pip caches what it already downloaded.

::: terminal id=t-ipykernel
### 5.1 `ipykernel`: lets notebooks run your venv's Python

```bash
python -m pip install ipykernel
python -m pip show ipykernel
```

**What it is:** a notebook in Cursor is only the *interface*. Your code actually runs in a separate background Python process called a **kernel**. `ipykernel` turns your venv's Python into such a kernel. Lesson 0.7 goes deep on this.
---- ask
Paste the `Requires:` line. Roughly how many packages did this one install pull in? (Look at the "Successfully installed …" line.)
:::

::: terminal id=t-numpy
### 5.2 `numpy`: fast arrays and math, the foundation of everything

```bash
python -m pip install numpy
python -m pip show numpy
```

**What it is:** *Numerical Python*. N-dimensional arrays stored as raw numbers in contiguous memory, with operations implemented in C. Pandas, scikit-learn and PyTorch all build on its ideas and interoperate with it.
**In your projects:** sliding windows of sensor data with shape `(N_windows, 30, 8)` (Project 2), vectorized feature math, metrics.
---- ask
Paste the `Requires:` line. Why do you think NumPy has no (or almost no) Python dependencies?
:::

::: terminal id=t-pandas
### 5.3 `pandas`: tables (DataFrames)

```bash
python -m pip install pandas
python -m pip show pandas
```

**What it is:** a **DataFrame** is a table with named columns, like a SQL table or an Excel sheet controlled by code. Each column is backed by a NumPy array. It reads CSV/Parquet/Excel, filters, groups, joins, and handles dates and time series.
**In your projects:** loading the churn data, computing P(Churn | Contract) with `groupby`, rolling 7-day/30-day activity features, resampling sensor timestamps.

👀 Watch the install output: you'll see **"Requirement already satisfied: numpy"**. pip reused what you'd already installed.
---- ask
Paste the `Requires:` line for pandas. Now run `python -m pip show numpy` again: what does its `Required-by:` line say now, and why did it change?
:::

::: terminal id=t-matplotlib
### 5.4 `matplotlib`: charts

```bash
python -m pip install matplotlib
python -m pip show matplotlib
```

**What it is:** the standard plotting library: line charts, histograms, scatter plots. It works inside notebooks and on this site.
**In your projects:** exploratory data analysis (revenue skewness, sensor signals), and **train vs. validation loss curves**, which is how you spot overfitting.
---- ask
Paste the `Requires:` line. Pick one dependency you don't recognise and guess what it might be for (a guess is fine).
:::

::: terminal id=t-sklearn
### 5.5 `scikit-learn`: classical machine learning

```bash
python -m pip install scikit-learn
python -m pip show scikit-learn
```

**What it is:** the standard toolbox for *non-deep-learning* ML: Logistic Regression, Random Forest, Gradient Boosting, plus everything around them: train/test splitting, scaling, one-hot encoding, pipelines, cross-validation, and metrics like ROC-AUC. Install it as `scikit-learn`, import it as `sklearn`.
**In your projects:** the **baseline models** that your neural networks must be compared against (the PDF requires that comparison table), and `ColumnTransformer` preprocessing.
---- ask
Paste the `Requires:` line. One of the dependencies is `scipy`. What do you think SciPy adds on top of NumPy? (Guess, then we'll discuss.)
:::

::: terminal id=t-torch
### 5.6 `torch` (PyTorch): neural networks

```bash
python -m pip install torch
python -m pip show torch
```

⚠️ This is the **biggest** download. Be patient, and just re-run the command if the network drops.

**What it is:** Meta's deep-learning framework. It gives you **tensors** (like NumPy arrays, but able to run on a GPU, including your Mac's via **MPS**), **autograd** (automatic gradient computation, which is how networks learn), and building blocks: `nn.Linear`, `ReLU`, loss functions, and optimizers like Adam.
**In your projects:** the feedforward neural networks (MLPs) in both projects.
---- ask
Paste the `Requires:` line and the **wheel file name** that pip downloaded for torch (scroll up in the install output: it ends in `.whl`). Decode its tags using section 3.
:::

::: terminal id=t-pip-list
See everything you've installed:

```bash
python -m pip list
python -m pip list | wc -l
```

(`wc -l` counts lines.)
---- ask
You asked for **6** packages. How many are installed in total? Explain where the others came from.
:::

## 6. Versions & `requirements.txt`

### Version specifiers

| pip | Meaning | npm equivalent (roughly) |
|---|---|---|
| `pandas==2.2.3` | exactly this version | `"2.2.3"` |
| `pandas>=2.0` | at least 2.0 | `">=2.0"` |
| `pandas>=2.0,<3` | 2.x only | `"^2.0.0"` |
| `pandas~=2.2.0` | ≥2.2.0 and <2.3 (*compatible release*) | `"~2.2.0"` |
| `pandas` | **any version**, latest at install time | `"*"` |

One big difference from npm: **pip has no automatic lockfile.** Two common files fill that role:

| File | Contains | Node equivalent |
|---|---|---|
| `requirements.txt` (written **by you**) | your **direct** dependencies, optionally with ranges | `package.json` dependencies |
| `pip freeze` output (generated) | **every** installed package with an **exact** `==` version | `package-lock.json` |

::: terminal id=t-requirements
1. In Cursor, create **`Route-AI/requirements.txt`** containing your direct dependencies:
   ```text
   ipykernel
   numpy
   pandas
   matplotlib
   scikit-learn
   torch
   ```
2. Generate the exact lock-style snapshot and compare the sizes:
   ```bash
   python -m pip freeze > requirements-lock.txt
   wc -l requirements.txt requirements-lock.txt
   head -5 requirements-lock.txt
   ```
---- ask
Paste the `wc -l` and `head` output. When would you send someone `requirements.txt`, and when `requirements-lock.txt`?
:::

::: predict id=p-freeze-format
`pip freeze` output is just text lines like `numpy==2.3.4`. This code parses such text into a dict.
**What will `len(pins)` and `pins["pandas"]` print?**
---- code
freeze_output = """\
numpy==2.3.4
pandas==2.3.3
python-dateutil==2.9.0.post0
pytz==2025.2
six==1.17.0
tzdata==2025.2
"""

pins = {}
for line in freeze_output.splitlines():
    name, version = line.split("==")
    pins[name] = version

print(len(pins))
print(pins["pandas"])
print(pins)
---- answer
`6` and `2.3.3`. Each line is split on `==` into name and version, and stored in the dict.

You asked for 2 things (`numpy`, `pandas`), but a freeze lists **6**, because it includes pandas' dependencies. That's exactly why a freeze file is your **lockfile**: it pins the *entire* tree, so the environment can be reproduced exactly.
:::

## 7. Reproducing an environment

The whole point of `requirements.txt`: anyone (including future you on a new laptop) can rebuild the environment:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt      # like: npm install
```

Your PDF requires a `requirements.txt` in **each project** for exactly this reason.

## 8. Check yourself

::: mcq id=q-python-m-pip
Why prefer `python -m pip install x` over `pip install x`?
---- option
It downloads faster
---- option correct
It guarantees the package is installed for that exact `python`, whichever `pip` happens to be first on PATH
---- option
`pip` alone is deprecated and will be removed soon
---- explain
`python -m pip` ties pip to an interpreter. With an activated venv both usually work, but `python -m pip` never surprises you.
:::

::: mcq id=q-cp314
A wheel is named `foo-1.0-cp312-cp312-macosx_11_0_arm64.whl`. You're on Python 3.14 on Apple Silicon. Will pip use it?
---- option
Yes, arm64 matches
---- option correct
No: it was compiled for CPython 3.12 (`cp312`), so pip will look for another wheel or try to build from source
---- option
Yes, 3.14 is newer, so it's backwards compatible
---- explain
Compiled wheels are tied to a specific CPython version (unless they're `abi3` or pure-Python `py3-none-any`). **A new Python version can mean a missing wheel.** Now you know why.
:::

::: mcq id=q-flat
Package A needs `numpy<2` and package B needs `numpy>=2`. What happens in one venv?
---- option
pip installs both numpy versions side by side, like npm
---- option correct
Conflict: a venv can hold only one numpy version, so pip reports it can't satisfy both
---- option
pip silently picks the newest and everything works
---- explain
`site-packages` is flat: one version per package. Solutions: find compatible versions of A or B, or use separate venvs.
:::

::: question id=q-explain-pip kind=explain
Explain, as if to your RN teammates, the **difference between `requirements.txt` and `pip freeze` output**, and what a **wheel** is and why it matters on a brand-new Python version.
:::
