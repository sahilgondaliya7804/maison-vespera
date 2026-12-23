import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { EyeOutlined, HeartFilled, HeartOutlined, ShoppingOutlined, StarFilled } from "@ant-design/icons";
import { formatPrice, getAverageStar } from "../../functions/apiConfig";
import { addItemToCart, toggleWishlistItem } from "../../functions/cartUtils";
import QuickViewModal from "../modal/QuickViewModal";

const ProductCard = ({ product }) => {
  const [quickOpen, setQuickOpen] = useState(false);
  const dispatch = useDispatch();
  const { currency, wishlist, user } = useSelector((state) => ({ ...state }));

  if (!product) return null;

  const { images, title, subtitle, description, slug, price, originalPrice, badge, brand, quantity } = product;
  const isWishlisted = (wishlist || []).some((w) => (w._id || w) === product._id);
  const avgStar = getAverageStar(product);
  const imgUrl = images && images.length ? images[0].url : "/images/brands/rolex-daytona.jpg";

  return (
    <>
      <article className="vsp-product-card">
        <div className="vsp-product-media">
          <Link to={`/product/${slug}`} style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "100%", height: "100%" }}>
            <img src={imgUrl} alt={title} loading="lazy" />
          </Link>

          <div className="vsp-card-badges">
            <div>
              {quantity < 1 ? (
                <span className="vsp-badge" style={{ borderColor: "#e36576", color: "#e36576" }}>
                  Archive Sold Out
                </span>
              ) : quantity <= 5 ? (
                <span className="vsp-badge">Only {quantity} Left</span>
              ) : badge ? (
                <span className="vsp-badge">{badge}</span>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => toggleWishlistItem(product, wishlist, user, dispatch)}
              className={`vsp-wish-btn ${isWishlisted ? "active" : ""}`}
              aria-label="Toggle Wishlist"
            >
              {isWishlisted ? <HeartFilled /> : <HeartOutlined />}
            </button>
          </div>

          <div className="vsp-card-quickbar">
            <button
              type="button"
              onClick={() => setQuickOpen(true)}
              className="vsp-btn-outline"
              style={{
                flex: 1,
                padding: "9px 10px",
                fontSize: 11,
                background: "rgba(11,9,16,0.86)",
                backdropFilter: "blur(8px)",
              }}
            >
              <EyeOutlined /> Quick View
            </button>
            <button
              type="button"
              disabled={quantity < 1}
              onClick={() => addItemToCart(product, { count: 1 }, dispatch)}
              className="vsp-btn-gold"
              style={{ flex: 1, padding: "9px 10px", fontSize: 11 }}
            >
              <ShoppingOutlined /> {quantity < 1 ? "Waitlist" : "Add to Bag"}
            </button>
          </div>
        </div>

        <div className="vsp-product-body">
          <div className="vsp-product-meta">
            <span>{brand || "Maison Vespera"}</span>
            {avgStar > 0 && (
              <span style={{ color: "#efe1c6" }}>
                <StarFilled style={{ color: "#d9bc8c", marginRight: 4 }} />
                {avgStar}
              </span>
            )}
          </div>

          <Link to={`/product/${slug}`} className="vsp-product-title">
            {title}
          </Link>

          <p className="vsp-product-sub">{subtitle || description}</p>

          <div className="vsp-product-footer">
            <div>
              <span className="vsp-price">{formatPrice(price, currency)}</span>
              {originalPrice && originalPrice > price && (
                <span className="vsp-price-strike">{formatPrice(originalPrice, currency)}</span>
              )}
            </div>
            <Link
              to={`/product/${slug}`}
              style={{ fontSize: 11.5, color: "#d9bc8c", letterSpacing: "0.1em", textTransform: "uppercase" }}
            >
              Explore →
            </Link>
          </div>
        </div>
      </article>

      <QuickViewModal product={product} open={quickOpen} onClose={() => setQuickOpen(false)} />
    </>
  );
};

export default ProductCard;
