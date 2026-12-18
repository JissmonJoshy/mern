import express from "express";
import Product from "../models/Product.js";
import { protect, adminOnly } from "../middleware/auth.js";
import { uploadImage, removeImageFile } from "../middleware/upload.js";

const router = express.Router();

// GET /api/products (public)
router.get("/", async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/products/:id (public)
router.get("/:id", async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json(product);
  } catch (err) {
    res.status(400).json({ message: "Invalid product id" });
  }
});

// POST /api/products (admin: add, with optional image file)
router.post("/", protect, adminOnly, uploadImage, async (req, res) => {
  const image = req.file ? `/uploads/${req.file.filename}` : "";
  try {
    const { name, description, price, category, stock } = req.body;
    const product = await Product.create({
      name, description, price, category, stock, image,
    });
    res.status(201).json(product);
  } catch (err) {
    removeImageFile(image); // don't keep the file if saving failed
    res.status(400).json({ message: err.message });
  }
});

// PUT /api/products/:id (admin: edit, image optional)
router.put("/:id", protect, adminOnly, uploadImage, async (req, res) => {
  const newImage = req.file ? `/uploads/${req.file.filename}` : null;
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      removeImageFile(newImage);
      return res.status(404).json({ message: "Product not found" });
    }

    const { name, description, price, category, stock } = req.body;
    const oldImage = product.image;

    product.set({ name, description, price, category, stock });
    if (newImage) product.image = newImage;

    await product.save();
    if (newImage) removeImageFile(oldImage); // delete the replaced file
    res.json(product);
  } catch (err) {
    removeImageFile(newImage);
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/products/:id (admin)
router.delete("/:id", protect, adminOnly, async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    removeImageFile(product.image);
    res.json({ message: "Product deleted" });
  } catch (err) {
    res.status(400).json({ message: "Invalid product id" });
  }
});

export default router;