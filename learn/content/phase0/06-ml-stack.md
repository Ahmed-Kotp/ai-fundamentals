---
title: "The ML stack: what each library really is"
time: ~45 min
goal: See with your own eyes why NumPy exists, what each library is for, and how they fit together into the pipeline your projects need. (A first taste; each gets a full phase later.)
---

> ⚙️ All code in this lesson runs with your **.venv** Python (look for the green badge). If you get `ModuleNotFoundError`, go back and finish lesson 0.5.

## 0. Warm-up (spaced review)

::: mcq id=w-prefix kind=warmup
From lesson 0.4: how does Python know it's running inside a venv?
---- option
The `VIRTUAL_ENV` environment variable
---- option correct
It finds `pyvenv.cfg` next to (or just above) the interpreter it was launched as, and sets `sys.prefix` to the venv
---- option
Cursor tells it
---- explain
Activation (and `VIRTUAL_ENV`) is only a convenience. The real switch is `pyvenv.cfg`.
:::

::: mcq id=w-wheel kind=warmup
From lesson 0.5: what does `cp314` in a wheel name mean?
---- option
Compressed package, version 3.14
---- option correct
Compiled for CPython 3.14
---- option
Compatible with Python 3.1.4
---- explain
Python tag = interpreter + version. A compiled wheel for `cp312` won't install on 3.14.
:::

## 1. NumPy: why it exists

In lesson 0.1 you learned that CPython executes bytecode instruction by instruction, checking types each time, and that every Python number is a full object. Let's **measure** what that costs.

::: example id=ex-sizes interp=venv
import sys
import numpy as np

