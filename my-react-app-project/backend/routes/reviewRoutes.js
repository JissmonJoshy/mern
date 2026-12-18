import express from "express";
import mongoose from "mongoose";
import Review from "../models/Review.js";
import Order from "../models/Order.js";
import { protect, adminOnly } from "../middleware/auth.js";
import { analyze } from "../utils/sentiment.js";

const router = express.Router();

// GET /api/reviews/summary (public): average rating per product
router.get("/summary", async (req, res) => {
  try {
    const data = await Review.aggregate([
      { $group: { _id: "$product", avg: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]);
    const map = {};
    data.forEach((d) => {
      map[d._id] = { avg: Math.round(d.avg * 10) / 10, count: d.count };
    });
    res.json(map);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/reviews/product/:id (public)
router.get("/product/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid product id" });
    }
    const reviews = await Review.find({ product: req.params.id }).sort({ createdAt: -1 });
    res.json(reviews);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/reviews/my (user)
router.get("/my", protect, async (req, res) => {
  try {
    const reviews = await Review.find({ user: req.user._id });
    res.json(reviews);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/reviews/all (admin)
router.get("/all", protect, adminOnly, async (req, res) => {
  try {
    const reviews = await Review.find()
      .populate("product", "name")
      .sort({ createdAt: -1 });
    res.json(reviews);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/reviews/analyze-text (admin): try the model on any text
router.post("/analyze-text", protect, adminOnly, async (req, res) => {
  const text = (req.body.text || "").trim();
  if (!text) return res.status(400).json({ message: "Enter some text" });

  const result = await analyze(text, 3);
  if (result.source !== "ml") {
    return res.status(503).json({
      message: "ML service is not running. Start it with: python app.py",
    });
  }
  res.json(result);
});

// POST /api/reviews/analyze-all (admin): analyze old reviews that have no sentiment
router.post("/analyze-all", protect, adminOnly, async (req, res) => {
  try {
    const pending = await Review.find({ sentiment: { $exists: false } });
    let done = 0;
    for (const r of pending) {
      const s = await analyze(r.comment, r.rating);
      r.sentiment = s.sentiment;
      r.sentimentConfidence = s.confidence;
      r.sentimentSource = s.source;
      await r.save();
      done++;
    }
    res.json({ analyzed: done });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/reviews (user): add or update a review, only after delivery
router.post("/", protect, async (req, res) => {
  try {
    if (req.user.role === "admin") {
      return res.status(403).json({ message: "Admins cannot write reviews" });
    }

    const { productId, rating, comment } = req.body;
    const r = Number(rating);

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({ message: "Invalid product" });
    }
    if (!Number.isInteger(r) || r < 1 || r > 5) {
      return res.status(400).json({ message: "Rating must be 1 to 5 stars" });
    }

    const delivered = await Order.exists({
      user: req.user._id,
      status: "delivered",
      "items.product": productId,
    });
    if (!delivered) {
      return res.status(403).json({
        message: "You can review a product only after it has been delivered",
      });
    }

    const text = (comment || "").slice(0, 500);
    const s = await analyze(text, r); // ML prediction

    const review = await Review.findOneAndUpdate(
      { product: productId, user: req.user._id },
      {
        rating: r,
        comment: text,
        userName: req.user.name,
        sentiment: s.sentiment,
        sentimentConfidence: s.confidence,
        sentimentSource: s.source,
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );

    res.status(201).json(review);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/reviews/:id (admin)
router.delete("/:id", protect, adminOnly, async (req, res) => {
  try {
    const review = await Review.findByIdAndDelete(req.params.id);
    if (!review) return res.status(404).json({ message: "Review not found" });
    res.json({ message: "Review deleted" });
  } catch (err) {
    res.status(400).json({ message: "Invalid review id" });
  }
});

export default router;