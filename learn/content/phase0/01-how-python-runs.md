---
title: How Python runs your code
time: ~35 min
goal: Understand exactly what happens between typing `python3 app.py` and seeing output, so errors and tooling stop feeling like magic.
---

## 1. Python is a language *and* a program

When people say "Python" they mean two different things:

1. **The language**: the syntax and rules (`def`, indentation, `for x in ...`).
2. **The interpreter**: a *program* on your computer that reads `.py` files and executes them.

The standard interpreter is called **CPython**, because it's written in C. That's what Homebrew installed on your Mac at `/opt/homebrew/bin/python3`.

You know this pattern from JavaScript:

| | JavaScript | Python |
|---|---|---|
| The language | ECMAScript spec | The Python language reference |
| The engine that runs it | V8 (Chrome, Node), **Hermes** (React Native), JavaScriptCore | **CPython** (the standard one), PyPy (an alternative) |
| The command | `node app.js` | `python3 app.py` |

> 💡 You know **Hermes** from React Native: it compiles JS to **bytecode** ahead of time, then a VM runs that bytecode. CPython does almost exactly the same thing, except it compiles *at the moment you run* the program.

::: example id=ex-version
import sys

print("Hello from Python!")
print("Version:", sys.version)
print("Interpreter program:", sys.executable)
:::

Look at the output: `sys.executable` is the **actual program on disk** that ran your code. Remember it, because in lesson 0.4 you'll see it change when we create a virtual environment.

::: mcq id=q-cpython
What is **CPython**?
---- option
Python code that has been converted to C so it runs faster
---- option correct
The standard Python interpreter: a program written in C that executes Python code
---- option
A different language that mixes C and Python syntax
---- option
The Python package manager
---- explain
CPython is **the interpreter**, the program that runs your Python code, and it happens to be written in C. Your Python code is *not* converted to C. (There is a separate tool called *Cython* that does compile Python-like code to C. Different thing, easy to confuse.)
:::

## 2. From source code to bytecode

When you run `python3 app.py`, CPython goes through these steps:

```text
app.py (text)
   │  1. read & tokenize   → split text into tokens: def, add, (, a, ...
   │  2. parse             → build a tree of the code (AST)
   │  3. compile           → turn the tree into BYTECODE (simple instructions)
   ▼
bytecode  →  4. the CPython virtual machine executes it, instruction by instruction
```

**Bytecode** is a list of small instructions for CPython's virtual machine, such as "load this value", "add the top two values", "return". It's not machine code for your CPU; it's code for the Python VM (just like Hermes bytecode is for the Hermes VM).

You can actually **look at** the bytecode with the built-in `dis` ("disassemble") module:

::: example id=ex-dis
import dis

def add(a, b):
    return a + b

dis.dis(add)
:::

Read the output: you'll see an instruction that loads `a` and `b`, a `BINARY_OP (+)`, then `RETURN_VALUE`. That's what the VM really executes.

::: predict id=p-constfold
Now we disassemble the line `x = 2 + 3`.
**Will the bytecode contain an addition instruction (`BINARY_OP +`)?** Write yes/no and why.
---- code
import dis
dis.dis("x = 2 + 3")
---- answer
**No.** There's no `BINARY_OP`. You see `LOAD_SMALL_INT 5` (or `LOAD_CONST 5`): the number **5** directly.

The compiler noticed that `2 + 3` only uses constants, so it computed `5` **at compile time**, before the program runs. This optimisation is called **constant folding**. Hermes and V8 do the same.

The takeaway: compiling and running are **separate steps**, and the compiler already does work before your first line runs.
:::

::: deep title="Why is Python 'slow', and why does that matter for ML?"
Every bytecode instruction goes through CPython's **evaluation loop**: a big C loop that looks at the instruction, checks the types of the values (*"is `a` an int? a string? a list?"*), and then does the work.

So `a + b` in a Python loop that runs **10 million times** does that type checking **10 million times**. Each Python number is also a full object in memory (~28 bytes for a small int), not a raw 8-byte number.

That's why ML code almost never loops over numbers in pure Python. Instead it calls **NumPy / PyTorch**, which run **one C loop over raw numbers**. That's often 50–100× faster. You'll measure this yourself in lesson 0.6. The PDF's rule *"never Python `for` loops over individual rows"* comes straight from this.
:::

### Where does the bytecode go?

