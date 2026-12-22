# Movie Review Sentiment

Reads a movie review and predicts whether it's positive or negative. It's right about **88.7%** of the time on reviews it hasn't seen.

I built it to learn the basics of text classification, so it's one short, commented notebook: [`main.ipynb`](main.ipynb).

## How it works

1. **Load** the IMDb review dataset with pandas.
2. **Turn words into numbers** by counting how often each word appears, ignoring common English words such as "the".
3. **Split** the data: 70% to learn from and 30% to test on.
4. **Train** a logistic regression model, which learns how strongly each word points to a good or bad review.
5. **Check it** with an accuracy score and a confusion matrix.

The notebook also charts the balance of positive and negative reviews and the 20 most common words.

## Try your own review

Run the notebook, then call:

```python
predict_review("This movie was absolutely fantastic, I loved every moment!")
# Positive 😊
```

## Where it goes wrong

The model counts words without understanding their order, so negation confuses it. It calls this review negative:

> This movie was absolutely fantastic, I never hated any moment!

Looking at pairs of words, or using a model that reads whole sentences, would help.

## Run it

```bash
git clone https://github.com/Anasarfeen123/Movie_prediction_AI.git
cd Movie_prediction_AI
pip install -r requirements.txt notebook
jupyter notebook main.ipynb
```

The dataset is included as `IMDB Dataset.csv`.
