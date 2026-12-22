"""Recompute the numbers on lossfunk.vyakti.ai from public data.

  python check.py            needs numpy and pandas; downloads about 9 MB into ./lossfunk-check

People and 2025 model answers: Toubia et al., Twin-2K-500 (CC BY 4.0), Hugging Face.
Taste benchmark answers: Lossfunk, research-taste-eval-v1 (MIT), GitHub.
December 2026 model answers: runs.json on this site.
The 19-study number (70%) needs a 1.6 GB download, so it is not included here.
"""
import itertools, json, os, re, sys, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np, pandas as pd

HF = "https://huggingface.co/datasets/LLM-Digital-Twin/Twin-2K-500/resolve/main/"
SIM = "LLM_simulation_results/llm_simulations_all_specifications/%s/csv_comparison/csv_formatted/responses_%s_formatted.csv"
GPT, GEM = "JSON Persona (Predicted Output) - GPT4.1", "Text Persona - Gemini-Flash2.5"
CAT = "question_catalog_and_human_response_csv/"
TASTE = "https://raw.githubusercontent.com/Lossfunk/research-taste-eval-v1/HEAD/primary_queries_and_responses/main_responses/"
RUNS = os.environ.get("RUNS", "https://lossfunk.vyakti.ai/data/runs.json")
MODELS = ["claude-haiku-4.5", "claude-opus-4.5", "gemini-3-flash", "gemini-3-pro", "gpt-5.2-pro", "gpt-oss-120b", "llama-4-maverick", "qwen3-max-thinking"]
FILES = {"gpt.csv": HF + urllib.parse.quote(SIM % (GPT, "llm_imputed")), "gemini.csv": HF + urllib.parse.quote(SIM % (GEM, "llm_imputed")),
         "first.csv": HF + urllib.parse.quote(SIM % (GEM, "wave1_3")), "again.csv": HF + urllib.parse.quote(SIM % (GEM, "wave4")),
         "all.csv": HF + CAT + "wave1_3_response.csv", "catalog.json": HF + CAT + "question_catalog.json", "runs.json": RUNS,
         **{"taste-%s.json" % m: TASTE + m + ".json" for m in MODELS}}
DIR = "lossfunk-check"; os.makedirs(DIR, exist_ok=True)
rng = np.random.default_rng(0)

def fetch(item):
    path = os.path.join(DIR, item[0])
    if os.path.exists(path): return
    if not item[1].startswith("http"): data = open(item[1], "rb").read()
    else: data = urllib.request.urlopen(urllib.request.Request(item[1], headers={"User-Agent": "check.py"}), timeout=120).read()
    open(path + ".part", "wb").write(data); os.replace(path + ".part", path)

def say(what, value, page=""): print("  %-66s %-24s %s" % (what, value, "page: " + page if page else ""))
def ci(v, k=2): return "%.*f to %.*f" % (k, np.percentile(v, 2.5), k, np.percentile(v, 97.5))

# ---------------------------------------------------------------- loading
print("Downloading what is missing ...", flush=True)
with ThreadPoolExecutor(8) as ex: list(ex.map(fetch, FILES.items()))
COLS = ["False Cons. self _%d" % i for i in range(1, 11)]
def answers(name):
    d = pd.read_csv(os.path.join(DIR, name), low_memory=False); d = d[pd.to_numeric(d["TWIN_ID"], errors="coerce").notna()]
    d.index = d["TWIN_ID"].astype(int); return d[~d.index.duplicated()][COLS].apply(pd.to_numeric, errors="coerce")
gpt, gem, first, again = [answers(n) for n in ("gpt.csv", "gemini.csv", "first.csv", "again.csv")]
gem, first, again = gem.reindex(gpt.index), first.reindex(gpt.index), again.reindex(gpt.index)
ok = pd.concat([gpt, gem, first, again], axis=1).notna().all(axis=1); ids = gpt.index[ok]
G, F, H1, H2 = [x.loc[ids].values.astype(float) for x in (gpt, gem, first, again)]; n = len(ids)

# ---------------------------------------------------------------- the share
def cov(a, b): return ((a - a.mean(0)) * (b - b.mean(0))).mean()
def share(a, b, h): return (cov(a, h) + cov(b, h)) / 2 / cov(a, b)
def boot(f, k, m=1000): return [f(rng.integers(0, k, k)) for _ in range(m)]
def r(a, b): return np.mean([np.corrcoef(a[:, j], b[:, j])[0, 1] for j in range(a.shape[1])])
print("\nTwo rival models on politics, %d people" % n)
say("share of what GPT-4.1 and Gemini agree on that is the person", "%.3f (%s)" % (share(G, F, H2), ci(boot(lambda i: share(G[i], F[i], H2[i]), n), 3)), "54%, 51 to 56%")
say("GPT-4.1 with Gemini", "%.2f" % r(G, F), ".84"); say("the two AIs with the person", "%.2f" % ((r(G, H2) + r(F, H2)) / 2), "about .46"); say("the person with themselves, two weeks apart", "%.2f" % r(H1, H2), ".73")

