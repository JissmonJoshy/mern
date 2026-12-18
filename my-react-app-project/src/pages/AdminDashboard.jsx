import { useEffect, useState } from "react";
import api, { imageUrl } from "../api";

const emptyForm = { name: "", description: "", price: "", category: "", stock: "" };
const NO_IMG = "https://picsum.photos/seed/noimage/60/60";

export default function AdminDashboard() {
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [currentImage, setCurrentImage] = useState("");
  const [fileKey, setFileKey] = useState(0); // resets the file input
  const [editId, setEditId] = useState(null);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const loadProducts = async () => {
    try {
      const res = await api.get("/products");
      setProducts(res.data);
    } catch {
      setError("Could not load products");
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleFile = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      setError("Please choose an image file");
      return;
    }
    if (f.size > 2 * 1024 * 1024) {
      setError("Image must be smaller than 2 MB");
      return;
    }
    setError("");
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const resetForm = () => {
    setForm(emptyForm);
    setFile(null);
    setPreview("");
    setCurrentImage("");
    setEditId(null);
    setFileKey((k) => k + 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMsg("");
    setError("");
    setSaving(true);

    const data = new FormData();
    data.append("name", form.name);
    data.append("description", form.description);
    data.append("category", form.category);
    data.append("price", form.price);
    data.append("stock", form.stock || 0);
    if (file) data.append("image", file);

    try {
      if (editId) {
        await api.put(`/products/${editId}`, data);
        setMsg("Product updated");
      } else {
        await api.post("/products", data);
        setMsg("Product added");
      }
      resetForm();
      loadProducts();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed. Make sure you are logged in as admin."
      );
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (p) => {
    setEditId(p._id);
    setForm({
      name: p.name,
      description: p.description || "",
      price: p.price,
      category: p.category || "",
      stock: p.stock,
    });
    setFile(null);
    setPreview("");
    setCurrentImage(p.image || "");
    setFileKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this product?")) return;
    try {
      await api.delete(`/products/${id}`);
      loadProducts();
    } catch (err) {
      setError(err.response?.data?.message || "Delete failed");
    }
  };

  const shownImage = preview || imageUrl(currentImage);

  return (
    <div>
      <h2 className="page-title">Admin Dashboard</h2>

      <div className="stats">
        <div className="stat-box">
          <h3>{products.length}</h3>
          <p>Total Products</p>
        </div>
        <div className="stat-box">
          <h3>{products.filter((p) => p.stock === 0).length}</h3>
          <p>Out of Stock</p>
        </div>
        <div className="stat-box">
          <h3>{new Set(products.map((p) => p.category)).size}</h3>
          <p>Categories</p>
        </div>
      </div>

      <form className="form-card" onSubmit={handleSubmit}>
        <h3>{editId ? "Edit Product" : "Add New Product"}</h3>
        {msg && <p className="success">{msg}</p>}
        {error && <p className="error">{error}</p>}

        <div className="form-grid">
          <input name="name" placeholder="Product name" value={form.name} onChange={handleChange} required />
          <input name="category" placeholder="Category" value={form.category} onChange={handleChange} />
          <input name="price" type="number" min="0" placeholder="Price" value={form.price} onChange={handleChange} required />
          <input name="stock" type="number" min="0" placeholder="Stock" value={form.stock} onChange={handleChange} />

          <div className="full upload-box">
            <label>Product image (JPG, PNG, WEBP, max 2 MB)</label>
            <input
              key={fileKey}
              type="file"
              accept="image/png, image/jpeg, image/webp, image/gif"
              onChange={handleFile}
            />
            {shownImage && (
              <img className="upload-preview" src={shownImage} alt="Preview" />
            )}
            {editId && !file && currentImage && (
              <small>Current image shown. Choose a file only if you want to replace it.</small>
            )}
          </div>

          <textarea name="description" placeholder="Description" value={form.description} onChange={handleChange} className="full" rows="3" />
        </div>

        <div className="form-actions">
          <button className="btn" type="submit" disabled={saving}>
            {saving ? "Saving..." : editId ? "Update Product" : "Add Product"}
          </button>
          {editId && (
            <button className="btn btn-gray" type="button" onClick={resetForm}>
              Cancel
            </button>
          )}
        </div>
      </form>

      <h3 className="section-title">All Products</h3>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Image</th>
              <th>Name</th>
              <th>Category</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.length === 0 && (
              <tr>
                <td colSpan="6" style={{ textAlign: "center" }}>
                  No products yet
                </td>
              </tr>
            )}
            {products.map((p) => (
              <tr key={p._id}>
                <td>
                  <img
                    className="thumb"
                    src={imageUrl(p.image) || NO_IMG}
                    alt={p.name}
                  />
                </td>
                <td>{p.name}</td>
                <td>{p.category}</td>
                <td>₹{p.price}</td>
                <td>{p.stock}</td>
                <td>
                  <button className="btn btn-sm" onClick={() => startEdit(p)}>
                    Edit
                  </button>{" "}
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDelete(p._id)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}