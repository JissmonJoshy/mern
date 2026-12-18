import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api, { imageUrl } from "../api";
import { Stars } from "../components/Stars";
import ReviewsModal from "../components/ReviewsModal";
import "../components/Reviews.css";
import "./Home.css";

const FALLBACK_IMG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='400' height='300'><rect width='100%' height='100%' fill='#e5e7eb'/><text x='50%' y='50%' fill='#9ca3af' font-family='Arial' font-size='20' text-anchor='middle' dominant-baseline='middle'>No Image</text></svg>`
  );

const onImgError = (e) => {
  e.currentTarget.onerror = null;
  e.currentTarget.src = FALLBACK_IMG;
};

const features = [
  { icon: "🚚", title: "Free Shipping", text: "On orders above ₹999" },
  { icon: "🔒", title: "Secure Payment", text: "100% protected checkout" },
  { icon: "↩️", title: "Easy Returns", text: "7-day return policy" },
  { icon: "🎧", title: "24/7 Support", text: "We are always here" },
];

const categories = [
  { name: "Electronics", img: "https://picsum.photos/seed/electronics/500/400" },
  { name: "Fashion", img: "https://picsum.photos/seed/fashion/500/400" },
  { name: "Home", img: "https://picsum.photos/seed/homedecor/500/400" },
  { name: "Sports", img: "https://picsum.photos/seed/sports/500/400" },
];

export default function Home() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("new");
  const [toast, setToast] = useState("");
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [ratings, setRatings] = useState({});
  const [reviewFor, setReviewFor] = useState(null);

  useEffect(() => {
    api
      .get("/products")
      .then((res) => setProducts(res.data))
      .catch(() => setError("Could not load products. Is the backend running?"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    api
      .get("/reviews/summary")
      .then((res) => setRatings(res.data))
      .catch(() => {});
  }, []);

  const categoryList = useMemo(
    () => ["All", ...new Set(products.map((p) => p.category).filter(Boolean))],
    [products]
  );

  const visible = useMemo(() => {
    let list = products.filter(
      (p) =>
        (category === "All" || p.category === category) &&
        p.name.toLowerCase().includes(search.toLowerCase())
    );
    if (sort === "low") list = [...list].sort((a, b) => a.price - b.price);
    if (sort === "high") list = [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [products, category, search, sort]);

  const showToast = (text) => {
    setToast(text);
    setTimeout(() => setToast(""), 2200);
  };

  const addToCart = (p) => {
    let cart = [];
    try {
      cart = JSON.parse(localStorage.getItem("cart")) || [];
    } catch {
      cart = [];
    }
    const found = cart.find((i) => i._id === p._id);
    if (found) {
      if (found.qty >= p.stock) {
        showToast("No more stock available");
        return;
      }
      found.qty += 1;
      found.stock = p.stock;
    } else {
      cart.push({
        _id: p._id,
        name: p.name,
        price: p.price,
        image: p.image,
        stock: p.stock,
        qty: 1,
      });
    }
    localStorage.setItem("cart", JSON.stringify(cart));
    window.dispatchEvent(new Event("cartUpdated"));
    showToast(`${p.name} added to cart`);
  };

  const scrollToProducts = () =>
    document.getElementById("products")?.scrollIntoView({ behavior: "smooth" });

  const pickCategory = (name) => {
    setCategory(name);
    scrollToProducts();
  };

  const subscribe = (e) => {
    e.preventDefault();
    setSubscribed(true);
    setEmail("");
  };

  return (
    <div className="home">
      {/* ---------- HERO with video ---------- */}
      <section className="hm-hero">
        <video
          className="hm-hero-video"
          autoPlay
          muted
          loop
          playsInline
          poster="https://picsum.photos/seed/heroshop/1600/800"
        >
          <source src="/videos/hero.mp4" type="video/mp4" />
        </video>
        <div className="hm-hero-overlay"></div>

        <div className="hm-hero-content">
          <span className="hm-tag">New Season Sale</span>
          <h1>
            Discover Products <br /> You Will <em>Love</em>
          </h1>
          <p>
            Shop the latest electronics, fashion and home essentials at prices
            you can trust, delivered right to your door.
          </p>
          <div className="hm-hero-buttons">
            <button className="hm-btn hm-btn-primary" onClick={scrollToProducts}>
              Shop Now
            </button>
            <Link to="/register" className="hm-btn hm-btn-outline">
              Create Account
            </Link>
          </div>
        </div>
      </section>

      {/* ---------- Features strip ---------- */}
      <section className="hm-wrap hm-features">
        {features.map((f) => (
          <div className="hm-feature" key={f.title}>
            <span className="hm-feature-icon">{f.icon}</span>
            <div>
              <h4>{f.title}</h4>
              <p>{f.text}</p>
            </div>
          </div>
        ))}
      </section>

      {/* ---------- Categories ---------- */}
      <section className="hm-wrap">
        <div className="hm-heading">
          <h2>Shop by Category</h2>
          <p>Find exactly what you are looking for</p>
        </div>
        <div className="hm-categories">
          {categories.map((c) => (
            <div
              className="hm-cat"
              key={c.name}
              onClick={() => pickCategory(c.name)}
            >
              <img src={c.img} alt={c.name} onError={onImgError} loading="lazy" />
              <div className="hm-cat-label">
                <h3>{c.name}</h3>
                <span>Explore →</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Products ---------- */}
      <section className="hm-wrap" id="products">
        <div className="hm-heading">
          <h2>Our Products</h2>
          <p>Fresh picks added by our store</p>
        </div>

        <div className="hm-toolbar">
          <input
            type="text"
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="new">Newest</option>
            <option value="low">Price: Low to High</option>
            <option value="high">Price: High to Low</option>
          </select>
        </div>

        <div className="hm-chips">
          {categoryList.map((c) => (
            <button
              key={c}
              className={`hm-chip ${category === c ? "active" : ""}`}
              onClick={() => setCategory(c)}
            >
              {c}
            </button>
          ))}
        </div>

        {loading && (
          <div className="hm-products">
            {[1, 2, 3, 4].map((n) => (
              <div className="hm-skeleton" key={n}></div>
            ))}
          </div>
        )}

        {error && <p className="hm-error">{error}</p>}

        {!loading && !error && visible.length === 0 && (
          <p className="hm-empty">No products found.</p>
        )}

        <div className="hm-products">
          {visible.map((p) => (
            <article className="hm-product" key={p._id}>
              <div className="hm-product-img">
                <img
                  src={imageUrl(p.image) || FALLBACK_IMG}
                  alt={p.name}
                  onError={onImgError}
                  loading="lazy"
                />
                {p.stock === 0 && <span className="hm-badge out">Sold out</span>}
                {p.stock > 0 && p.stock <= 5 && (
                  <span className="hm-badge low">Only {p.stock} left</span>
                )}
              </div>
              <div className="hm-product-body">
                <small>{p.category}</small>
                <h3>{p.name}</h3>

                <div className="rate-line">
                  <Stars value={ratings[p._id]?.avg || 0} />
                  {ratings[p._id] ? (
                    <span>
                      {ratings[p._id].avg} ({ratings[p._id].count})
                    </span>
                  ) : (
                    <span>No reviews</span>
                  )}
                  <button className="link-btn" onClick={() => setReviewFor(p)}>
                    Reviews
                  </button>
                </div>

                <p className="hm-desc">{p.description}</p>
                <div className="hm-product-foot">
                  <strong>₹{p.price}</strong>
                  <button
                    className="hm-btn hm-btn-primary hm-btn-sm"
                    disabled={p.stock === 0}
                    onClick={() => addToCart(p)}
                  >
                    {p.stock === 0 ? "Unavailable" : "Add to Cart"}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ---------- Promo banner ---------- */}
      <section className="hm-wrap">
        <div className="hm-promo">
          <div className="hm-promo-text">
            <span className="hm-tag">Limited Offer</span>
            <h2>Up to 40% off on selected items</h2>
            <p>Grab your favourites before the sale ends this week.</p>
            <button className="hm-btn hm-btn-light" onClick={scrollToProducts}>
              View Deals
            </button>
          </div>
          <img
            src="https://picsum.photos/seed/promo/700/450"
            alt="Special offer"
            onError={onImgError}
            loading="lazy"
          />
        </div>
      </section>

      {/* ---------- Newsletter ---------- */}
      <section className="hm-wrap">
        <div className="hm-news">
          <h2>Join our newsletter</h2>
          <p>Get updates on new products and exclusive offers.</p>
          {subscribed ? (
            <p className="hm-thanks">Thank you for subscribing!</p>
          ) : (
            <form onSubmit={subscribe}>
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <button className="hm-btn hm-btn-primary" type="submit">
                Subscribe
              </button>
            </form>
          )}
        </div>
      </section>

      {reviewFor && (
        <ReviewsModal product={reviewFor} onClose={() => setReviewFor(null)} />
      )}

      {toast && <div className="hm-toast">{toast}</div>}
    </div>
  );
}