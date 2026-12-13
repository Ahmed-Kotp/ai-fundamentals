---
title: Git for ML projects
time: ~35 min
goal: You already know Git. Learn what's different in ML repositories (data, models, notebooks, environments) and set up a project skeleton that meets the PDF's checklist.
---

## 0. Warm-up (spaced review)

::: mcq id=w-ghost kind=warmup
From lesson 0.7: you delete a notebook cell that defined `df`, but later cells that use `df` still run. Why?
---- option
Cursor caches deleted cells
---- option correct
`df` still exists in the kernel's memory; deleting a cell doesn't delete the variables it created
---- explain
Hidden state. Restart → Run All exposes it.
:::

::: mcq id=w-venv-git kind=warmup
From lesson 0.4: why must `.venv/` never be committed?
---- option
It contains passwords
---- option correct
It's large, machine-specific (absolute paths, compiled binaries for your OS) and fully reproducible from requirements.txt
---- option
Git can't store folders that start with a dot
---- explain
Same reason you never commit `node_modules/`. Commit the **recipe** (`requirements.txt`), not the result.
:::

## 1. What's different in ML repositories

In an RN app, almost everything in the folder is source code. In an ML project, **most of the bytes are not code**:

| Thing | Typical size | Commit it? |
|---|---|---|
| `src/*.py`, `requirements.txt`, `README.md` | KB | ✅ yes |
| notebooks (`.ipynb`) | KB–MB (outputs!) | ✅ yes, after Restart → Run All, with outputs cleared if large |
| `data/` raw & processed datasets | MB–GB | ❌ no: download with a script and document where it came from |
| `models/` weights, scalers, encoders (`.pt`, `.pkl`, `.joblib`) | MB–GB | ❌ no: regenerate them by running training |
| `.venv/`, `__pycache__/`, `.ipynb_checkpoints/` | — | ❌ never |
| `.env` (API keys) | — | ❌ **never, ever** |

The PDF's checklist: *"zero large CSVs or model binaries tracked in Git"*.

::: deep title="Why one accidental commit of a big file is so painful"
Git stores **every version of every file forever**. If you commit a 500 MB CSV and delete it in the next commit, the CSV is **still in the history**. Every clone downloads it, and GitHub rejects files over 100 MB. Removing it means **rewriting history** (`git filter-repo`), which breaks everyone else's clones.

The cheap solution: a correct `.gitignore` **before the first commit**.
:::

## 2. `.gitignore` patterns, precisely

| Pattern | Matches |
|---|---|
| `data/` | any folder named `data`, anywhere (trailing `/` = only directories) |
| `/data/` | only the `data` folder at the **repo root** (leading `/` anchors it) |
| `*.pt` | any file ending in `.pt`, anywhere |
| `**/checkpoints/` | a `checkpoints` folder at any depth |
| `!data/.gitkeep` | **exception**: don't ignore this file (negation) |
| `# comment` | a comment |

⚠️ A negation can't re-include a file if its **parent folder** is excluded. To keep `data/.gitkeep`, ignore the folder's *contents* (`data/*`) rather than the folder itself (`data/`):

```gitignore
data/*
!data/.gitkeep
```

::: mcq id=q-gitkeep
You want Git to keep the **empty** `models/` folder in the repo (so the structure exists after cloning) while ignoring everything saved into it. Which `.gitignore` works?
---- option
```text
models/
!models/.gitkeep
```
---- option correct
```text
models/*
!models/.gitkeep
```
(plus creating an empty `models/.gitkeep` file)
---- option
```text
!models/
```
---- explain
Git doesn't track empty folders, so you add an empty `.gitkeep` file. With `models/`, the **whole folder** is excluded and the negation can't reach inside it. `models/*` ignores the *contents*, so `!models/.gitkeep` can re-include one file.
:::

::: predict id=p-already-tracked
You committed `data/train.csv` yesterday. Today you add `data/` to `.gitignore` and modify `train.csv`.
**Will `git status` show `train.csv` as modified?** (The code just prints a reminder. Decide first!)
---- code
print("Think: does .gitignore affect files Git is ALREADY tracking?")
---- answer
**Yes, it still shows as modified.** `.gitignore` only affects **untracked** files. Once a file is tracked, Git keeps tracking it.

The fix:

```bash
git rm --cached data/train.csv     # stop tracking it (keeps the file on disk)
git commit -m "Stop tracking raw data"
```

The file is still in **past commits**, though. That's why the `.gitignore` goes in **first**.
:::

