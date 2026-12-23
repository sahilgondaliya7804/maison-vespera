import React, { useState, useEffect } from "react";
import { Tabs } from "antd";
import { Link, useNavigate } from "react-router-dom";
import {
  HeartOutlined,
  HeartFilled,
  ShoppingOutlined,
  SafetyCertificateOutlined,
  StarFilled,
  ThunderboltOutlined,
} from "@ant-design/icons";
import StarRatings from "react-star-ratings";
import { useDispatch, useSelector } from "react-redux";
import { formatPrice, getAverageStar } from "../../functions/apiConfig";
import { addItemToCart, toggleWishlistItem } from "../../functions/cartUtils";
import { getProductsByCount } from "../../functions/product";

const { TabPane } = Tabs;

const SingleProduct = ({ product, onReviewSubmit }) => {
  const { user, wishlist, currency } = useSelector((state) => ({ ...state }));
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const images = product.images?.length ? product.images : [{ public_id: "default", url: "/images/brands/rolex-daytona.jpg" }];
  const [activeImage, setActiveImage] = useState(images[0].url);
  const [selectedColor, setSelectedColor] = useState(product.color || product.colors?.[0] || "Black");
  const [selectedSize, setSelectedSize] = useState(product.sizes?.[0] || "Standard");
  const [qty, setQty] = useState(1);

  // Review state
  const [star, setStar] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [ensemble, setEnsemble] = useState([]);

  useEffect(() => {
    setActiveImage(images[0].url);
    setSelectedColor(product.color || product.colors?.[0] || "Black");
    setSelectedSize(product.sizes?.[0] || "Standard");
    setQty(1);
    getProductsByCount(12)
      .then((res) => {
        const companions = (res.data || [])
          .filter((p) => p._id !== product._id && p.quantity > 0)
          .slice(0, 2);
        setEnsemble(companions);
      })
      .catch(() => {});
  }, [product._id]);

  const isWishlisted = (wishlist || []).some((w) => (w._id || w) === product._id);
  const avgStar = getAverageStar(product);
  const colors = product.colors?.length ? product.colors : [product.color || "Black"];
  const sizes = product.sizes?.length ? product.sizes : ["Standard"];

  const handleBuyNow = () => {
    addItemToCart(product, { count: qty, color: selectedColor, size: selectedSize }, dispatch, false);
    navigate("/cart");
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!user || !user.token) {
      navigate("/login");
      return;
    }
    setSubmittingReview(true);
    const ok = await onReviewSubmit({ star, title: reviewTitle, comment: reviewComment }, user.token);
    setSubmittingReview(false);
    if (ok) {
      setReviewTitle("");
      setReviewComment("");
    }
  };

  return (
    <div>
      <div className="row" style={{ rowGap: 32 }}>
        {/* Left Gallery */}
        <div className="col-lg-7">
          <div
            className="vsp-gallery-stage"
            style={{
              borderRadius: 16,
              border: "1px solid rgba(217,188,140,0.28)",
              height: "clamp(360px, 46vw, 540px)",
              padding: 24,
            }}
          >
            <img
              src={activeImage}
              alt={product.title}
            />
          </div>

          {images.length > 1 && (
            <div className="d-flex flex-wrap mt-3" style={{ gap: 12 }}>
              {images.map((img, i) => (
                <button
                  key={img.public_id || i}
                  type="button"
                  onClick={() => setActiveImage(img.url)}
                  style={{
                    padding: 0,
                    borderRadius: 8,
                    overflow: "hidden",
                    cursor: "pointer",
                    border: activeImage === img.url ? "2px solid #d9bc8c" : "1px solid rgba(217,188,140,0.2)",
                    background: "transparent",
                  }}
                >
                  <img src={img.url} alt="" style={{ width: 84, height: 84, objectFit: "cover", display: "block" }} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Details */}
        <div className="col-lg-5">
          <div className="vsp-panel h-100 d-flex flex-column">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span style={{ fontSize: 11, color: "#d9bc8c", letterSpacing: "0.18em", textTransform: "uppercase" }}>
                {product.brand || "Maison Vespera"} · {product.sku || "ATELIER"}
              </span>
              {product.badge && <span className="vsp-badge">{product.badge}</span>}
            </div>

            <h1 style={{ fontSize: "clamp(28px, 3vw, 40px)", lineHeight: 1.12, marginBottom: 8 }}>
              {product.title}
            </h1>
            {product.subtitle && (
              <p style={{ color: "#a79ab7", fontSize: 14, marginBottom: 16 }}>{product.subtitle}</p>
            )}

            <div className="d-flex align-items-center justify-content-between mb-4 pb-3" style={{ borderBottom: "1px solid rgba(217,188,140,0.14)" }}>
              <div className="d-flex align-items-baseline" style={{ gap: 12 }}>
                <span className="tabular-nums" style={{ fontSize: 28, fontWeight: 600, color: "#efe1c6" }}>
                  {formatPrice(product.price, currency)}
                </span>
                {product.originalPrice && product.originalPrice > product.price && (
                  <span className="tabular-nums" style={{ fontSize: 16, color: "#a79ab7", textDecoration: "line-through" }}>
                    {formatPrice(product.originalPrice, currency)}
                  </span>
                )}
              </div>

              <div style={{ fontSize: 13, color: "#efe1c6" }}>
                <StarFilled style={{ color: "#d9bc8c", marginRight: 5 }} />
                {avgStar > 0 ? `${avgStar} (${product.ratings?.length} reviews)` : "New Release"}
              </div>
            </div>

            {/* Finish Selector */}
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
                    style={{ padding: "6px 14px", fontSize: 11.5 }}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {/* Size / Edition Selector */}
            <div className="mb-4">
              <div style={{ fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", color: "#d9bc8c", marginBottom: 8 }}>
                Size / Edition: <span style={{ color: "#f6f2ea" }}>{selectedSize}</span>
              </div>
              <div className="d-flex flex-wrap" style={{ gap: 8 }}>
                {sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSelectedSize(s)}
                    className={selectedSize === s ? "vsp-btn-gold" : "vsp-btn-outline"}
                    style={{ padding: "6px 14px", fontSize: 11.5 }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Stock & Quantity */}
            <div className="d-flex align-items-center justify-content-between mb-4">
              <div
                className="d-inline-flex align-items-center"
                style={{ border: "1px solid rgba(217,188,140,0.3)", borderRadius: 4 }}
              >
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  style={{ background: "transparent", color: "#f6f2ea", padding: "10px 16px", cursor: "pointer" }}
                >
                  −
                </button>
                <span className="tabular-nums px-3" style={{ fontWeight: 600 }}>{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(product.quantity || 99, q + 1))}
                  style={{ background: "transparent", color: "#f6f2ea", padding: "10px 16px", cursor: "pointer" }}
                >
                  +
                </button>
              </div>

              <span style={{ fontSize: 12.5, color: product.quantity > 0 ? "#44c496" : "#e36576" }}>
                {product.quantity > 0 ? `${product.quantity} available in atelier` : "Currently Out of Stock"}
              </span>
            </div>

            {/* CTAs */}
            <div className="d-flex flex-column" style={{ gap: 10 }}>
              <div className="d-flex" style={{ gap: 10 }}>
                <button
                  type="button"
                  disabled={product.quantity < 1}
                  onClick={() => addItemToCart(product, { count: qty, color: selectedColor, size: selectedSize }, dispatch)}
                  className="vsp-btn-gold flex-grow-1"
                >
                  <ShoppingOutlined /> Add to Bag
                </button>
                <button
                  type="button"
                  onClick={() => toggleWishlistItem(product, wishlist, user, dispatch)}
                  className={`vsp-wish-btn ${isWishlisted ? "active" : ""}`}
                  style={{ width: 46, height: 46 }}
                  aria-label="Toggle Wishlist"
                >
                  {isWishlisted ? <HeartFilled /> : <HeartOutlined />}
                </button>
              </div>

              <button
                type="button"
                disabled={product.quantity < 1}
                onClick={handleBuyNow}
                className="vsp-btn-outline w-100"
              >
                <ThunderboltOutlined /> Express Acquisition
              </button>
            </div>

            <div className="mt-4 pt-3 d-flex flex-column" style={{ borderTop: "1px solid rgba(217,188,140,0.12)", gap: 8, fontSize: 12.5, color: "#a79ab7" }}>
              <div>
                <SafetyCertificateOutlined style={{ color: "#d9bc8c", marginRight: 8 }} />
                {product.shipping === "Yes"
                  ? "Complimentary insured express courier included"
                  : "Private salon pickup or dedicated white-glove freight"}
              </div>
              {product.category && (
                <div>
                  Department:{" "}
                  <Link to={`/category/${product.category.slug}`} style={{ color: "#efe1c6" }}>
                    {product.category.name}
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs: Description, Specifications, Verified Reviews */}
      <div className="vsp-panel mt-5">
        <Tabs defaultActiveKey="1">
          <TabPane tab="Provenance & Description" key="1">
            <div className="row" style={{ rowGap: 24 }}>
              <div className="col-lg-7">
                <h4 style={{ fontSize: 24, marginBottom: 12 }}>Editorial Note</h4>
                <p style={{ color: "#cfc5dc", fontSize: 15, lineHeight: 1.8 }}>{product.description}</p>
                {product.craftsmanship && (
                  <>
                    <h5 style={{ fontSize: 20, marginTop: 22, marginBottom: 8, color: "#d9bc8c" }}>
                      Atelier Craftsmanship
                    </h5>
                    <p style={{ color: "#a79ab7", fontSize: 14.5, lineHeight: 1.75 }}>{product.craftsmanship}</p>
                  </>
                )}
              </div>
              <div className="col-lg-5">
                <h4 style={{ fontSize: 24, marginBottom: 12 }}>Technical Specifications</h4>
                <table className="vsp-table">
                  <tbody>
                    {(product.specs || []).map((sp, idx) => (
                      <tr key={idx}>
                        <td style={{ color: "#a79ab7", fontSize: 13 }}>{sp.label}</td>
                        <td style={{ color: "#f6f2ea", fontWeight: 500, fontSize: 13 }}>{sp.value}</td>
                      </tr>
                    ))}
                    <tr>
                      <td style={{ color: "#a79ab7", fontSize: 13 }}>Maison Label</td>
                      <td style={{ color: "#f6f2ea", fontWeight: 500, fontSize: 13 }}>{product.brand}</td>
                    </tr>
                    <tr>
                      <td style={{ color: "#a79ab7", fontSize: 13 }}>Pieces Acquired</td>
                      <td style={{ color: "#f6f2ea", fontWeight: 500, fontSize: 13 }}>{product.sold || 0}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </TabPane>

          <TabPane tab={`Client Reviews (${product.ratings?.length || 0})`} key="2">
            <div className="row" style={{ rowGap: 28 }}>
              <div className="col-lg-7">
                {product.ratings && product.ratings.length > 0 ? (
                  <div className="d-flex flex-column" style={{ gap: 16 }}>
                    {product.ratings.map((r, idx) => (
                      <div
                        key={idx}
                        style={{
                          padding: 18,
                          borderRadius: 10,
                          border: "1px solid rgba(217,188,140,0.16)",
                          background: "rgba(255,255,255,0.02)",
                        }}
                      >
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <StarRatings
                            rating={r.star}
                            starRatedColor="#d9bc8c"
                            starEmptyColor="#362c49"
                            numberOfStars={5}
                            starDimension="15px"
                            starSpacing="2px"
                          />
                          <span style={{ fontSize: 11.5, color: "#44c496" }}>
                            Verified Acquisition
                          </span>
                        </div>
                        {r.title && (
                          <div style={{ fontFamily: "var(--vsp-font-display)", fontSize: 20, color: "#f6f2ea", marginBottom: 4 }}>
                            {r.title}
                          </div>
                        )}
                        {r.comment && (
                          <p style={{ color: "#cfc5dc", fontSize: 14, marginBottom: 8 }}>{r.comment}</p>
                        )}
                        <div style={{ fontSize: 12, color: "#a79ab7" }}>
                          {r.userName || "Private Client"} ·{" "}
                          {r.createdAt ? new Date(r.createdAt).toLocaleDateString() : "Atelier Archive"}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ color: "#a79ab7" }}>No client reviews yet. Be the first to share your impression.</p>
                )}
              </div>

              <div className="col-lg-5">
                <form
                  onSubmit={handleSubmitReview}
                  style={{
                    padding: 22,
                    borderRadius: 12,
                    border: "1px solid rgba(217,188,140,0.22)",
                    background: "rgba(255,255,255,0.02)",
                  }}
                >
                  <h4 style={{ fontSize: 22, marginBottom: 14 }}>Leave a Private Impression</h4>
                  <div className="mb-3">
                    <div style={{ fontSize: 12, color: "#d9bc8c", marginBottom: 6 }}>Rating</div>
                    <StarRatings
                      name={product._id}
                      numberOfStars={5}
                      rating={star}
                      changeRating={(val) => setStar(val)}
                      isSelectable={true}
                      starRatedColor="#d9bc8c"
                      starHoverColor="#efe1c6"
                      starEmptyColor="#362c49"
                      starDimension="22px"
                    />
                  </div>
                  <div className="form-group mb-3">
                    <input
                      type="text"
                      className="form-control vsp-input"
                      placeholder="Headline (e.g. Museum-grade finishing)"
                      value={reviewTitle}
                      onChange={(e) => setReviewTitle(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group mb-3">
                    <textarea
                      rows={3}
                      className="form-control vsp-input"
                      placeholder="Share your experience with craftsmanship, fit, and presentation..."
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      required
                    />
                  </div>
                  <button type="submit" disabled={submittingReview} className="vsp-btn-gold w-100">
                    {user?.token ? (submittingReview ? "Publishing..." : "Publish Review") : "Sign In to Review"}
                  </button>
                </form>
              </div>
            </div>
          </TabPane>
        </Tabs>
      </div>

      {/* Unique Feature: Complete the Evening Ensemble */}
      {ensemble.length > 0 && (
        <div className="vsp-panel mt-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center mb-3" style={{ gap: 12 }}>
            <div>
              <span className="vsp-eyebrow">Stylist Pairing</span>
              <h3 style={{ fontSize: 26, margin: "4px 0 0" }}>Complete the Evening Ensemble</h3>
            </div>
            <button
              type="button"
              onClick={() => {
                addItemToCart(product, { count: 1, color: selectedColor, size: selectedSize }, dispatch, false);
                ensemble.forEach((ep) => addItemToCart(ep, { count: 1 }, dispatch, false));
                dispatch({ type: "SET_VISIBLE", payload: true });
              }}
              className="vsp-btn-gold"
            >
              Acquire Complete Ensemble ({ensemble.length + 1} Pieces)
            </button>
          </div>
          <div className="row" style={{ rowGap: 14 }}>
            {ensemble.map((ep) => (
              <div key={ep._id} className="col-md-6">
                <div
                  className="d-flex align-items-center p-2"
                  style={{
                    gap: 14,
                    borderRadius: 10,
                    border: "1px solid var(--vsp-border)",
                    background: "rgba(255,255,255,0.03)",
                  }}
                >
                  <img
                    src={ep.images?.[0]?.url || "/images/brands/rolex-daytona.jpg"}
                    alt={ep.title}
                    className="vsp-thumb-stage"
                    style={{ width: 64, height: 64 }}
                  />
                  <div style={{ flex: 1 }}>
                    <Link to={`/product/${ep.slug}`} style={{ fontWeight: 600, fontSize: 14.5 }}>
                      {ep.title}
                    </Link>
                    <div className="tabular-nums" style={{ fontSize: 13, color: "var(--vsp-gold)" }}>
                      {formatPrice(ep.price, currency)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default SingleProduct;