# ---------------------------------------------------------------- the crowd
def sets(x): return pd.Series(["".join(map(str, row)) for row in x.astype(int)]).value_counts()
sh, sg = sets(H1), sets(G)
print("\nThe crowd"); say("different answer sets from people", len(sh), "1,797"); say("different answer sets from GPT-4.1", len(sg), "178")
say("people covered by GPT-4.1's twenty commonest sets", "%.0f%%" % (100 * sg[:20].sum() / n), "78%")

# ---------------------------------------------------------------- the label
allq = pd.read_csv(os.path.join(DIR, "all.csv"), low_memory=False).set_index("pid").reindex(ids)
box = pd.concat([pd.get_dummies(allq["QID%d" % q].fillna(-1), prefix=str(q), drop_first=True) for q in range(11, 25)], axis=1).astype(float).values
def ridge(X, Y, T, lam):
    m, s = X.mean(0), X.std(0); s[s == 0] = 1; X, T = (X - m) / s, (T - m) / s; y0 = Y.mean(0)
    return T @ np.linalg.solve(X.T @ X + lam * np.eye(X.shape[1]), X.T @ (Y - y0)) + y0
fold = rng.integers(0, 10, n)
def from_label(Y):
    p = np.zeros_like(Y)
    for k in range(10): p[fold == k] = ridge(box[fold != k], Y[fold != k], box[fold == k], 1.0)
    return p
def r2(Y, p): return np.mean(1 - ((Y - p) ** 2).sum(0) / ((Y - Y.mean(0)) ** 2).sum(0))
LG, LF, LH = from_label(G), from_label(F), from_label(H2)
print("\nThe label: 14 checkboxes, predictions for people not used in fitting")
say("explained of what GPT-4.1 says", "%.0f%%" % (100 * r2(G, LG)), "80%"); say("explained of what Gemini says", "%.0f%%" % (100 * r2(F, LF)), "86%"); say("explained of what people say", "%.0f%%" % (100 * r2(H1, from_label(H1))), "24%")
excess = cov(G, F) - (cov(G, H2) + cov(F, H2)) / 2; lab = cov(LG, LF) - (cov(LG, LH) + cov(LF, LH)) / 2
say("of what the AIs share that is not the person, the part that is label", "%.0f%%" % (100 * lab / excess), "not shown")
RG, RF, RH = G - LG, F - LF, H2 - LH
say("the share again, once the label is taken out", "%.2f (%s)" % (share(RG, RF, RH), ci(boot(lambda i: share(RG[i], RF[i], RH[i]), n))), "about nine tenths")
say("  how much of the AIs' agreement that leaves", "%.0f%%" % (100 * cov(RG, RF) / cov(G, F)), "4%")
cat = {c["QuestionID"]: c for c in json.load(open(os.path.join(DIR, "catalog.json")))}
view = next("QID%d" % q for q in range(11, 25) if "political views" in cat["QID%d" % q]["QuestionText"].lower())
vc = (allq[view] == 1 + [o.strip().lower() for o in cat[view]["Options"]].index("very conservative")).values; say("Medicare for All, very conservative people: they say", "%.1f" % ((H1 + H2) / 2)[vc, 3].mean(), "2.7"); say("  Gemini says", "%.1f" % F[vc, 3].mean(), "1.0")

# ---------------------------------------------------------------- does a correction cross to a rival?
def line(X, Y, T, lam=20.0):
    A, B = np.c_[np.ones(len(X)), X], np.c_[np.ones(len(T)), T]; P = lam * np.eye(A.shape[1]); P[0, 0] = 0
    return B @ np.linalg.solve(A.T @ A + P, A.T @ Y)
def calibrated(M):      # once per model, on other people: shrink its exaggeration, question by question
    c = np.zeros_like(M)
    for k in range(10):
        for h in range(10): c[fold == k, h] = np.polyval(np.polyfit(M[fold != k, h], H1[fold != k, h], 1), M[fold == k, h])
    return c