## 3. Atomic commits

The PDF wants *"at least 6–8 atomic commits per project"*. **Atomic** = each commit is **one logical change** that leaves the project working, with a message that explains it. Not one giant "final project" commit, and not 40 "wip" commits.

A plausible history for Project 1:

```text
a1f3c2e  Initialize project structure, .gitignore and requirements
b7d9e01  Add data download script and loading utilities
c3e8a44  Add EDA notebook: churn base rate and P(churn | contract)
d2f6b19  Add leakage-free feature engineering with cutoff date
e9a1c70  Add preprocessing pipeline and logistic/ridge baselines
f4b2d83  Add gradient boosting baselines and metric comparison
0c7e5a1  Add MLP model with early stopping and checkpointing
1d8f6b2  Add predict.py CLI for ranked retention list
2e9a7c3  Add cohort error analysis and README results table
```

Messages use the **imperative mood** (*"Add …"*, *"Fix …"*), like Git's own *"Merge branch…"*.

::: question id=q-commits-p2
Using the PDF's **Project 2 (sensor anomaly detector)** steps, write the **6–8 atomic commit messages** you'd expect its history to have.
:::

## 4. Branches for experiments

ML work is full of experiments (*"does dropout 0.3 beat 0.1?"*). A branch per experiment keeps `main` clean:

```bash
git switch -c exp/mlp-dropout-0.3     # create & switch (modern form of: git checkout -b)
# ...change code, train, compare metrics...
git switch main
git merge exp/mlp-dropout-0.3         # only if it won
```

## 5. Build the project skeleton

Now apply all of it. You'll create the **exact structure from your PDF's Project 1**, ready for later.

::: terminal id=t-skeleton
```bash
cd ~/Desktop/Route-AI
mkdir -p projects/churn-ltv-pipeline
cd projects/churn-ltv-pipeline
git init
mkdir -p data notebooks src models
touch src/__init__.py src/features.py src/train_ml.py src/train_nn.py src/predict.py
touch data/.gitkeep models/.gitkeep
```

Now create **`projects/churn-ltv-pipeline/.gitignore`** in Cursor yourself, using what you learned in this lesson. It must:
- ignore everything in `data/` and `models/` **except** their `.gitkeep`
- ignore Python caches, notebook checkpoints and virtual environments
- ignore `.env` and macOS `.DS_Store` files

Then test it before committing:

```bash
touch data/raw.csv models/model.pt .env
mkdir -p src/__pycache__ && touch src/__pycache__/x.pyc
git status --short
git check-ignore -v data/raw.csv models/model.pt .env src/__pycache__/x.pyc
```

`git check-ignore -v` tells you **which line** of `.gitignore` ignores each file. It's the perfect debugging tool.
---- ask
Paste your **`.gitignore`**, the `git status --short` output, and the `check-ignore` output. (`git status` should show `.gitkeep` files but **no** csv, pt, .env or pyc files.)
:::

::: terminal id=t-first-commits
Make your first **two atomic commits**:

```bash
git add .gitignore data/.gitkeep models/.gitkeep
git commit -m "Initialize repo with .gitignore for data, models and caches"

git add src/
git commit -m "Add src package skeleton"

git log --oneline
git status --short --ignored
```

(`--ignored` also lists the ignored files, so you can see that Git knows about them and deliberately skips them.)
---- ask
Paste the `git log --oneline` and `git status --short --ignored` output.
:::

## 6. Check yourself

::: mcq id=q-what-commit
Which of these should be committed in an ML project?
---- option
`data/customers.csv` (40 MB)
---- option
`models/best_mlp.pt`
---- option correct
`src/features.py` and `requirements.txt`
---- option
`.venv/`
---- explain
Commit code and recipes. Data, trained artifacts and environments are reproduced, not versioned in Git.
:::

::: mcq id=q-check-ignore
A file you expected to be ignored keeps showing up in `git status`. What's the best first debugging step?
---- option
Delete `.gitignore` and start over
---- option correct
Run `git check-ignore -v <file>` and check whether the file is already tracked (`git ls-files <file>`)
---- option
Rename the file
---- explain
Either the pattern doesn't match (check-ignore shows nothing), or the file was already tracked (it shows up in `git ls-files`), in which case use `git rm --cached`.
:::

::: question id=q-explain-git kind=explain
Explain to a teammate who has only done app development **what goes into Git in an ML project and what doesn't, and why**. Include what happens if you commit a big dataset by mistake.
:::