When you **import** a module (another `.py` file), Python saves its compiled bytecode to a `__pycache__/` folder as a `.pyc` file, e.g. `__pycache__/features.cpython-314.pyc`. Next time, if the source hasn't changed, it skips compiling. That's why you'll see `__pycache__/` folders appear and why they go in `.gitignore`.

The file name tells you **which interpreter** compiled it: `cpython-314` = CPython 3.14.

::: mcq id=q-pycache
You see a file `src/__pycache__/features.cpython-314.pyc`. What is it?
---- option
A backup copy of `features.py` in case you delete it
---- option correct
The compiled bytecode of `features.py`, cached by CPython 3.14 so it doesn't need to recompile next time
---- option
A compiled C version of the file that runs without Python
---- option
A file you must commit to Git so other people can run the project
---- explain
It's **cached bytecode**. It's generated automatically, it's specific to the interpreter version (`314`), and Python recreates it whenever needed. Never commit it: `__pycache__/` belongs in `.gitignore`.
:::

## 3. Compile errors vs runtime errors

Because Python **compiles the whole file before running anything**, there are two kinds of errors that behave very differently.

::: predict id=p-runtime-error
This file uses a variable that was never defined (on line 2).
**What gets printed?** Does line 1 print? Does line 3?
---- code
print("line 1 runs")
print(undefined_variable)
print("line 3 runs")
---- answer
`line 1 runs` **is printed**, then a **`NameError`** crashes the program, and line 3 never runs.

A misspelled or undefined name is a **runtime error**: the code is valid *syntax*, so it compiles fine. Python only discovers the problem when it actually **executes** line 2. Same as `ReferenceError` in JS.

Notice the **exit code 1** at the bottom of the output: the program failed. (More on exit codes in lesson 0.2.)
:::

