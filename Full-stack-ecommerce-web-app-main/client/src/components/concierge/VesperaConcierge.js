import React, { useState } from "react";
import { Drawer } from "antd";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { CrownOutlined, SendOutlined, ShoppingOutlined } from "@ant-design/icons";
import { fetchProductsByFilter } from "../../functions/product";
import { formatPrice } from "../../functions/apiConfig";
import { addItemToCart } from "../../functions/cartUtils";

const QUICK_PROMPTS = [
  { label: "Evening Watches", query: "Watch" },
  { label: "Gifts under ₹1,00,000", maxUsd: 1190 },
  { label: "Cashmere & Shawls", query: "Cashmere" },
  { label: "Oud & Fragrance", query: "Extrait" },
  { label: "Ahmedabad Salon Info", type: "salon" },
];

const VesperaConcierge = () => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([
    {
      from: "concierge",
      text: "Welcome to Maison Vespera Ahmedabad. I am your Private Stylist & Concierge. Ask for gift pairings, horology advice, UPI privilege codes, or salon visits.",
      products: [],
    },
  ]);
  const [thinking, setThinking] = useState(false);
  const { currency } = useSelector((state) => ({ ...state }));
  const dispatch = useDispatch();

  const handlePrompt = async (promptText, options = {}) => {
    const userMsg = { from: "user", text: promptText };
    setMessages((prev) => [...prev, userMsg]);
    setThinking(true);

    try {
      if (options.type === "salon" || /address|ahmedabad|phone|contact|salon|number/i.test(promptText)) {
        setMessages((prev) => [
          ...prev,
          {
            from: "concierge",
            text:
              "Our Flagship Salon is located at Sindhu Bhavan Marg, Bodakdev, Ahmedabad, Gujarat 380054 (also CG Road, Navrangpura). Private Concierge: +91 98252 65692 · concierge@vespera.luxury. Privilege code VESPERA20 gives 20% off.",
            products: [],
          },
        ]);
        setThinking(false);
        return;
      }

      if (/coupon|code|discount|promo/i.test(promptText)) {
        setMessages((prev) => [
          ...prev,
          {
            from: "concierge",
            text:
              "Active Atelier Privilege Codes: VESPERA20 (20% off), ATELIER15 (15% off), and PRIVILEGE30 (30% Collector Circle). Enter any of these at Checkout — works with UPI, Card, and Cash on Delivery.",
            products: [],
          },
        ]);
        setThinking(false);
        return;
      }

      const filterPayload = options.maxUsd
        ? { price: [0, options.maxUsd], sort: "sold", order: "desc" }
        : { query: options.query || promptText, sort: "sold", order: "desc" };

      const res = await fetchProductsByFilter(filterPayload);
      const found = (res.data || []).slice(0, 3);

      setMessages((prev) => [
        ...prev,
        {
          from: "concierge",
          text: found.length
            ? `Here are ${found.length} curated pieces from our archive tailored to your request:`
            : "I didn't find an exact match—try searching for Watch, Cashmere, Leather, Oud, Boots, or Sunglasses.",
          products: found,
        },
      ]);
    } catch (_) {
      setMessages((prev) => [
        ...prev,
        { from: "concierge", text: "Concierge is momentarily busy. Please browse our Collection.", products: [] },
      ]);
    } finally {
      setThinking(false);
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    const text = input.trim();
    setInput("");
    handlePrompt(text);
  };

  return (
    <>
      <button
        type="button"
        className="vsp-concierge-fab"
        onClick={() => setOpen(true)}
        aria-label="Open Vespera Private Concierge"
      >
        <CrownOutlined style={{ color: "var(--vsp-gold)", fontSize: 16 }} />
        <span className="d-none d-sm-inline">Private Concierge</span>
      </button>

      <Drawer
        title="Maison Vespera · Private Concierge"
        placement="right"
        width={typeof window !== "undefined" && window.innerWidth < 500 ? 330 : 430}
        onClose={() => setOpen(false)}
        open={open}
        visible={open}
      >
        <div className="d-flex flex-column h-100">
          <div className="d-flex flex-wrap mb-3" style={{ gap: 6 }}>
            {QUICK_PROMPTS.map((qp) => (
              <button
                key={qp.label}
                type="button"
                className="vsp-pill"
                style={{ cursor: "pointer", fontSize: 11 }}
                onClick={() => handlePrompt(qp.label, qp)}
              >
                {qp.label}
              </button>
            ))}
          </div>

          <div className="flex-grow-1 pr-1" style={{ overflowY: "auto", display: "flex", flexDirection: "column", gap: 12 }}>
            {messages.map((m, idx) => (
              <div
                key={idx}
                style={{
                  alignSelf: m.from === "user" ? "flex-end" : "flex-start",
                  maxWidth: "92%",
                  padding: "12px 14px",
                  borderRadius: 12,
                  background:
                    m.from === "user"
                      ? "linear-gradient(135deg, rgba(217,188,140,0.22), rgba(217,188,140,0.1))"
                      : "rgba(255,255,255,0.04)",
                  border: "1px solid var(--vsp-border)",
                  fontSize: 13.5,
                  color: "var(--vsp-ink)",
                }}
              >
                <div>{m.text}</div>
                {m.products && m.products.length > 0 && (
                  <div className="mt-2 d-flex flex-column" style={{ gap: 8 }}>
                    {m.products.map((p) => (
                      <div
                        key={p._id}
                        className="d-flex align-items-center justify-content-between p-2"
                        style={{
                          gap: 10,
                          borderRadius: 8,
                          background: "rgba(0,0,0,0.25)",
                          border: "1px solid rgba(217,188,140,0.16)",
                        }}
                      >
                        <img
                          src={p.images?.[0]?.url || "/images/brands/rolex-daytona.jpg"}
                          alt={p.title}
                          className="vsp-thumb-stage"
                          style={{ width: 46, height: 46 }}
                        />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <Link
                            to={`/product/${p.slug}`}
                            onClick={() => setOpen(false)}
                            style={{ fontWeight: 600, fontSize: 12.5, display: "block" }}
                            className="text-truncate"
                          >
                            {p.title}
                          </Link>
                          <div className="tabular-nums" style={{ fontSize: 12, color: "var(--vsp-gold)" }}>
                            {formatPrice(p.price, currency)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => addItemToCart(p, { count: 1 }, dispatch)}
                          className="vsp-btn-gold"
                          style={{ padding: "6px 10px", fontSize: 10 }}
                        >
                          <ShoppingOutlined />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {thinking && (
              <div style={{ fontSize: 12, color: "var(--vsp-gold)" }}>Consulting the atelier archive...</div>
            )}
          </div>

          <form onSubmit={onSubmit} className="d-flex mt-3 pt-3" style={{ gap: 8, borderTop: "1px solid var(--vsp-border)" }}>
            <input
              type="text"
              className="form-control vsp-input"
              placeholder="Ask stylist or search pieces..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit" className="vsp-btn-gold" style={{ padding: "10px 16px" }}>
              <SendOutlined />
            </button>
          </form>
        </div>
      </Drawer>
    </>
  );
};

export default VesperaConcierge;
