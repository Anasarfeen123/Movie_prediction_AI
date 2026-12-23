<div align="center">

# Pull Quote

Paste a film review. Pull Quote works out whether it's good or bad, shows the words that decided it, and prints them on a poster.

[![Try it in your browser](https://img.shields.io/badge/Try%20it%20in%20your%20browser-a84b00?style=for-the-badge)](https://anasarfeen123.github.io/Movie_prediction_AI/)

[![Licence: MIT](https://img.shields.io/badge/licence-MIT-59636e)](LICENSE)

![A review of a film on the left, and a yellow poster made from its strongest words on the right](docs/screenshot.png)

</div>

## What it does

- **Reads as you type.** Nothing you write leaves your device.
- **Shows its reasons.** Each word is shaded by how hard it pulled the answer towards good or bad.
- **Makes a poster** from the writer's own words, which you can save as an image.
- **Says when it can't tell.**

## How good is it?

I tested it once, on reviews it had never seen:

| Test | Right |
|---|---|
| 9,797 full reviews | 91.2% |
| The 89% of those where it was sure | 95.1% |
| The last sentence of each review, alone | 76.2% |
| 30 short, tricky lines I wrote | 21 of 30 |

It counts words and pairs of words, so it knows "not good" from "good". It doesn't understand them. It misses "Not a single dull moment", "This isn't bad" and most sarcasm, and it only knows English.

## How it works

1. `tools/train.py` reads the IMDb reviews, drops 422 repeats, and sets a fifth aside for testing.
2. It learns a weight for each word and pair with logistic regression. The first and last sentences of each review count as extra, lighter examples, which helps with short reviews.
3. It keeps the 20,000 that matter most and saves them in `site/model.json` (143 KB zipped).
4. `site/reader.js` does the same sums in the browser. A test checks that both give the same answers.

## Where it started

[`main.ipynb`](main.ipynb) is my first version, a short notebook for learning text classification. It reports 88.7%, but it built its word list before splitting the reviews, and some reviews appear twice. Tested the new way, it gets 88.1%.

## Run it

```bash
git clone https://github.com/Anasarfeen123/Movie_prediction_AI.git
cd Movie_prediction_AI
python3 -m http.server -d site     # then open http://localhost:8000
npm test
```

To train it again:

```bash
pip install -r requirements.txt
python3 tools/train.py
```

## Credits

Made by Anas Arfeen. The code is [MIT licensed](LICENSE). The reviews come from the [Large Movie Review Dataset](https://ai.stanford.edu/~amaas/data/sentiment/) (Maas et al., 2011) and belong to their writers, so the licence doesn't cover them. The fonts are under the SIL Open Font License.