::: predict id=p-syntax-error
Now the file has a **syntax error** on line 2 (a missing closing parenthesis).
**Does line 1 print this time?**
---- code
print("line 1 runs")
print("missing paren"
print("line 3 runs")
---- answer
**Nothing is printed**, not even line 1.

A `SyntaxError` happens during **compilation** (step 3), before a single instruction runs. Python can't build the bytecode for the file, so nothing executes.

This is the difference between **compile time** and **runtime**:
- SyntaxError, IndentationError → found at **compile time** → nothing runs
- NameError, TypeError, KeyError, ZeroDivisionError… → found at **runtime** → everything before that line already ran
:::

::: exercise id=e-fix-errors
This program has **3 bugs**: one compile-time and two runtime errors. Fix them so it prints:

```text
Model: churn-mlp
Epochs: 20
```

Run it, read the error (bottom line first!), fix one bug, run again. Repeat.
Notice how fixing the **syntax** error reveals the **runtime** errors that were hidden behind it.
---- starter
model_name = "churn-mlp"
epochs = 20

print("Model:", model_name
print("Epochs:", epoch)
print("Ratio:", epochs / 0)
---- tests
# If your code above ran to here without crashing, these checks run:
assert model_name == "churn-mlp", "Don't change the variable values, only fix the bugs"
assert epochs == 20, "Don't change the variable values, only fix the bugs"
---- hint
Python stops at the **first** error it finds. Start with the SyntaxError: look at the parentheses on line 4.
---- hint
After the parenthesis: `epoch` vs `epochs`. Python names must match exactly. Then: what does dividing by zero do? You can just delete that line.
:::

## 4. Four ways to run Python

| How | Command | Like in Node | Used for |
|---|---|---|---|
| **REPL** (interactive) | `python3` | `node` | Quick experiments, checking a value |
| **Script** | `python3 app.py` | `node app.js` | Real programs, your project's `src/*.py` |
| **One-liner** | `python3 -c "print(1+1)"` | `node -e "..."` | Tiny checks in the terminal |
| **Run a module** | `python3 -m venv .venv` | a bit like `npx venv` | Running tools that come with Python or packages: `venv`, `pip`, `http.server`… |

The 4th is important: `python3 -m something` means *"find the module named `something` and run it as a program"*. You'll use `python3 -m venv` and `python -m pip` constantly. Lesson 0.4 explains *why* `-m` is the safe way.

(Notebooks are a 5th way. They get their own lesson, 0.7.)

::: terminal id=t-repl
Open **Cursor's terminal**: press `` Ctrl+` `` (the backtick key, above Tab), or use the menu **View → Terminal**.

1. Start the REPL:
   ```bash
   python3
   ```
   You'll see a `>>>` prompt. That's Python waiting for you.
2. Type these one at a time, pressing Enter after each:
   ```python
   2 ** 100
   "ml" * 3
   import this
   ```
   (In the REPL you don't need `print`: it shows the value of each expression automatically.)
3. Exit with `exit()` or **Ctrl+D**.
---- ask
Paste what `2 ** 100` and `"ml" * 3` printed, plus **your favourite line** from `import this` (it's called *The Zen of Python*).
:::

::: terminal id=t-script
Still in the terminal, make sure you're in the Route-AI folder, then create a **playground** folder for experiments:

```bash
cd ~/Desktop/Route-AI
mkdir -p playground
```

Now in Cursor, create the file `playground/hello.py` with this content:

```python
import sys
print("Hello from a script!")
print("I was run by:", sys.executable)
print("My arguments:", sys.argv)
```

Run it **three ways** in the terminal:

```bash
python3 playground/hello.py
python3 playground/hello.py churn 0.5 --verbose
python3 -c "print(40 + 2)"
```
---- ask
Paste the output of the second command. What is `sys.argv`, and how does it compare to Node's `process.argv`?
:::

> 💡 `sys.argv` is the list of command-line arguments: Python's version of `process.argv`. The PDF's `predict.py` CLI uses `argparse` to read these properly. You'll build that in Phase 1.

## 5. Python versions

- **Python 2** has been dead since 2020. Ignore any tutorial that uses `print "hi"` without parentheses.
- **Python 3.x**: a new minor version comes out every October (3.12, 3.13, **3.14**…).
- Libraries publish **pre-built versions for each Python version** (you'll learn about these "wheels" in 0.5). When Python is brand new, big libraries like PyTorch can take a while to support it. That's a common reason an install fails, so knowing your version matters.

::: example id=ex-version-info
import sys

print(sys.version_info)
print("major:", sys.version_info.major)
print("minor:", sys.version_info.minor)
:::

::: exercise id=e-short-version
Write a function `short_version()` that **returns** the Python version as a short string like `"3.14"`.

You haven't learned Python syntax yet, so here's what you need, in JS terms:
- `def name():` is like `function name() {`, and the **indented** lines are the body (no `{}`)
- `return` works like in JS
- f-strings are template literals: `f"{a}.{b}"` is like `` `${a}.${b}` ``
- `sys.version_info.major` is like reading an object property
---- starter
import sys

def short_version():
    # return a string like "3.14", built from sys.version_info
    ...

print(short_version())
---- tests
import sys as _s
assert short_version() is not None, "Your function returned None. Did you forget `return`?"
assert isinstance(short_version(), str), f"Expected a string, got {type(short_version()).__name__}"
assert short_version() == f"{_s.version_info.major}.{_s.version_info.minor}", f"Got {short_version()!r}"
---- hint
Build the string with an f-string: `f"{something}.{something_else}"`.
---- hint
`return f"{sys.version_info.major}.{...}"`: fill in the second part.
:::

## 6. Check yourself

::: mcq id=q-syntax-whole-file
A 200-line file has a `SyntaxError` on line 200. Lines 1–199 contain `print` statements. What happens when you run it?
---- option
Lines 1–199 print, then it crashes on line 200
---- option correct
Nothing prints: the file fails to compile, so no line runs
---- option
Python skips line 200 and runs the rest
---- option
Only line 1 prints
---- explain
Compilation happens for the **whole file before execution**. A syntax error anywhere means no bytecode, so nothing runs. A *runtime* error on line 200 (like a `NameError`) would let lines 1–199 run first.
:::

::: mcq id=q-dash-m
What does `python3 -m venv .venv` mean?
---- option
Run the file `venv.py` in the current folder with the `-m` (memory) flag
---- option correct
Use `python3` to find the module named `venv` and run it as a program, passing `.venv` as its argument
---- option
Create a module called `.venv`
---- option
Move the `venv` folder to `.venv`
---- explain
`-m module` = *"run this module as a program"*. `venv` is a module built into Python, and `.venv` is just the argument it receives: the folder name to create.
:::

::: question id=q-explain-run kind=explain
Explain to a JS colleague, in your own words, **what happens between pressing Enter on `python3 app.py` and seeing output**. Use the words *interpreter*, *bytecode* and *virtual machine*, and compare with something from the JS world.
:::

::: question id=q-explain-errors kind=explain
Why does a `SyntaxError` on the last line stop *everything*, while a `NameError` on the last line doesn't? (2–3 sentences.)
:::
