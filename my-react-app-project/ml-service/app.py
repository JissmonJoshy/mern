import joblib
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

model = joblib.load("sentiment_model.joblib")


@app.get("/")
def home():
    return "Sentiment service is running"


@app.post("/predict")
def predict():
    data = request.get_json(silent=True) or {}
    text = str(data.get("text", "")).strip()

    if not text:
        return jsonify({"message": "text is required"}), 400

    text = text[:1000]
    probs = model.predict_proba([text])[0]
    classes = model.classes_
    best = probs.argmax()

    return jsonify(
        {
            "sentiment": str(classes[best]),
            "confidence": round(float(probs[best]), 3),
            "scores": {str(c): round(float(p), 3) for c, p in zip(classes, probs)},
        }
    )


if __name__ == "__main__":
    app.run(port=8000, debug=False)