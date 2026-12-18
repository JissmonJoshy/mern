import express from "express";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import { protect, adminOnly } from "../middleware/auth.js";

const router = express.Router();

const STATUSES = ["placed", "packed", "in_transit", "out_for_delivery", "delivered", "cancelled"];
const METHODS = ["cod", "upi", "card"];

const restock = async (items) => {
  for (const i of items) {
    await Product.updateOne({ _id: i.product }, { $inc: { stock: i.qty } });
  }
};

// POST /api/orders  (logged-in user places an order)
router.post("/", protect, async (req, res) => {
  if (req.user.role === "admin") {
    return res.status(403).json({ message: "Admins cannot place orders" });
  }

  const { items, address, paymentMethod } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: "Your cart is empty" });
  }
  if (!METHODS.includes(paymentMethod)) {
    return res.status(400).json({ message: "Choose a valid payment method" });
  }
  const { fullName, phone, address: line, city, pincode } = address || {};
  if (!fullName || !phone || !line || !city || !pincode) {
    return res.status(400).json({ message: "Please fill in the full delivery address" });
  }

  const taken = []; // stock we already reduced (to undo if something fails)
  try {
    const orderItems = [];

    for (const it of items) {
      const qty = Number(it.qty);
      if (!Number.isInteger(qty) || qty < 1) throw new Error("Invalid quantity");

      // atomic: reduce stock only if enough is available
      const p = await Product.findOneAndUpdate(
        { _id: it.product, stock: { $gte: qty } },
        { $inc: { stock: -qty } },
        { new: true }
      );

      if (!p) {
        const existing = await Product.findById(it.product);
        throw new Error(
          existing
            ? `Not enough stock for ${existing.name} (available: ${existing.stock})`
            : "A product in your cart is no longer available"
        );
      }

      taken.push({ product: p._id, qty });
      orderItems.push({
        product: p._id,
        name: p.name,
        price: p.price, // price comes from the database, not the browser
        qty,
        image: p.image,
      });
    }

    const total = orderItems.reduce((sum, i) => sum + i.price * i.qty, 0);

    const order = await Order.create({
      user: req.user._id,
      items: orderItems,
      total,
      address: { fullName, phone, address: line, city, pincode },
      paymentMethod,
      paymentStatus: paymentMethod === "cod" ? "pending" : "paid",
      history: [{ status: "placed" }],
    });

    res.status(201).json(order);
  } catch (err) {
    await restock(taken);
    res.status(400).json({ message: err.message });
  }
});

// GET /api/orders/my  (user: own orders)
router.get("/my", protect, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/orders  (admin: all orders)
router.get("/", protect, adminOnly, async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("user", "name email")
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/orders/:id/status  (admin only: update delivery status)
router.put("/:id/status", protect, adminOnly, async (req, res) => {
  try {
    const { status } = req.body;
    if (!STATUSES.includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });

    if (order.status === "delivered" || order.status === "cancelled") {
      return res.status(400).json({ message: `Order is already ${order.status}` });
    }
    if (order.status === status) {
      return res.status(400).json({ message: "Order already has this status" });
    }

    if (status === "cancelled") {
      await restock(order.items);
      if (order.paymentStatus === "paid") order.paymentStatus = "refunded";
    }
    if (status === "delivered" && order.paymentMethod === "cod") {
      order.paymentStatus = "paid"; // cash collected on delivery
    }

    order.status = status;
    order.history.push({ status });
    await order.save();

    res.json(order);
  } catch (err) {
    res.status(400).json({ message: "Invalid order id" });
  }
});

// PUT /api/orders/:id/cancel  (user cancels own order, only before shipping)
router.put("/:id/cancel", protect, async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
    if (!order) return res.status(404).json({ message: "Order not found" });

    if (!["placed", "packed"].includes(order.status)) {
      return res.status(400).json({ message: "This order can no longer be cancelled" });
    }

    await restock(order.items);
    if (order.paymentStatus === "paid") order.paymentStatus = "refunded";
    order.status = "cancelled";
    order.history.push({ status: "cancelled" });
    await order.save();

    res.json(order);
  } catch (err) {
    res.status(400).json({ message: "Invalid order id" });
  }
});

export default router;