print("one Python int object :", sys.getsizeof(12345), "bytes")
print("a list of 1M ints     : ~", sys.getsizeof(list(range(1_000_000))) // 1_000_000 + 28, "bytes per number (pointer + object)")

arr = np.arange(1_000_000, dtype=np.int64)
print("NumPy int64 array     :", arr.nbytes // len(arr), "bytes per number (raw, contiguous)")
:::

A Python list is an array of **pointers to objects scattered in memory**. A NumPy array is **one block of raw numbers**, just like a C array or a JS `Float64Array`. One C loop can then race through it, often using SIMD CPU instructions that process several numbers at once.

::: predict id=p-speed interp=venv
We compute the **sum of squares of 2 million numbers**: once with a Python loop, once with NumPy.
**Guess how many times faster NumPy will be**: 2×? 10×? 100×? Write a number.
---- code
import time
import numpy as np

n = 2_000_000
py_list = list(range(n))
np_arr = np.arange(n, dtype=np.float64)

t = time.perf_counter()
total = 0
for x in py_list:          # pure Python: one bytecode round-trip per element
    total += x * x
py_time = time.perf_counter() - t

t = time.perf_counter()
total_np = (np_arr * np_arr).sum()    # vectorized: one C loop
np_time = time.perf_counter() - t

print(f"Python loop: {py_time*1000:8.1f} ms")
print(f"NumPy      : {np_time*1000:8.1f} ms")
print(f"NumPy is ~{py_time/np_time:.0f}× faster")
---- answer
Typically **somewhere between 20× and 200×** faster, depending on your machine.

This is **vectorization**: express the operation on *whole arrays* and let compiled code do the loop. It's why the PDF says *"never Python `for` loops over individual rows"*, and why everything in ML (pandas, scikit-learn, PyTorch) is built on arrays.
:::

### Shapes: the most important idea in ML code

Every array has a **shape**, a tuple of its dimension sizes. Most ML bugs are **shape bugs**.

| Data | Shape | Read it as |
|---|---|---|
| one customer's 20 features | `(20,)` | a vector |
| a batch of 64 customers | `(64, 20)` | (batch_size, num_features) |
| Project 2 sensor windows | `(N, 30, 8)` | N windows × 30 time steps × 8 sensors |

::: example id=ex-shapes interp=venv
import numpy as np

batch = np.zeros((64, 20))          # 64 customers × 20 features
print("batch.shape:", batch.shape)
print("ndim:", batch.ndim, "| size:", batch.size, "| dtype:", batch.dtype)

windows = np.random.rand(100, 30, 8)   # 100 windows × 30 steps × 8 sensors
print("windows.shape:", windows.shape)

flat = windows.reshape(100, 30 * 8)    # flatten each window for a feedforward net (PDF Project 2, step 5)
print("flattened:", flat.shape)
:::

::: exercise id=e-batch interp=venv
Write `make_batch(batch_size, num_features)` that returns a NumPy array of **ones** with shape `(batch_size, num_features)` and `dtype` `float32` (the dtype neural networks normally use).

What you need: `np.ones(shape, dtype=np.float32)`, where `shape` is a tuple like `(3, 4)`.
---- starter
import numpy as np

def make_batch(batch_size, num_features):
    ...

b = make_batch(32, 10)
print(b.shape, b.dtype)
---- tests
import numpy as _np
_b = make_batch(32, 10)
assert _b is not None, "returned None. Did you forget `return`?"
assert isinstance(_b, _np.ndarray), f"expected a NumPy array, got {type(_b).__name__}"
assert _b.shape == (32, 10), f"shape should be (32, 10), got {_b.shape}"
assert _b.dtype == _np.float32, f"dtype should be float32, got {_b.dtype}"
assert (_b == 1).all(), "all values should be 1"
assert make_batch(1, 3).shape == (1, 3)
---- hint
`return np.ones((batch_size, num_features), dtype=np.float32)`. Note the **double parentheses**: the shape is a single tuple argument.
:::

## 2. pandas: tables

A **DataFrame** is a table: named columns, where **each column is a NumPy array** with a single type, plus an **index** (row labels). Think *"a SQL table you control with code"*.

::: example id=ex-pandas interp=venv
import pandas as pd

df = pd.DataFrame({
    "customer_id": [1, 2, 3, 4, 5, 6],
    "contract":    ["monthly", "yearly", "monthly", "two_year", "monthly", "yearly"],
    "tenure_months": [2, 30, 5, 40, 12, 18],
    "churned":     [True, False, True, False, False, True],
})

print(df)
print()
print(df.dtypes)
print()
print("shape:", df.shape)
:::

::: predict id=p-mean-bool interp=venv
`df["churned"]` is a column of `True`/`False`.
**What does `df["churned"].mean()` return?** And what does the `groupby` line compute? (Hint: True counts as 1, False as 0.)
---- code
import pandas as pd

df = pd.DataFrame({
    "contract": ["monthly", "yearly", "monthly", "two_year", "monthly", "yearly"],
    "churned":  [True, False, True, False, False, True],
})

print("mean:", df["churned"].mean())
print()
print(df.groupby("contract")["churned"].mean())
---- answer
`0.5`: the **mean of booleans is the fraction of `True`s**, which is the **churn rate**, i.e. the empirical probability **P(Churn)**.

The `groupby` line computes the churn rate **per contract type**: monthly ≈ 0.67, two_year 0.0, yearly 0.5. That's the **conditional probability P(Churn | Contract)**: step 3 of Project 1 in your PDF, done in one line. In Phase 2 you'll understand every piece of that line.
:::

## 3. matplotlib: seeing the data

::: example id=ex-plot interp=venv
import numpy as np
import matplotlib.pyplot as plt

# Fake training history: training loss keeps falling, validation loss starts rising = OVERFITTING
epochs = np.arange(1, 31)
train_loss = 0.7 * np.exp(-epochs / 8) + 0.05
val_loss = 0.7 * np.exp(-epochs / 8) + 0.08 + 0.004 * np.maximum(0, epochs - 12) ** 1.3

plt.figure(figsize=(7, 3.5))
plt.plot(epochs, train_loss, label="train loss")
plt.plot(epochs, val_loss, label="validation loss")
plt.axvline(epochs[val_loss.argmin()], linestyle="--", color="gray", label="best epoch (early stopping)")
plt.xlabel("epoch"); plt.ylabel("loss"); plt.legend(); plt.title("Train vs validation loss")
plt.show()
:::

This is **the** chart you'll draw for every neural network in the projects. *"Track train vs. validation loss per epoch and save the best checkpoint"* (PDF Project 1, step 5) means: stop at, or keep, the epoch where validation loss is lowest.

## 4. scikit-learn: the same API everywhere

Every scikit-learn model follows the **same interface**, which makes swapping models trivial:

```python
model = SomeModel(settings)     # 1. create
model.fit(X_train, y_train)     # 2. learn from data
model.predict(X_new)            # 3. predict labels or values
model.predict_proba(X_new)      # 3b. predict probabilities (classifiers)
```

- `X` is a **2D** array of shape `(n_samples, n_features)`: one row per customer
- `y` is a **1D** array of shape `(n_samples,)`: the answer for each row (churned or not)

::: example id=ex-sklearn interp=venv
import numpy as np
from sklearn.linear_model import LogisticRegression

# 8 customers × 2 features: [tenure_months, support_tickets]
X = np.array([[1, 5], [2, 4], [3, 6], [4, 3], [24, 0], [30, 1], [36, 0], [40, 1]])
y = np.array([1, 1, 1, 1, 0, 0, 0, 0])   # 1 = churned

model = LogisticRegression()
model.fit(X, y)

new_customers = np.array([[2, 5], [35, 0], [12, 2]])
print("X.shape:", X.shape, "| y.shape:", y.shape)
print("predictions:  ", model.predict(new_customers))
print("P(churn):     ", model.predict_proba(new_customers)[:, 1].round(3))
:::

::: mcq id=q-xshape
You have 5,000 customers and 18 features. What should the shape of `X` be for scikit-learn?
---- option correct
`(5000, 18)`
---- option
`(18, 5000)`
---- option
`(5000,)`
---- option
`(18,)`
---- explain
Rows = samples, columns = features. **Always** `(n_samples, n_features)`. Getting this backwards is a classic bug.
:::

## 5. PyTorch: tensors + automatic gradients

PyTorch **tensors** are like NumPy arrays, with two superpowers:
1. they can live on a **GPU** (on your Mac: `"mps"`, Apple's Metal Performance Shaders)
2. **autograd**: PyTorch records the operations you do, and can compute **gradients** automatically

Why gradients? A neural network learns by asking, for each of its weights: *"if I nudge this weight up a little, does the error go up or down, and how much?"*. That's the **derivative** (gradient). The network then moves each weight a small step in the direction that **reduces** the error. That's **gradient descent**, and autograd computes all those derivatives for you.

::: predict id=p-grad interp=venv
For `y = x²`, the derivative (slope) is `2x`. We set `x = 3` and ask PyTorch to compute the gradient.
**What will `x.grad` be?**
---- code
import torch

x = torch.tensor(3.0, requires_grad=True)   # "track operations on x"
y = x ** 2                                  # y = 9
y.backward()                                # compute dy/dx automatically

print("y =", y.item())
print("dy/dx at x=3:", x.grad.item())
print("MPS (Apple GPU) available:", torch.backends.mps.is_available())
---- answer
**6.0**: the slope of `x²` at `x = 3` is `2·3 = 6`.

You never wrote the derivative formula. PyTorch **recorded** `y = x ** 2` and applied the calculus rules itself. For a real network with millions of weights, it does exactly this for every weight at once. That's what **autograd** means, and it's the "Calculus (applied)" requirement in your PDF.
:::

::: example id=ex-descent interp=venv
# Gradient descent by hand: find the x that minimises (x - 4)²  (answer: 4)
import torch

x = torch.tensor(0.0, requires_grad=True)
learning_rate = 0.1

for step in range(25):
    loss = (x - 4) ** 2
    loss.backward()                 # compute d(loss)/dx
    with torch.no_grad():
        x -= learning_rate * x.grad # step DOWNHILL
    x.grad.zero_()                  # reset for the next step
    if step % 4 == 0:
        print(f"step {step:2d}  x = {x.item():.4f}   loss = {loss.item():.4f}")

print("final x:", round(x.item(), 4))
:::

🧪 **Experiment:** change `learning_rate` to `0.01`, then `0.9`, then `1.1`, and run each one. What happens? (That's the "learning rates" requirement in your PDF. You'll tell Claude what you saw at review time.)

## 6. How it all fits together

Here's your Project 1 pipeline mapped onto the libraries:

```text
 CSV file
   │  pandas: load, clean, build features (tenure, rolling activity…)
   ▼
 DataFrame ──► NumPy arrays X (n_samples, n_features), y (n_samples,)
   │
   ├──► scikit-learn: preprocessing (scale, one-hot) + baseline models
   │
   └──► PyTorch: MLP neural network, trained with autograd + Adam
   │
   ▼
 metrics (scikit-learn: ROC-AUC, PR-AUC, MAE) + charts (matplotlib)
   │
   ▼
 predict.py CLI (argparse) → ranked retention list (CSV)
```

::: question id=q-map-project
Open your course PDF, Project 1, steps 1–6. For **each step**, write which library or libraries you'd use and why (one line per step).
:::

::: question id=q-lr-experiment
What happened with learning rates `0.01`, `0.9` and `1.1` in the gradient descent example? Why do you think `1.1` behaves like that?
:::

## 7. Check yourself

::: mcq id=q-vectorize
Why is `(arr * arr).sum()` with NumPy much faster than a Python `for` loop over a list?
---- option
NumPy uses multiple computers
---- option correct
It runs one compiled C loop over raw, contiguous numbers, instead of executing Python bytecode and handling a full Python object for every element
---- option
NumPy skips some of the numbers
---- explain
Vectorization = moving the loop out of the Python interpreter and into compiled code over raw memory.
:::

::: mcq id=q-autograd
What does PyTorch's autograd do?
---- option
Automatically chooses the best model architecture
---- option
Automatically grades your code
---- option correct
Records the operations on tensors and computes the gradients (derivatives) needed to update the weights
---- explain
Autograd plus an optimizer step is the learning in "machine learning", at least for neural networks.
:::

::: question id=q-explain-stack kind=explain
In your own words: what is each of the 5 libraries (numpy, pandas, matplotlib, scikit-learn, torch) **for**? One sentence each, as if explaining to a teammate.
:::
