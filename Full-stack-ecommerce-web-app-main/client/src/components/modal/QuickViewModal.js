import React, { useState, useEffect } from "react";
import { Modal } from "antd";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { HeartOutlined, HeartFilled, ShoppingOutlined, StarFilled } from "@ant-design/icons";
import { formatPrice, getAverageStar } from "../../functions/apiConfig";
import { addItemToCart, toggleWishlistItem } from "../../functions/cartUtils";

const QuickViewModal = ({ product, open, onClose }) => {
  const dispatch = useDispatch();
  const { currency, wishlist, user } = useSelector((state) => ({ ...state }));
  const [selectedColor, setSelectedColor] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (product) {
      setSelectedColor(product.color || product.colors?.[0] || "Black");
      setSelectedSize(product.sizes?.[0] || "Standard");
      setQty(1);
    }
  }, [product]);

  if (!product) return null;

  const isWishlisted = (wishlist || []).some((w) => (w._id || w) === product._id);
  const avgStar = getAverageStar(product);
  const colors = product.colors?.length ? product.colors : [product.color || "Black"];
  const sizes = product.sizes?.length ? product.sizes : ["Standard"];

  return (
    <Modal
      open={open}
      visible={open}
      onCancel={onClose}
      footer={null}
      width={860}
      centered
      title={null}
    >
      <div className="row align-items-center" style={{ rowGap: 24 }}>
        <div className="col-md-6">
          <div className="vsp-gallery-stage" style={{ borderRadius: 12, border: "1px solid rgba(217,188,140,0.28)", height: 380, padding: 20 }}>
            <img
              src={product.images?.[0]?.url || "/images/brands/rolex-daytona.jpg"}
              alt={product.title}
            />
          </div>
        </div>

        <div className="col-md-6">
          <div className="d-flex justify-content-between align-items-center mb-2">
            <span style={{ fontSize: 11, color: "#d9bc8c", letterSpacing: "0.18em", textTransform: "uppercase" }}>
              {product.brand || "Maison Vespera"} · {product.sku || "ARCHIVE"}
            </span>
            {avgStar > 0 && (
              <span style={{ fontSize: 12, color: "#efe1c6" }}>
                <StarFilled style={{ color: "#d9bc8c", marginRight: 4 }} />
                {avgStar} ({product.ratings?.length})
              </span>
            )}
          </div>

          <h2 style={{ fontSize: 30, lineHeight: 1.15, marginBottom: 8 }}>{product.title}</h2>
          {product.subtitle && (
            <p style={{ color: "#a79ab7", fontSize: 13.5, marginBottom: 14 }}>{product.subtitle}</p>
          )}

          <div className="d-flex align-items-baseline mb-3" style={{ gap: 12 }}>
            <span className="tabular-nums" style={{ fontSize: 24, fontWeight: 600, color: "#efe1c6" }}>
              {formatPrice(product.price, currency)}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="tabular-nums" style={{ fontSize: 15, color: "#a79ab7", textDecoration: "line-through" }}>
                {formatPrice(product.originalPrice, currency)}
              </span>
            )}
          </div>

          <p style={{ fontSize: 13.5, color: "#c9bfd6", marginBottom: 18 }}>{product.description}</p>

          <div className="mb-3">
            <div style={{ fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", color: "#d9bc8c", marginBottom: 8 }}>
              Finish: <span style={{ color: "#f6f2ea" }}>{selectedColor}</span>
            </div>
            <div className="d-flex flex-wrap" style={{ gap: 8 }}>
              {colors.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setSelectedColor(c)}
                  className={selectedColor === c ? "vsp-btn-gold" : "vsp-btn-outline"}
                  style={{ padding: "5px 12px", fontSize: 11 }}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-4">
            <div style={{ fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", color: "#d9bc8c", marginBottom: 8 }}>
              Edition / Size: <span style={{ color: "#f6f2ea" }}>{selectedSize}</span>
            </div>
            <div className="d-flex flex-wrap" style={{ gap: 8 }}>
              {sizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSelectedSize(s)}
                  className={selectedSize === s ? "vsp-btn-gold" : "vsp-btn-outline"}
                  style={{ padding: "5px 12px", fontSize: 11 }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="d-flex align-items-center mb-3" style={{ gap: 10 }}>
            <div
              className="d-inline-flex align-items-center"
              style={{ border: "1px solid rgba(217,188,140,0.3)", borderRadius: 4 }}
            >
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                style={{ background: "transparent", color: "#f6f2ea", padding: "8px 14px", cursor: "pointer" }}
              >
                −
              </button>
              <span className="tabular-nums px-2" style={{ fontWeight: 600 }}>{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(product.quantity || 99, q + 1))}
                style={{ background: "transparent", color: "#f6f2ea", padding: "8px 14px", cursor: "pointer" }}
              >
                +
              </button>
            </div>

            <button
              type="button"
              disabled={product.quantity < 1}
              onClick={() => {
                addItemToCart(product, { count: qty, color: selectedColor, size: selectedSize }, dispatch);
                onClose();
              }}
              className="vsp-btn-gold flex-grow-1"
            >
              <ShoppingOutlined />
              {product.quantity < 1 ? "Sold Out" : "Add to Bag"}
            </button>

            <button
              type="button"
              onClick={() => toggleWishlistItem(product, wishlist, user, dispatch)}
              className={`vsp-wish-btn ${isWishlisted ? "active" : ""}`}
              style={{ width: 42, height: 42 }}
              title="Save to Wishlist"
            >
              {isWishlisted ? <HeartFilled /> : <HeartOutlined />}
            </button>
          </div>

          <Link to={`/product/${product.slug}`} onClick={onClose} style={{ fontSize: 12.5, color: "#d9bc8c", letterSpacing: "0.1em", textTransform: "uppercase" }}>
            View Full Provenance & Reviews →
          </Link>
        </div>
      </div>
    </Modal>
  );
};

export default QuickViewModal;
