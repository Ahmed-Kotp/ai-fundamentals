---
title: Jupyter notebooks & kernels
time: ~40 min
goal: Use notebooks in Cursor like a professional. Understand kernels, avoid the hidden-state trap, and know when code belongs in a notebook vs a `.py` file.
---

## 0. Warm-up (spaced review)

::: mcq id=w-import-cache kind=warmup
From lesson 0.3: you edit `src/features.py`, then re-run `import src.features` in a process that already imported it. What do you get?
---- option
The new code
---- option correct
The old, cached module: imports run once per process
---- explain
Keep this in mind: a notebook kernel is a **long-lived process**, so this caching will bite you there (section 4).
:::

::: mcq id=w-shape kind=warmup
From lesson 0.6: 1,000 sensor windows, each 30 time steps × 8 sensors. What's the array shape?
---- option correct
`(1000, 30, 8)`
---- option
`(30, 8, 1000)`
---- option
`(1000, 240)`, always flattened
---- explain
`(N_windows, window_len, N_sensors)`, exactly as the PDF writes it. You'd **reshape** it to `(1000, 240)` only when feeding a feedforward network.
:::

## 1. What a notebook really is

A notebook (`.ipynb`) is a document of **cells**:
- **Markdown cells**: formatted text and explanations
- **Code cells**: code you run, with the **output saved under the cell** (text, tables, charts)

Under the hood there are **two separate programs**:

```text
 ┌─────────────────────────────┐        messages         ┌──────────────────────────┐
 │  FRONTEND (Cursor)          │  ───── "run this code" ──►  KERNEL                  │
 │  shows cells, sends code,   │  ◄──── output, errors ───  a Python process        │
 │  displays results           │                         │  (ipykernel, from .venv) │
 └─────────────────────────────┘                         └──────────────────────────┘
```

- The **kernel** is a Python process that stays alive **between cells**. That's what you installed `ipykernel` for.
- The kernel runs with **whichever Python you select**. That's how you make sure it's your **.venv**.
- The `.ipynb` file itself is just **JSON**: cells, their source code, and their saved outputs.

It's like keeping a Node REPL open forever, with a nice UI on top.

::: terminal id=t-first-notebook
Create your first notebook in Cursor:

1. Install the **Jupyter** extension if you haven't yet (**Cmd+Shift+X** → search "Jupyter").
2. Create the file `playground/first.ipynb` (right-click the `playground` folder → New File → `first.ipynb`).
3. Top-right, click **Select Kernel** → **Python Environments…** → choose **`.venv`**.
4. In the first code cell, type the code below and press **Shift+Enter** (run and move to the next cell):
   ```python
   import sys
   sys.executable
   ```
5. In the next cell:
   ```python
   import pandas as pd
   pd.DataFrame({"a": [1, 2, 3], "b": [4, 5, 6]})
   ```

Notice: the **last expression** in a cell is displayed automatically (no `print` needed), and DataFrames render as nice tables.
---- ask
Paste the output of `sys.executable`. Does it point into `.venv`? What would it mean if it didn't?
:::

| Shortcut (in a notebook) | Action |
|---|---|
| **Shift+Enter** | run the cell, move to the next one |
| **Cmd+Enter** | run the cell, stay on it |
| **Esc** then **A** / **B** | insert a cell above / below |
| **Esc** then **M** / **Y** | turn the cell into Markdown / Code |
| **Esc** then **D D** | delete the cell |
| toolbar **Restart** | kill the kernel and start a fresh one (all variables gone) |
| toolbar **Run All** | run every cell, top to bottom |

## 2. The #1 notebook trap: hidden state

The kernel remembers **everything you've run, in the order you ran it**, not the order of the cells on the page. The numbers `[1]`, `[2]`… next to cells show the run order.

::: predict id=p-run-order
A notebook has 3 cells:

```python
# Cell A
total = 0
# Cell B
total = total + 5
# Cell C
print(total)
```

You run them in the order **A, B, B, B, C**. What does Cell C print? The code below simulates that order.
---- code
total = 0            # Cell A
total = total + 5    # Cell B
total = total + 5    # Cell B again
total = total + 5    # Cell B again
print(total)         # Cell C
---- answer
**15.** Each run of Cell B adds 5 to whatever `total` currently is in the kernel's memory.

Someone reading the notebook top to bottom would expect **5**. The page and the kernel's state no longer match. That's **hidden state**, and it's the cause of the famous *"it worked in my notebook!"* bugs.
:::

::: terminal id=t-ghost-variable
Reproduce the **ghost variable** bug in `playground/first.ipynb`:

1. New cell: `learning_rate = 0.01` and run it.
2. New cell: `print(learning_rate * 10)` and run it. Works.
3. **Delete** the first cell (Esc, then D D).
4. Run the `print` cell again. **It still works!** The variable lives in the kernel, not on the page.
5. Click **Restart** (toolbar), then **Run All**.
---- ask
What happened at step 4, and what happened at step 5? Explain why.
:::

> ✅ **The golden rule:** before trusting a result, or before committing a notebook, do **Restart → Run All**. If it runs cleanly top to bottom, the notebook is honest.

## 3. Magic commands, and the `!pip` trap