CAL = {"gpt": calibrated(G), "gem": calibrated(F)}; ERR = {k: H1 - v for k, v in CAL.items()}; g = np.random.default_rng(1); none, own, rival = [], [], []
for h in range(10):
    for _ in range(12):
        K = g.choice([i for i in range(10) if i != h], 3, replace=False)      # three questions where we learn how wrong a model was
        for to, frm in (("gem", "gpt"), ("gpt", "gem")):
            for src, box_ in ((to, own), (frm, rival)):
                fix = np.zeros(n)
                for k in range(10): fix[fold == k] = line(ERR[src][fold != k][:, K], ERR[src][fold != k, h], ERR[src][fold == k][:, K])
                box_.append(np.corrcoef(CAL[to][:, h] + fix, H2[:, h])[0, 1])
            none.append(np.corrcoef(CAL[to][:, h], H2[:, h])[0, 1])
none, own, rival = np.mean(none), np.mean(own), np.mean(rival)
print("\nDoes a correction cross to a rival? Three known answers, statistics rather than text")
say("match with the person: no correction, own, the rival's", "%.3f, %.3f, %.3f" % (none, own, rival)); say("share of the gain that crosses over", "%.0f%%" % (100 * (rival - none) / (own - none)), "91%")

# ---------------------------------------------------------------- the control
seen = [c for q in cat.values() if q["source"] == "wave1_3_persona_json" for c in q["csv_columns"] if c in allq]      # only what the AIs were shown
num = allq[seen].apply(pd.to_numeric, errors="coerce"); num = num.loc[:, (num.notna().mean() > .9) & (num.std() > 0)]; assert not any("QID287" in c for c in num)
X = np.c_[box, num.fillna(num.mean()).values]
def tuned(X, Y, T):      # ridge, with the penalty chosen per question by leave-one-out error on the training people
    m, s = X.mean(0), X.std(0); s[s == 0] = 1; X, T = (X - m) / s, (T - m) / s; y0 = Y.mean(0); U, d, V = np.linalg.svd(X, full_matrices=False); q = U.T @ (Y - y0); best = np.full(Y.shape[1], np.inf); out = np.zeros((len(T), Y.shape[1]))
    for lam in (300.0, 1000.0, 3000.0, 10000.0):
        g = d ** 2 / (d ** 2 + lam); miss = (((Y - y0 - U @ (g[:, None] * q)) / (1 - (U ** 2 @ g) - 1 / len(X))[:, None]) ** 2).mean(0); better = miss < best
        out[:, better] = (T @ (V.T @ ((d / (d ** 2 + lam))[:, None] * q)) + y0)[:, better]; best = np.minimum(best, miss)
    return out
a, b = np.zeros_like(H2), np.zeros_like(H2); got = []
for seed in range(6):      # the page quotes 14 splits; six keep this quick
    g = np.random.default_rng(seed); five = g.integers(0, 5, n)
    for k in range(5):
        tr = g.permutation(np.where(five != k)[0]); te = five == k; half = len(tr) // 2
        for out, part in ((a, tr[:half]), (b, tr[half:])): out[te] = tuned(X[part], H2[part], X[te])
    got.append((r(a, b), r(a, H2), (cov(a, H2) + cov(b, H2)) / 2, cov(a, b)))
got = np.array(got); each = got[:, 2] / got[:, 3]
print("\nHonest readers: two plain regressions trained on separate people, six random splits")
say("agreement with each other, and with the person", "%.2f, %.2f" % tuple(got[:, :2].mean(0)), "about .69, .47"); say("their share", "%.2f (%.2f to %.2f by split)" % (got[:, 2].mean() / got[:, 3].mean(), each.min(), each.max()), "114%, 98 to 132%")

# ---------------------------------------------------------------- Lossfunk's own data
fam = [m.split("-")[0] for m in MODELS]
def pick(t):
    t = t.strip(); m = re.findall(r"(?:\*\*)?Final Answer(?:\*\*)?[:\s]*([ABC])", t, re.I)
    if m: return m[-1].upper()
    m = re.search(r"(?:best\s+)?answer\s+is[:\s]*([ABC])", t, re.I) or re.search(r"\*\*([ABC])\*\*(?!\.)", t) or re.search(r"\b([ABC])\b", t)
    return m[1].upper() if m else None
