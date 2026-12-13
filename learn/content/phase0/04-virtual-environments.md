---
title: Virtual environments from the inside
time: ~45 min
goal: Create your project's virtual environment yourself and understand exactly what it is, what activation does, and how to fix it when it breaks.
---

## 0. Warm-up (spaced review)

::: mcq id=w-sitepkgs kind=warmup
From lesson 0.3: where does `pip install` put third-party packages?
---- option
In the standard library folder
---- option correct
In a `site-packages` folder, which is one of the folders listed in `sys.path`
---- option
In `__pycache__`
---- explain
`site-packages` is Python's `node_modules`. Keep that in mind: a virtual environment is basically **a private `site-packages`**.
:::

::: mcq id=w-source kind=warmup
From lesson 0.2: why does a script that changes environment variables need to be run with `source` rather than as a normal command?
---- option
`source` is faster
---- option correct
A normal command runs as a child process with its own copy of the environment; `source` runs inside your current shell, so it can change your shell's own variables
---- option
Only `source` can read files
---- explain
Children get **copies**. To change the current shell's PATH, the script must run *in* the current shell, which is what `source` does.
:::

## 1. The problem venvs solve

Right now you have **one** Python (Homebrew's) with **one** `site-packages`. If every project installed into it:

- Project A needs `pandas 1.5`, Project B needs `pandas 2.2` → **impossible**, there's only one folder
- Upgrading a package for one project silently breaks another
- You can't tell which packages a project *really* needs
- You could break tools that Homebrew itself relies on

In Node this problem doesn't exist, because every project has its own `node_modules`. **A virtual environment gives each Python project its own `site-packages`.**

Homebrew even **forbids** installing into its global Python. Let's see it.

::: terminal id=t-pep668
In Cursor's terminal (no venv yet), try to install a package globally:

```bash
python3 -m pip install requests
```

Don't worry, it's safe: it will **refuse**.
---- ask
Paste the first few lines of the error. What's the name of the error, and what does it suggest instead?
:::

> That's `externally-managed-environment` (a rule from **PEP 668**: *Python Enhancement Proposals* are the documents that define how Python works). The interpreter belongs to Homebrew, so you're told to use a virtual environment instead. That's exactly what we'll do.

## 2. Create it, then look inside

::: terminal id=t-create-venv
Create the environment in the **Route-AI** folder (the root of your learning project):

```bash
cd ~/Desktop/Route-AI
python3 -m venv .venv
```

(From lesson 0.1: `-m venv` runs Python's built-in `venv` module, and `.venv` is the folder name. The leading dot follows the `.git` convention, and editors auto-detect a folder called `.venv`.)

If Cursor pops up *"We noticed a new environment… select it?"*, click **Yes**.

Now look inside:

```bash
ls .venv
cat .venv/pyvenv.cfg
ls -l .venv/bin
ls .venv/lib/python3.14/site-packages
```
---- ask
Paste the contents of `pyvenv.cfg` and the `ls -l .venv/bin` line for `python3`. What does `python3` **point to** (look at the `->`)? What's in `site-packages`?
:::

Here's what you just created:

```text
.venv/
├── pyvenv.cfg          ← "home = /opt/homebrew/.../bin": which base Python this venv is built on
├── bin/
│   ├── python  →  python3.14  →  /opt/homebrew/.../python3.14   (a SYMLINK, not a copy!)
│   ├── pip, pip3       ← pip tools that install into THIS venv
│   └── activate        ← a shell script (section 4)
└── lib/python3.14/site-packages/   ← this venv's private "node_modules" (only pip for now)
```

**The key insight:** a venv is **not a copy of Python**. `bin/python` is a **symlink** to the very same Homebrew interpreter. What makes it different is the `pyvenv.cfg` file:

> When Python starts, it checks whether a `pyvenv.cfg` sits next to (or one level above) the executable it was launched as. If it finds one, it says *"I'm running inside a venv"*. It then sets `sys.prefix` to the venv folder and uses **the venv's** `site-packages` instead of the global one.

Same interpreter program, different `sys.path`, so a different set of packages.

## 3. `sys.prefix` vs `sys.base_prefix`

- `sys.base_prefix`: where the **base** Python is installed (Homebrew's folder)
- `sys.prefix`: where **this** environment's packages live: the venv folder if you're in one, otherwise the same as `base_prefix`

Run the same code with both interpreters and compare. This site can run code with your **system** Python or with your new **.venv** Python (look at the coloured badge under each output).

::: example id=ex-prefix-system interp=system
import sys

print("executable :", sys.executable)
print("prefix     :", sys.prefix)
print("base_prefix:", sys.base_prefix)
print("in a venv? :", sys.prefix != sys.base_prefix)
print()
print("site-packages in sys.path:")
for p in sys.path:
    if "site-packages" in p:
        print("  ", p)
:::

::: example id=ex-prefix-venv interp=venv
import sys

print("executable :", sys.executable)
print("prefix     :", sys.prefix)
print("base_prefix:", sys.base_prefix)
print("in a venv? :", sys.prefix != sys.base_prefix)
print()
print("site-packages in sys.path:")
for p in sys.path:
    if "site-packages" in p:
        print("  ", p)
:::

::: predict id=p-same-binary
Both interpreters resolve to the **same real program** on disk (the venv's `python` is a symlink).
So if we follow the symlinks with `.resolve()`, will the venv's Python and the system Python be the **same file**?
---- code
import os, sys
from pathlib import Path

venv_python = Path(os.environ["LEARN_PROJECT"]) / ".venv" / "bin" / "python"
system_python = Path(sys.base_prefix) / "bin" / "python3"

print("venv python   →", venv_python.resolve())
print("system python →", system_python.resolve())
print("same file?    ", venv_python.resolve() == system_python.resolve())
---- answer
**Yes, it's the same file** (`True`), possibly with a minor difference in file name like `python3.14`.

A venv doesn't copy the interpreter. Only **startup configuration** differs (`pyvenv.cfg` → different `sys.prefix` → different `site-packages`). That's why creating a venv takes about a second and uses very little disk space until you install packages.
:::

::: exercise id=e-env-name interp=venv
Write `describe_env()` that returns:
- `"venv: <folder name>"` when running inside a virtual environment (e.g. `"venv: .venv"`)
- `"global"` otherwise

What you need:
- the comparison from above: `sys.prefix != sys.base_prefix`
- `Path(sys.prefix).name` gives the last part of a path (`Path("/a/b/.venv").name` → `".venv"`)
- `if condition:` / `else:` with indented bodies
---- starter
import sys
from pathlib import Path

def describe_env():
    ...

print(describe_env())
---- tests
import sys as _s
assert describe_env() is not None, "returned None. Did you forget `return`?"
assert describe_env() == "venv: .venv", f"This runs inside your .venv, expected 'venv: .venv', got {describe_env()!r}"
_s.prefix, _old = _s.base_prefix, _s.prefix
try:
    assert describe_env() == "global", "When prefix == base_prefix you should return 'global'"
finally:
    _s.prefix = _old
---- hint
```python
if sys.prefix != sys.base_prefix:
    return f"venv: {...}"
return "global"
```
:::

## 4. Activation, demystified

`source .venv/bin/activate` sounds magical. It's a short shell script that does **four things**:

1. puts `.venv/bin` at the **front of PATH** (lesson 0.2!), so `python` and `pip` now find the venv's versions first
2. sets an environment variable `VIRTUAL_ENV=/…/Route-AI/.venv`
3. adds `(.venv)` to your prompt
4. defines a `deactivate` command that undoes all of the above

That's it. **Activation only changes PATH for the current shell.** It's a convenience, not a requirement: running `.venv/bin/python script.py` directly does exactly the same thing as activating and then running `python script.py`.

::: terminal id=t-activate
Watch PATH change:

```bash
cd ~/Desktop/Route-AI
which python
which python3
echo $PATH | tr ':' '\n' | head -3

source .venv/bin/activate

which python
which python3
echo $VIRTUAL_ENV
echo $PATH | tr ':' '\n' | head -3

deactivate
which python3
```

(`head -3` shows only the first 3 lines.)
---- ask
Paste the output. Note: before activation, `which python` probably printed `python not found`. Explain **what changed in PATH** and **why** `python` (without the 3) only exists inside the venv.
:::

::: deep title="Why 'python' only exists inside the venv"
On macOS with Homebrew, only `python3` is on PATH globally, so typing plain `python` fails. That's a safety measure from the old days when `python` meant Python 2.

A venv's `bin/` contains `python`, `python3` **and** `python3.14`, all pointing at the same interpreter. So once activated, plain `python` works. This also gives you a handy check: **if `python` (without the 3) works, you're probably in a venv.**
:::

::: predict id=p-new-tab
You activate the venv in terminal tab 1. Then you open terminal tab 2 and type `which python3`.
**Is the venv active in tab 2?** (Answer based on what you know about environment variables. The code below just prints a reminder.)
---- code
print("Each terminal tab runs its own shell process with its OWN environment variables.")
print("Activation edited PATH in tab 1's shell only.")
---- answer
**No.** Activation modified **tab 1's shell environment only**. Tab 2 is a different shell process with its own PATH.

**However**, Cursor can **auto-activate** the selected interpreter in every new terminal it opens (it types `source .venv/bin/activate` for you). So you might see `(.venv)` in tab 2 anyway. Now you know it's Cursor doing it, not magic.
:::

## 5. Cursor & your venv

Cursor needs to know which interpreter to use for code intelligence (errors, autocomplete, "go to definition"), and later for notebooks.

::: terminal id=t-cursor-interpreter
1. Press **Cmd+Shift+P**, type **Python: Select Interpreter**, and choose the one showing `.venv` (`./.venv/bin/python`).
   (If the command doesn't exist, install the **Python** extension first: **Cmd+Shift+X**, search "Python".)
2. Look at the **bottom-right status bar**. It should show something like `3.14.0 ('.venv': venv)`.
3. Open a **new terminal** (the **+** in the terminal panel). Does it start with `(.venv)` automatically?
---- ask
What does the status bar show, and did the new terminal auto-activate?
:::

## 6. Venv rules (and how to fix a broken one)

1. **One venv per project**, at the project root, named `.venv`.
2. **Never commit it to Git**: add `.venv/` to `.gitignore`. It's machine-specific and huge (like `node_modules`).
3. **Never move or rename it.** Scripts inside it contain **absolute paths** (see the terminal task below).
4. **Venvs are disposable.** If one breaks, delete it and recreate it from `requirements.txt` (lesson 0.5):
   ```bash
   rm -rf .venv
   python3 -m venv .venv
   .venv/bin/python -m pip install -r requirements.txt
   ```

::: terminal id=t-shebang
See why moving a venv breaks it:

```bash
head -1 .venv/bin/pip
```

That first line, starting with `#!`, is called a **shebang**. It tells the OS which interpreter should run this script.
---- ask
Paste the line. Explain why renaming `Route-AI` to `Route-AI-2` would break `pip` inside the venv.
:::

::: deep title="Other tools you'll hear about: conda, uv, poetry"
- **uv**: a very fast modern replacement for `venv + pip`, written in Rust. Same concepts, just quicker.
- **conda**: a separate ecosystem that also manages non-Python dependencies (C libraries, CUDA). Popular in data science.
- **poetry / pipenv**: project managers with lockfiles (closer to npm/yarn).

They all build on the **same ideas** you just learned: an isolated `site-packages`, a PATH change, and a lock or requirements file. We use plain `venv + pip` because it's built in, it's what every other tool is based on, and what you learn transfers to all of them.
:::

## 7. Check yourself

::: mcq id=q-venv-is
What is a virtual environment, really?
---- option
A full copy of the Python interpreter and standard library
---- option
A virtual machine (like Docker) that isolates the operating system
---- option correct
A folder with a `pyvenv.cfg`, links to an existing interpreter, and its own private `site-packages`
---- option
A Cursor feature
---- explain
It reuses the base interpreter (symlink) and only swaps **where packages come from**. That's why it's cheap and fast to create, and safe to delete.
:::

::: mcq id=q-activate-does
What does `source .venv/bin/activate` mainly do?
---- option
Installs Python into the folder
---- option correct
Puts `.venv/bin` at the front of PATH in the current shell (plus sets VIRTUAL_ENV and the prompt)
---- option
Starts a background Python server
---- option
Permanently changes your Mac's default Python
---- explain
It's just a PATH change for one shell session. Nothing permanent, nothing global.
:::

::: mcq id=q-no-activate
Without activating, you run `.venv/bin/python -c "import sys; print(sys.prefix)"`. What does it print?
---- option correct
The path of the `.venv` folder: the venv is used because that interpreter path has a `pyvenv.cfg` next to it
---- option
Homebrew's prefix, because the venv isn't activated
---- option
An error: you must activate first
---- explain
The venv is detected from **where the interpreter was launched from** (its `pyvenv.cfg`), not from activation. Activation only saves you from typing `.venv/bin/`.
:::

::: question id=q-explain-venv kind=explain
A friend says: *"Virtual environments are confusing magic."* Explain to them, in your own words, **what a venv is, what activation does, and why we need them**. Use a comparison with `node_modules`.
:::
