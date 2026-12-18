import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    userName: { type: String, default: "" },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true, maxlength: 500, default: "" },
    sentiment: { type: String, enum: ["positive", "neutral", "negative"] },
    sentimentConfidence: { type: Number },
    sentimentSource: { type: String, enum: ["ml", "rating"] },
  },
  { timestamps: true }
);

// one review per user per product
reviewSchema.index({ product: 1, user: 1 }, { unique: true });

export default mongoose.model("Review", reviewSchema);