raw = [{x["query_id"]: int(pick(x["responses"][0]["content"]) == "AB"[x["gt_position"]]) for x in json.load(open(os.path.join(DIR, "taste-%s.json" % m)))["results"]} for m in MODELS]
base = sorted({q.rsplit("_comp_pos", 1)[0] for q in raw[0]}); both = np.array([[m[q + "_comp_pos0"] + m[q + "_comp_pos1"] for q in base] for m in raw])
S = np.where(both == 2, 1.0, np.where(both == 0, 0.0, np.nan)); firm = ~np.isnan(S)      # firm: the same pick in both orderings
pairs = [(i, j) for i, j in itertools.combinations(range(8), 2) if fam[i] != fam[j]]
una = (firm.sum(0) >= 6) & ((np.nansum(S, 0) == 0) | (np.nansum(S, 0) == firm.sum(0))); won = np.nansum(S, 0) > 0
p = np.nanmean(S, 1); ind = []
for c in np.where(una)[0]: q = p[firm[:, c]]; ind.append(np.prod(q) / (np.prod(q) + np.prod(1 - q)))
print("\nLossfunk's taste benchmark, 8 models, %d questions" % len(base))
say("firm rivals match each other", "%.0f%%" % (100 * np.mean([(S[i] == S[j])[firm[i] & firm[j]].mean() for i, j in pairs])), "not shown"); say("firm models match the authors", "%.0f%%" % (100 * p.mean()), "not shown")
say("firm unanimous panels of six or more that match the authors", "%d of %d, %.0f%%" % (won[una].sum(), una.sum(), 100 * won[una].mean()), "30 of 39, 77%"); say("the same panels if mistakes were independent", "%.0f%%" % (100 * np.mean(ind)), "99%")

# ---------------------------------------------------------------- December 2026 runs
R = json.load(open(os.path.join(DIR, "runs.json"))); who = R["people"]
def arm(m, k): d = R["answers"][m].get(k, {}); w = [i for i in who if str(i) in d]; return w, np.array([d[str(i)] for i in w], float)
def rr(x, y, m): return np.average([np.corrcoef(x[m[:, j], j], y[m[:, j], j])[0, 1] for j in range(10)], weights=m.sum(0))
print("\nToday's models (my runs). Match with the person's later answers, on the seven they were not told")
for m in R["answers"]:
    got = {k: v for k, v in R["answers"][m].items() if k in ("label", "three_answers", "strangers_three")}; w = [i for i in who if all(str(i) in v for v in got.values())]
    y = again.loc[w].values.astype(float); told = np.ones((len(w), 10), bool)
    for a_, i in enumerate(w): told[a_, R["told"][str(i)]] = False
    say("%s, %d people: %s" % (m, len(w), ", ".join(k.replace("_", " ") for k in got)), ", ".join("%.3f" % rr(np.array([v[str(i)] for i in w], float), y, told) for v in got.values()))
for m in R["answers"]:      # the other seven guesses, whole numbers, same 60 people: does it matter whose three answers were read?
    d = R["answers"][m]; w = [i for i in who[:60] if str(i) in d["three_answers"] and str(i) in d["strangers_three"]]; told = np.ones((len(w), 10), bool)
    for a_, i in enumerate(w): told[a_, R["told"][str(i)]] = False
    o, s = (np.round(np.array([d[k][str(i)] for i in w], float)) for k in ("three_answers", "strangers_three"))
    say("%s: points moved by swapping in a stranger's three" % m, "%.2f" % np.abs(o - s)[told].mean(), {"Claude Opus 5.6": ".63", "Claude Sonnet 5.6": ".56"}.get(m, "about .2"))
for m in ("Claude Opus 5.6", "Claude Sonnet 5.6"):      # three answers against eighty, same 60 people, same untold questions
    w, x = arm(m, "eighty_answers"); y = again.loc[w].values.astype(float); told = np.ones((len(w), 10), bool); d = R["answers"][m]["three_answers"]; z = np.array([d[str(i)] for i in w], float)
    for a_, i in enumerate(w): told[a_, R["told"][str(i)]] = False
    say("%s, %d people: three answers, eighty answers" % (m, len(w)), "%.2f, %.2f" % (rr(z, y, told), rr(x, y, told)), ".52, .42" if "Opus" in m else ".48, .38")
w = who[:120]; told = np.ones((120, 10), bool)
for a_, i in enumerate(w): told[a_, R["told"][str(i)]] = False
say("the person with themselves", "%.3f" % rr(first.loc[w].values.astype(float), again.loc[w].values.astype(float), told), ".68")
w, x = arm("Claude Opus 5.6", "eighty_answers"); h = (first.loc[w].values + again.loc[w].values) / 2.0; g6, f6 = gpt.loc[w].values.astype(float), gem.loc[w].values.astype(float)
opus = lambda i: ((cov(x[i], h[i]) + cov(g6[i], h[i])) / 2 + (cov(x[i], h[i]) + cov(f6[i], h[i])) / 2) / (cov(x[i], g6[i]) + cov(x[i], f6[i]))
say("share, Opus 5.6 with each of the two rivals, %d people" % len(w), "%.3f (%s)" % (opus(np.arange(len(w))), ci(boot(opus, len(w)))), "54%, 35 to 72%")
