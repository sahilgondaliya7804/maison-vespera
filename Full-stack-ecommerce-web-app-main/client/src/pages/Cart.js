import React from "react";
import { useSelector, useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import ProductCardInCheckout from "../components/cards/ProductCardInCheckout";
import { userCart } from "../functions/user";
import { formatPrice } from "../functions/apiConfig";

const Cart = () => {
  const { cart, user, currency } = useSelector((state) => ({ ...state }));
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const getTotal = () =>
    (cart || []).reduce((sum, item) => sum + Number(item.count || 1) * Number(item.price || 0), 0);

  const saveOrderToDb = async (isCod = false) => {
    try {
      dispatch({ type: "COD", payload: isCod });
      const res = await userCart(cart, user.token);
      if (res.data?.ok) {
        navigate("/checkout");
      }
    } catch (err) {
      toast.error(err?.response?.data?.err || "Please sign in again to proceed.", { theme: "dark" });
    }
  };

  return (
    <div className="vsp-container py-4">
      <div className="vsp-section-head">
        <div>
          <span className="vsp-eyebrow">Atelier Selection</span>
          <h1 className="vsp-section-title">Your Shopping Bag ({(cart || []).length})</h1>
        </div>
        <Link to="/shop" className="vsp-btn-outline">
          Continue Browsing
        </Link>
      </div>

      {!cart || cart.length === 0 ? (
        <div className="vsp-panel text-center py-5">
          <h3 style={{ fontSize: 28 }}>Your Shopping Bag Is Currently Empty</h3>
          <p style={{ color: "#a79ab7", marginBottom: 24 }}>
            Discover our latest horology, leather goods, and cashmere tailoring.
          </p>
          <Link to="/shop" className="vsp-btn-gold">Explore Collection</Link>
        </div>
      ) : (
        <div className="row" style={{ rowGap: 28 }}>
          <div className="col-lg-8">
            <div className="vsp-panel p-0" style={{ overflowX: "auto" }}>
              <table className="vsp-table">
                <thead>
                  <tr>
                    <th>Piece</th>
                    <th>Edition</th>
                    <th>Unit Price</th>
                    <th>Finish</th>
                    <th>Quantity</th>
                    <th className="text-center">Courier</th>
                    <th>Subtotal</th>
                    <th className="text-center">Remove</th>
                  </tr>
                </thead>
                <tbody>
                  {cart.map((p, idx) => (
                    <ProductCardInCheckout key={`${p._id}-${idx}`} product={p} index={idx} />
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="col-lg-4">
            <div className="vsp-panel" style={{ position: "sticky", top: 96 }}>
              <span className="vsp-eyebrow">Acquisition Summary</span>
              <h3 style={{ fontSize: 26, margin: "8px 0 18px" }}>Order Breakdown</h3>

              <div className="d-flex flex-column mb-3" style={{ gap: 10 }}>
                {cart.map((c, i) => (
                  <div key={i} className="d-flex justify-content-between" style={{ fontSize: 13.5 }}>
                    <span style={{ color: "#cfc5dc" }}>
                      {c.title} × {c.count}
                    </span>
                    <span className="tabular-nums" style={{ color: "#f6f2ea" }}>
                      {formatPrice(c.price * c.count, currency)}
                    </span>
                  </div>
                ))}
              </div>

              <div
                className="d-flex justify-content-between align-items-center py-3 my-3"
                style={{ borderTop: "1px solid rgba(217,188,140,0.16)", borderBottom: "1px solid rgba(217,188,140,0.16)" }}
              >
                <span style={{ color: "#a79ab7", textTransform: "uppercase", fontSize: 12, letterSpacing: "0.12em" }}>
                  Total
                </span>
                <span className="tabular-nums" style={{ fontSize: 24, fontWeight: 600, color: "#efe1c6" }}>
                  {formatPrice(getTotal(), currency)}
                </span>
              </div>

              <div
                className="mb-3 p-2 text-center"
                style={{
                  borderRadius: 6,
                  background: "rgba(217,188,140,0.08)",
                  border: "1px solid rgba(217,188,140,0.18)",
                  fontSize: 12,
                  color: "#d9bc8c",
                }}
              >
                Apply privilege code <strong>VESPERA20</strong> at checkout for 20% off
              </div>

              {user && user.token ? (
                <div className="d-flex flex-column" style={{ gap: 10 }}>
                  <button type="button" onClick={() => saveOrderToDb(false)} className="vsp-btn-gold w-100">
                    Checkout with UPI / Card Vault
                  </button>
                  <button type="button" onClick={() => saveOrderToDb(true)} className="vsp-btn-outline w-100">
                    White-Glove Cash on Delivery
                  </button>
                </div>
              ) : (
                <Link to="/login" className="vsp-btn-gold w-100">
                  Sign In to Complete Acquisition
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Cart;