Notebooks support special commands that start with `%` (*magics*) and `!` (shell commands):

| Command | Does |
|---|---|
| `%timeit expr` | times an expression by running it many times |
| `%pip install x` | installs into **the kernel's own Python** ✅ |
| `!ls` | runs a **shell** command |
| `%load_ext autoreload` + `%autoreload 2` | automatically re-imports your edited `.py` modules |

::: terminal id=t-magics
In `playground/first.ipynb`, run each of these in its own cell:

```python
%timeit sum(range(1000))
```
```python
!which python
```
```python
%pip --version
```
```python
import sys; sys.executable
```
---- ask
Paste the outputs. Does `!which python` show the same Python as `sys.executable`? If not, why might they differ? (Think about lesson 0.2: what environment does a `!` shell command inherit?)
:::

::: deep title="Why !pip install can install into the wrong place"
`!` starts a **new shell** that inherits the kernel's environment variables. But the kernel was launched by Cursor *without* activating the venv, so in that shell PATH may find a **different** `pip` (or none). `!pip install x` can then install into another Python, and your import still fails.

`%pip install x` is a magic that always runs `pip` **for the kernel's own interpreter**, the equivalent of `sys.executable -m pip install x`. **In notebooks, always use `%pip`, never `!pip`.**
:::

## 4. Notebook vs `.py` module: the professional split

Your PDF is explicit: *"Clean notebook workflows for EDA, isolating reusable logic in `.py` modules."*

| Put it in a **notebook** (`notebooks/`) | Put it in a **module** (`src/*.py`) |
|---|---|
| Exploring data (EDA), charts | Feature engineering functions |
| Trying ideas, quick experiments | Training code |
| Error analysis, explaining results | Prediction / CLI code |
| One-off investigation | Anything you'll **reuse** or **run automatically** |

Why? Notebooks are hard to test, hard to review in Git (JSON diffs with outputs), they can't be imported easily, and they suffer from hidden state. Modules are clean, importable, testable, and runnable as `python -m src.predict`.

The workflow: **explore in the notebook → once code works, move it into `src/` as a function → import it back into the notebook.** To see your edits without restarting the kernel:

```python
%load_ext autoreload
%autoreload 2
from src.features import build_features   # re-imported automatically when features.py changes
```

::: terminal id=t-autoreload
Try the workflow:

1. Create `playground/helpers.py`:
   ```python
   def greet(name):
       return f"Hello, {name}!"
   ```
2. In `playground/first.ipynb` (it lives in the same folder, so `helpers` can be imported directly), run:
   ```python
   %load_ext autoreload
   %autoreload 2
   from helpers import greet
   greet("notebook")
   ```
3. Edit `helpers.py`: change `Hello` to `Hi`, **save**, and re-run **only** the `greet("notebook")` line (in a new cell).
---- ask
Did the output change without restarting the kernel? What would have happened without `%autoreload` (use what you know from lesson 0.3)?
:::

## 5. What's inside an `.ipynb` file

::: terminal id=t-ipynb-json
Look at the raw file:

```bash
head -40 playground/first.ipynb
```

(Or in Cursor: right-click the file → **Open With…** → **Text Editor**.)
---- ask
What are the top-level keys you can see? Find where your code and its **output** are stored. Why would saved outputs (especially images) make Git diffs messy?
:::

**Notebook hygiene before committing:**
1. **Restart → Run All** (prove it runs top to bottom)
2. Consider **clearing outputs** for large outputs or images (toolbar: *Clear All Outputs*)
3. Name notebooks in order: `01_eda_and_probabilities.ipynb`, `02_error_analysis.ipynb` (as in the PDF)
4. Never put secrets (API keys) in a notebook: outputs are saved in the file

## 6. Check yourself

::: mcq id=q-kernel
What is a notebook **kernel**?
---- option
The `.ipynb` file
---- option correct
A separate, long-lived Python process that executes your cells and keeps variables in memory between them
---- option
The Jupyter extension in Cursor
---- option
The first cell of the notebook
---- explain
The frontend (Cursor) sends code to the kernel and shows what comes back. The kernel's Python decides which packages are available, which is why you select `.venv`.
:::

::: mcq id=q-pip-in-nb
In a notebook, `import torch` fails with `ModuleNotFoundError`, but it works in your activated terminal. Most likely cause and fix?
---- option
torch is broken; reinstall your Mac
---- option correct
The notebook's kernel is a different Python than your venv: select the `.venv` kernel (or use `%pip install torch` to install into the kernel's Python)
---- option
Notebooks can't use torch
---- explain
Always check `sys.executable` in the notebook. "Installed" means installed **for that interpreter**.
:::

::: mcq id=q-trust
When should you **Restart & Run All**?
---- option
Never, it wastes time
---- option correct
Before trusting important results, and before committing or sharing the notebook
---- option
Only when the notebook crashes
---- explain
It's the only way to prove that the notebook's results come from the code on the page, not from hidden state.
:::

::: question id=q-explain-nb kind=explain
Explain, in your own words, **why notebooks are great for exploration but bad for production code**, and what workflow the PDF expects you to follow between `notebooks/` and `src/`.
:::
