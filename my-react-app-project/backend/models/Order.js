import mongoose from "mongoose";

const itemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
    name: String,
    price: Number,
    qty: Number,
    image: String,
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    items: [itemSchema],
    total: { type: Number, required: true },
    address: {
      fullName: String,
      phone: String,
      address: String,
      city: String,
      pincode: String,
    },
    paymentMethod: { type: String, enum: ["cod", "upi", "card"], required: true },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "refunded"],
      default: "pending",
    },
    status: {
      type: String,
      enum: ["placed", "packed", "in_transit", "out_for_delivery", "delivered", "cancelled"],
      default: "placed",
    },
    history: [
      {
        status: String,
        date: { type: Date, default: Date.now },
        _id: false,
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.model("Order", orderSchema);