import React from "react";
import { Drawer } from "antd";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { DeleteOutlined, ShoppingOutlined } from "@ant-design/icons";
import { formatPrice } from "../../functions/apiConfig";

const SideDrawer = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { cart, drawer, currency } = useSelector((state) => ({ ...state }));

  const closeDrawer = () => dispatch({ type: "SET_VISIBLE", payload: false });

  const updateQty = (index, delta) => {
    const next = [...cart];
    const item = next[index];
    if (!item) return;
    const maxQty = Number(item.quantity || 99);
    const nextQty = Math.max(1, Math.min(maxQty, Number(item.count || 1) + delta));
    next[index] = { ...item, count: nextQty };
    localStorage.setItem("cart", JSON.stringify(next));
    dispatch({ type: "ADD_TO_CART", payload: next });
  };

  const removeItem = (index) => {
    const next = cart.filter((_, i) => i !== index);
    localStorage.setItem("cart", JSON.stringify(next));
    dispatch({ type: "ADD_TO_CART", payload: next });
  };

  const subtotal = (cart || []).reduce(
    (sum, p) => sum + Number(p.price || 0) * Number(p.count || 1),
    0
  );

  return (
    <Drawer
      width={typeof window !== "undefined" && window.innerWidth < 520 ? 320 : 440}
      title={`Your Atelier Bag (${(cart || []).reduce((s, i) => s + Number(i.count || 1), 0)})`}
      onClose={closeDrawer}
      open={drawer}
      visible={drawer}
    >
      <div className="d-flex flex-column h-100">
        {/* Free Express Courier Banner */}
        <div
          className="mb-3 p-3"
          style={{
            borderRadius: 8,
            border: "1px solid rgba(217,188,140,0.2)",
            background: "rgba(217,188,140,0.06)",
            fontSize: 12.5,
            color: "#efe1c6",
          }}
        >
          {subtotal >= 500
            ? "Complimentary Insured White-Glove Express Courier unlocked."
            : `Add ${formatPrice(500 - subtotal, currency)} more for complimentary express courier.`}
        </div>

        {!cart || cart.length === 0 ? (
          <div className="text-center my-auto py-5">
            <ShoppingOutlined style={{ fontSize: 40, color: "#d9bc8c", marginBottom: 14 }} />
            <h4 style={{ fontSize: 22 }}>Your Bag Is Empty</h4>
            <p style={{ color: "#a79ab7", fontSize: 13.5, marginBottom: 20 }}>
              Explore our curated collection of timepieces, leather, and tailoring.
            </p>
            <button
              type="button"
              className="vsp-btn-gold"
              onClick={() => {
                closeDrawer();
                navigate("/shop");
              }}
            >
              Explore Collection
            </button>
          </div>
        ) : (
          <>
            <div className="flex-grow-1" style={{ overflowY: "auto" }}>
              {cart.map((p, idx) => (
                <div
                  key={`${p._id}-${p.color}-${p.size}-${idx}`}
                  className="d-flex align-items-center mb-3 p-2"
                  style={{
                    gap: 12,
                    borderRadius: 10,
                    border: "1px solid rgba(217,188,140,0.14)",
                    background: "rgba(255,255,255,0.02)",
                  }}
                >
                  <img
                    src={p.images?.[0]?.url || "/images/brands/rolex-daytona.jpg"}
                    alt={p.title}
                    className="vsp-thumb-stage"
                    style={{ width: 68, height: 68 }}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = "/images/brands/rolex-daytona.jpg";
                    }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: "#f6f2ea" }} className="text-truncate">
                      {p.title}
                    </div>
                    <div style={{ fontSize: 11.5, color: "#a79ab7" }}>
                      {p.color || "Black"} {p.size ? `· ${p.size}` : ""}
                    </div>
                    <div className="d-flex align-items-center justify-content-between mt-2">
                      <div className="d-inline-flex align-items-center" style={{ border: "1px solid rgba(217,188,140,0.24)", borderRadius: 4 }}>
                        <button
                          type="button"
                          onClick={() => updateQty(idx, -1)}
                          style={{ background: "transparent", color: "#f6f2ea", padding: "2px 8px", cursor: "pointer" }}
                        >
                          −
                        </button>
                        <span className="tabular-nums px-2" style={{ fontSize: 12 }}>{p.count}</span>
                        <button
                          type="button"
                          onClick={() => updateQty(idx, 1)}
                          style={{ background: "transparent", color: "#f6f2ea", padding: "2px 8px", cursor: "pointer" }}
                        >
                          +
                        </button>
                      </div>
                      <span className="tabular-nums" style={{ color: "#efe1c6", fontWeight: 600, fontSize: 13.5 }}>
                        {formatPrice(p.price * p.count, currency)}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(idx)}
                    style={{ background: "transparent", color: "#e36576", cursor: "pointer", padding: 6 }}
                    aria-label="Remove item"
                  >
                    <DeleteOutlined />
                  </button>
                </div>
              ))}
            </div>

            <div className="pt-3 mt-3" style={{ borderTop: "1px solid rgba(217,188,140,0.18)" }}>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <span style={{ color: "#a79ab7", textTransform: "uppercase", letterSpacing: "0.12em", fontSize: 12 }}>
                  Estimated Subtotal
                </span>
                <span className="tabular-nums" style={{ fontSize: 20, fontWeight: 600, color: "#efe1c6" }}>
                  {formatPrice(subtotal, currency)}
                </span>
              </div>
              <Link to="/cart" onClick={closeDrawer} className="vsp-btn-gold w-100">
                Review Bag & Checkout
              </Link>
            </div>
          </>
        )}
      </div>
    </Drawer>
  );
};

export default SideDrawer;
