import glob
import joblib
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.metrics import classification_report, accuracy_score

# 1. Load the dataset
files = glob.glob("data/*.csv")
if not files:
    raise SystemExit("No CSV found. Put the Kaggle file inside ml-service/data")

df = pd.read_csv(files[0])
print("File:", files[0])
print("Columns:", df.columns.tolist())
print("Rows:", len(df))

# 2. Clean
df = df.dropna(subset=["Review Text", "Rating"])
df["text"] = (df["Title"].fillna("") + ". " + df["Review Text"]).str.strip()


# 3. Make labels from star rating
def label(r):
    if r >= 4:
        return "positive"
    if r == 3:
        return "neutral"
    return "negative"


df["sentiment"] = df["Rating"].apply(label)
print("\nClass counts:")
print(df["sentiment"].value_counts())

# 4. Split into train and test
X_train, X_test, y_train, y_test = train_test_split(
    df["text"],
    df["sentiment"],
    test_size=0.2,
    random_state=42,
    stratify=df["sentiment"],
)

# 5. Model: TF-IDF turns text into numbers, Logistic Regression classifies
model = Pipeline(
    [
        ("tfidf", TfidfVectorizer(lowercase=True, ngram_range=(1, 2), min_df=2, max_features=50000)),
        ("clf", LogisticRegression(max_iter=1000, class_weight="balanced")),
    ]
)

print("\nTraining...")
model.fit(X_train, y_train)

# 6. Evaluate
pred = model.predict(X_test)
print("\nAccuracy:", round(accuracy_score(y_test, pred), 3))
print(classification_report(y_test, pred))

# 7. Save
joblib.dump(model, "sentiment_model.joblib")
print("Saved: sentiment_model.joblib")