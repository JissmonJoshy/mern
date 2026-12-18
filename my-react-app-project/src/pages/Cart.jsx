import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { imageUrl } from "../api";

const readCart = () => {
  try {
    return JSON.parse(localStorage.getItem("cart")) || [];
  } catch {
    return [];
  }
};

const readUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user"));
  } catch {
    return null;
  }
};

const emptyAddress = { fullName: "", phone: "", address: "", city: "", pincode: "" };
const emptyCard = { number: "", name: "", expiry: "", cvv: "" };

export default function Cart() {
  const [cart, setCart] = useState(readCart);
  const [msg, setMsg] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState("cart"); // "cart" or "checkout"
  const [address, setAddress] = useState({
    ...emptyAddress,
    fullName: readUser()?.name || "",
  });
  const [method, setMethod] = useState("cod");
  const [upiId, setUpiId] = useState("");
  const [card, setCard] = useState(emptyCard);
  const navigate = useNavigate();

  const save = (items) => {
    setCart(items);
    localStorage.setItem("cart", JSON.stringify(items));
    window.dispatchEvent(new Event("cartUpdated"));
  };

  // On open: refresh stock and price from the database
  useEffect(() => {
    const current = readCart();
    if (current.length === 0) return;

    api
      .get("/products")
      .then((res) => {
        const products = res.data;
        let changed = false;

        const synced = current
          .map((item) => {
            const p = products.find((x) => x._id === item._id);
            if (!p || p.stock === 0) {
              changed = true;
              return null;
            }
            const qty = Math.min(item.qty, p.stock);
            if (qty !== item.qty) changed = true;
            return { ...item, name: p.name, price: p.price, image: p.image, stock: p.stock, qty };
          })
          .filter(Boolean);

        if (changed) {
          setNotice("Some items were updated or removed because of available stock.");
        }
        save(synced);
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const changeQty = (id, change) => {
    setMsg("");
    setNotice("");
    save(
      cart.map((i) => {
        if (i._id !== id) return i;
        const max = i.stock ?? Infinity;
        const next = i.qty + change;
        if (next > max) {
          setNotice(`Only ${max} in stock for ${i.name}.`);
          return i;
        }
        return { ...i, qty: Math.max(1, next) };
      })
    );
  };

  const removeItem = (id) => save(cart.filter((i) => i._id !== id));

  const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);

  const goCheckout = () => {
    const user = readUser();
    if (!localStorage.getItem("token") || !user) {
      navigate("/login", { state: { from: "/cart" } });
      return;
    }
    if (user.role === "admin") {
      setMsg("Admin accounts cannot place orders. Use a user account.");
      return;
    }
    setMsg("");
    setStep("checkout");
  };

  const handleAddr = (e) => setAddress({ ...address, [e.target.name]: e.target.value });
  const handleCard = (e) => {
    let { name, value } = e.target;
    if (name === "number") {
      value = value.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim();
    }
    if (name === "expiry") {
      value = value.replace(/\D/g, "").slice(0, 4);
      if (value.length > 2) value = value.slice(0, 2) + "/" + value.slice(2);
    }
    if (name === "cvv") value = value.replace(/\D/g, "").slice(0, 3);
    setCard({ ...card, [name]: value });
  };

  // checks the browser-only payment fields (nothing here is sent to the server)
  const validatePayment = () => {
    if (method === "upi" && !/^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(upiId.trim())) {
      return "Enter a valid UPI ID, for example name@okbank";
    }
    if (method === "card") {
      if (card.number.replace(/\s/g, "").length !== 16) return "Card number must be 16 digits";
      if (!card.name.trim()) return "Enter the name on the card";
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(card.expiry)) return "Expiry must be MM/YY";
      if (card.cvv.length !== 3) return "CVV must be 3 digits";
    }
    return "";
  };

  const placeOrder = async (e) => {
    e.preventDefault();
    setMsg("");

    if (!/^\d{10}$/.test(address.phone)) return setMsg("Phone number must be 10 digits");
    if (!/^\d{6}$/.test(address.pincode)) return setMsg("Pincode must be 6 digits");
    const payError = validatePayment();
    if (payError) return setMsg(payError);

    setLoading(true);
    try {
      await api.post("/orders", {
        items: cart.map((i) => ({ product: i._id, qty: i.qty })),
        address,
        paymentMethod: method, // only the method name is sent, never card details
      });
      save([]);
      navigate("/orders");
    } catch (err) {
      setMsg(err.response?.data?.message || "Could not place order");
    } finally {
      setLoading(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="empty-box">
        <h2>Your cart is empty</h2>
        {notice && <p className="error">{notice}</p>}
        <p>Add some products to get started.</p>
        <Link to="/" className="btn">Continue Shopping</Link>
      </div>
    );
  }

  const summary = (
    <div className="summary">
      <h3>Order Summary</h3>
      {step === "checkout" &&
        cart.map((i) => (
          <div className="summary-row" key={i._id}>
            <span>{i.name} × {i.qty}</span>
            <span>₹{i.price * i.qty}</span>
          </div>
        ))}
      <div className="summary-row">
        <span>Items</span>
        <span>{cart.reduce((n, i) => n + i.qty, 0)}</span>
      </div>
      <div className="summary-row total">
        <span>Total</span>
        <span>₹{total}</span>
      </div>
      {msg && <p className="error">{msg}</p>}

      {step === "cart" ? (
        <button className="btn btn-block" onClick={goCheckout}>
          Proceed to Checkout
        </button>
      ) : (
        <button className="btn btn-block" type="submit" form="checkout-form" disabled={loading}>
          {loading
            ? "Placing order..."
            : method === "cod"
            ? "Place Order"
            : `Pay ₹${total} & Place Order`}
        </button>
      )}
    </div>
  );

  return (
    <div>
      <h2 className="page-title">{step === "cart" ? "Shopping Cart" : "Checkout"}</h2>
      {notice && <p className="error">{notice}</p>}

      <div className="cart-layout">
        {step === "cart" ? (
          <div className="cart-items">
            {cart.map((item) => (
              <div className="cart-item" key={item._id}>
                <img
                  src={imageUrl(item.image) || "https://picsum.photos/seed/noimage/120/120"}
                  alt={item.name}
                />
                <div className="cart-info">
                  <h4>{item.name}</h4>
                  <p className="price">₹{item.price}</p>
                  <div className="qty">
                    <button onClick={() => changeQty(item._id, -1)}>-</button>
                    <span>{item.qty}</span>
                    <button
                      onClick={() => changeQty(item._id, 1)}
                      disabled={item.stock !== undefined && item.qty >= item.stock}
                    >
                      +
                    </button>
                  </div>
                  {item.stock !== undefined && <small>{item.stock} available</small>}
                </div>
                <div className="cart-right">
                  <strong>₹{item.price * item.qty}</strong>
                  <button className="btn btn-danger btn-sm" onClick={() => removeItem(item._id)}>
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <form id="checkout-form" className="form-card" onSubmit={placeOrder}>
            <h3>Delivery Address</h3>
            <div className="form-grid">
              <input name="fullName" placeholder="Full name" value={address.fullName} onChange={handleAddr} required />
              <input name="phone" placeholder="Phone (10 digits)" value={address.phone} onChange={handleAddr} required />
              <input name="address" placeholder="House, street, area" value={address.address} onChange={handleAddr} className="full" required />
              <input name="city" placeholder="City" value={address.city} onChange={handleAddr} required />
              <input name="pincode" placeholder="Pincode (6 digits)" value={address.pincode} onChange={handleAddr} required />
            </div>

            <h3 style={{ marginTop: 10 }}>Payment Method</h3>
            <div className="pay-options">
              {[
                { id: "cod", label: "Cash on Delivery", hint: "Pay when you receive" },
                { id: "upi", label: "UPI", hint: "Google Pay, PhonePe, Paytm" },
                { id: "card", label: "Credit / Debit Card", hint: "Visa, Mastercard, RuPay" },
              ].map((m) => (
                <label key={m.id} className={`pay-opt ${method === m.id ? "active" : ""}`}>
                  <input
                    type="radio"
                    name="method"
                    checked={method === m.id}
                    onChange={() => setMethod(m.id)}
                  />
                  <div>
                    <strong>{m.label}</strong>
                    <small>{m.hint}</small>
                  </div>
                </label>
              ))}
            </div>

            {method === "upi" && (
              <div className="pay-extra">
                <input placeholder="UPI ID (example: name@okbank)" value={upiId} onChange={(e) => setUpiId(e.target.value)} />
              </div>
            )}

            {method === "card" && (
              <div className="pay-extra">
                <input name="number" placeholder="Card number" value={card.number} onChange={handleCard} inputMode="numeric" />
                <input name="name" placeholder="Name on card" value={card.name} onChange={handleCard} />
                <div className="form-grid">
                  <input name="expiry" placeholder="MM/YY" value={card.expiry} onChange={handleCard} />
                  <input name="cvv" placeholder="CVV" value={card.cvv} onChange={handleCard} type="password" inputMode="numeric" />
                </div>
              </div>
            )}

            {method !== "cod" && (
              <small className="pay-note">
                Demo payment: nothing is charged and card details are never saved or sent to the server.
              </small>
            )}

            <button type="button" className="btn btn-gray btn-sm" style={{ marginTop: 14 }} onClick={() => setStep("cart")}>
              ← Back to cart
            </button>
          </form>
        )}

        {summary}
      </div>
    </div>
  );
}