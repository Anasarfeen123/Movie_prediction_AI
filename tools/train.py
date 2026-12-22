"""Trains the review reader and writes site/model.json.

    pip install -r requirements.txt
    python3 tools/train.py        (about a minute)

It counts single words and pairs of words, so "not good" is different from "good".
"""
import hashlib, html, json, pathlib, re, sys, warnings
import numpy as np, pandas as pd, scipy.sparse as sp
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression

warnings.filterwarnings('ignore', category=FutureWarning)
ROOT = pathlib.Path(__file__).parent.parent
KEEP = 20000   # words and pairs kept, so the page stays small
TOKEN = re.compile(r"[a-z]+(?:'[a-z]+)?|[!?]|\d+(?:/\d+)?")

def clean(text): return re.sub(r'\s+', ' ', re.sub(r'<br\s*/?>', ' ', html.unescape(text))).strip()
def features(text):
    words = TOKEN.findall(text.lower().replace('’', "'"))
    return words + [f'{a} {b}' for a, b in zip(words, words[1:])]
def sentences(text): return [s for s in re.split(r'(?<=[.!?])\s+', text) if 2 < len(s.split()) < 30]

def load():
    d = pd.read_csv(ROOT / 'IMDB Dataset.csv'); d['review'] = d.review.map(clean)
    d = d.drop_duplicates('review').reset_index(drop=True)   # 422 rows are repeats
    d['good'] = (d.sentiment == 'positive').astype(int)
    # The split depends only on the text, so the test reviews are the same on every computer.
    d['part'] = d.review.map(lambda t: int(hashlib.md5(t.encode()).hexdigest(), 16) % 10)
    return d
def fit(X, y, weight): return LogisticRegression(C=10, max_iter=300, solver='liblinear', random_state=1).fit(X, y, sample_weight=weight)

if __name__ == '__main__':
    data = load(); train, test = data[data.part >= 2], data[data.part < 2]
    # The first and last sentences of each review count too, at a lower weight, so short reviews work better.
    texts, y, weight = list(train.review), list(train.good), [1.0] * len(train)
    for text, good in zip(train.review, train.good):
        s = sentences(text)
        for one in sorted({s[0], s[-1]}) if s else []: texts.append(one); y.append(good); weight.append(0.3)
    full = len(train); y, weight = np.array(y), np.array(weight)
    wide = TfidfVectorizer(analyzer=features, min_df=5, binary=True).fit(texts[:full]); X = wide.transform(texts)
    strength = abs(fit(X, y, weight).coef_[0]) * np.sqrt(np.asarray(X.power(2).sum(0)).ravel())
    names = wide.get_feature_names_out(); kept = sorted(names[np.argsort(-strength)[:KEEP]])
    small = TfidfVectorizer(analyzer=features, vocabulary=kept, binary=True).fit(texts[:full]); model = fit(small.transform(texts), y, weight)

    def chance(items): return model.predict_proba(small.transform(items))[:, 1]
    p, good = chance(test.review), test.good.values; sure = (p <= .3) | (p >= .7)
    last = [(s[-1], g) for t, g in zip(test.review, good) if (s := sentences(t))]; q = chance([t for t, _ in last])
    tricky = json.loads((ROOT / 'tests/tricky.json').read_text()); r = chance([t for t, _ in tricky])
    report = {'reviews': len(data), 'trained': full, 'tested': len(test), 'accuracy': round(float(((p > .5) == good).mean()), 4),
              'sure': round(float(sure.mean()), 4), 'sureAccuracy': round(float(((p > .5) == good)[sure].mean()), 4),
              'sentence': round(float(((q > .5) == np.array([g for _, g in last])).mean()), 4),
              'tricky': [int(sum((v > .5) == g for v, (_, g) in zip(r, tricky))), len(tricky)]}
    print(json.dumps(report)); print('missed:', [t for v, (t, g) in zip(r, tricky) if (v > .5) != g])
    table = {w: [int(round(i * 100)), int(round(c * 100))] for w, i, c in zip(kept, small.idf_, model.coef_[0])}
    out = {'report': report, 'start': round(float(model.intercept_[0]), 4), 'words': ';'.join(f'{w},{i},{c}' for w, (i, c) in table.items())}
    (ROOT / 'site/model.json').write_text(json.dumps(out, separators=(',', ':')))
    # A few real answers, so the tests can check that the page reads reviews the same way.
    pick = [t for t, _ in tricky] + list(test.review[:20])
    (ROOT / 'tests/answers.json').write_text(json.dumps([[t, round(float(v), 4)] for t, v in zip(pick, chance(pick))], ensure_ascii=False))
