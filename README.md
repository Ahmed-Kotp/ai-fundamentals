# AI Fundamentals

An interactive course that takes **web and mobile developers** (JavaScript, TypeScript, React, React Native) from zero Python to building real machine-learning and neural-network projects.

It's a small local website. Every lesson mixes short explanations with things you **do**: run and edit real Python in the page, predict output before running it, write code that tests check, and answer questions from memory. Your answers are saved on your machine.

## Who it's for

You already program for the web or mobile. You don't need to know Python, math beyond school level, or ML.

The course leans on what you know. For example, Phase 1 teaches Python as "Python for JS/TS developers": values and operators with the JavaScript traps called out, truthiness, collections, comprehensions, and classes and dataclasses.

## What's inside

| Phase | Topic | Status |
|---|---|---|
| 0 · Foundations | How Python runs your code, terminal and paths, imports, virtual environments, pip, the ML stack, Jupyter, Git for ML, exam | ✅ Written (9 lessons) |
| 1 · Python | Python for JS/TS developers → intermediate Python | 🚧 Planned |
| 2 · Data | NumPy, applied math, Pandas | 🚧 Planned |
| 3 · Machine learning | scikit-learn, train/test splits, data leakage, metrics | 🚧 Planned |
| 4 · Neural networks | PyTorch, from tensors to training loops | 🚧 Planned |
| 5 · Projects | Customer churn & LTV pipeline, sensor anomaly detector | 🚧 Planned |

The full outline is in [`learn/content/curriculum.json`](learn/content/curriculum.json). Planned lessons show in the sidebar but have no content yet.

### Lesson activities

| Activity | What you do |
|---|---|
| 🔁 Warm-up | Answer questions on earlier lessons (spaced review) |
| ▶ Try it | Edit and run real Python in the page |
| 🔮 Predict first | Write what you think the code prints, then run it |
| ✍️ Exercise | Write code yourself; tests mark it ✅ or ❌ |
| ⌨️ Terminal task | Do it for real in your terminal and paste what you saw |
| 📕 Quick check | Multiple choice, from memory |
| 🗣️ Explain it | Explain a concept in your own words |

## Requirements

- **Node.js 20.9 or newer** (runs the course website). Tested with Node 25.
- **Python 3** on your `PATH` as `python3` (runs the code in the lessons). Tested with Python 3.14.
- macOS or Linux. On Windows, use WSL: the course runs `python3` and uses `.venv/bin/python`.

Check what you have:

```bash
node -v
python3 --version
```

Don't install NumPy, Pandas or other Python packages yet. The lessons walk you through creating a virtual environment (lesson 0.4) and installing packages (lesson 0.5).

## Install and run

```bash
git clone https://github.com/Ahmed-Kotp/ai-fundamentals.git
cd ai-fundamentals
npm --prefix learn install
npm run dev
```

Then open **http://127.0.0.1:3210** in your browser and start with lesson 0.1.

To stop the server, press `Ctrl+C` in the terminal.

## How it works

```
ai-fundamentals/
├── learn/                  # the course website (Next.js)
│   ├── content/            # lessons as Markdown + curriculum.json
│   ├── app/api/            # runs your Python, checks exercises, saves progress
│   ├── components/         # lesson UI, code editor, output panel
│   ├── lib/                # Python runner, progress storage, security checks
│   └── progress/           # your saved answers (created on first use, not in git)
├── .venv/                  # your Python virtual environment (you create it in lesson 0.4, not in git)
└── playground/             # optional scratch folder for your own practice files (not in git)
```

- **Running code:** when you click Run, the website runs your code with Python on your own machine.
  - Before lesson 0.4 it uses the `python3` on your `PATH`.
  - After lesson 0.4 it uses the project's `.venv`.
- **Your progress** is saved to `learn/progress/progress.json` on your machine. It's ignored by git, so your answers stay private and never conflict with anyone else's.
- **Safety:** the server only listens on `127.0.0.1`, and it only accepts requests from this app in a browser on your machine, because it runs Python code.

## Tips for real learning

1. **Turn off AI autocomplete** (Copilot, Cursor Tab, etc.) while studying, or it will write the answers for you. The included `.vscode/settings.json` turns off inline suggestions for this folder in VS Code and Cursor.
2. **Predict honestly.** Wrong predictions are useful: they show exactly what you need to learn.
3. **Struggle for 5 to 10 minutes before using a hint.**
4. **Read Python errors from the bottom up.** The last line says what went wrong; the lines above say where.
5. **Type the code, don't paste it.**

**Optional: review with an AI assistant.** When you finish a lesson, open this folder in an AI coding assistant (Claude Code, Cursor, etc.) and ask it to review your answers for that lesson from `learn/progress/progress.json`, correct misunderstandings, and quiz you closed-book.

## Troubleshooting

- **"This block needs your project's virtual environment"**: some blocks run only inside `.venv`. You create it in lesson 0.4; come back after that.
- **Port 3210 is already in use**: another copy is still running. Stop it, or change the port in `learn/package.json`.
- **`python3: command not found`**: install Python 3 (for example from python.org, or `brew install python` on macOS) and open a new terminal.
