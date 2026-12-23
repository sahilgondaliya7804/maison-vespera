import React, { useState, useEffect, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import ProductCard from "../components/cards/ProductCard";
import SingleProduct from "../components/cards/SingleProduct";
import { getProduct, productStar, getRelated } from "../functions/product";
import { saveRecent } from "../components/home/RecentlyViewed";
import { toast } from "react-toastify";

const Product = () => {
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const { slug } = useParams();

  const loadSingleProduct = useCallback(() => {
    setLoading(true);
    getProduct(slug)
      .then((res) => {
        setProduct(res.data);
        saveRecent(res.data);
        setLoading(false);
        if (res.data?._id) {
          getRelated(res.data._id)
            .then((rel) => setRelated(rel.data || []))
            .catch(() => {});
        }
      })
      .catch(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    loadSingleProduct();
  }, [loadSingleProduct]);

  const handleReviewSubmit = async (reviewData, token) => {
    try {
      const res = await productStar(product._id, reviewData, token);
      setProduct(res.data);
      toast.success("Thank you — your review is now live.", { theme: "dark" });
      return true;
    } catch (err) {
      toast.error(err?.response?.data?.err || "Unable to submit review.", { theme: "dark" });
      return false;
    }
  };

  if (loading) {
    return (
      <div className="vsp-container py-5 text-center" style={{ color: "#d9bc8c" }}>
        Retrieving piece provenance...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="vsp-container py-5 text-center">
        <div className="vsp-panel mx-auto" style={{ maxWidth: 520 }}>
          <h2>Piece Not Found</h2>
          <p style={{ color: "#a79ab7" }}>This edition is no longer available in our archive.</p>
          <Link to="/shop" className="vsp-btn-gold">Return to Collection</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="vsp-container py-4">
      <div className="mb-4" style={{ fontSize: 12, color: "#a79ab7", letterSpacing: "0.1em", textTransform: "uppercase" }}>
        <Link to="/">Maison</Link> / <Link to="/shop">Collection</Link>
        {product.category && (
          <>
            {" / "}
            <Link to={`/category/${product.category.slug}`}>{product.category.name}</Link>
          </>
        )}
        {" / "}
        <span style={{ color: "#d9bc8c" }}>{product.title}</span>
      </div>

      <SingleProduct product={product} onReviewSubmit={handleReviewSubmit} />

      <section className="mt-5 pt-4">
        <div className="vsp-section-head">
          <div>
            <span className="vsp-eyebrow">Companion Pieces</span>
            <h2 className="vsp-section-title">You May Also Covet</h2>
          </div>
        </div>
        {related.length ? (
          <div className="row" style={{ rowGap: 24 }}>
            {related.map((r) => (
              <div key={r._id} className="col-lg-3 col-md-6">
                <ProductCard product={r} />
              </div>
            ))}
          </div>
        ) : (
          <div className="vsp-panel text-center" style={{ color: "#a79ab7" }}>
            No companion pieces currently listed.
          </div>
        )}
      </section>
    </div>
  );
};

export default Product;
