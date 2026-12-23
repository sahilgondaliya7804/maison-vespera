import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import ProductCard from "../../components/cards/ProductCard";
import LoadingCard from "../../components/cards/LoadingCard";
import { getSubCategory } from "../../functions/subCategory";

const SubHome = () => {
  const [sub, setSub] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const { slug } = useParams();

  useEffect(() => {
    setLoading(true);
    getSubCategory(slug)
      .then((res) => {
        setSub(res.data?.sub || null);
        setProducts(res.data?.products || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [slug]);

  return (
    <div className="vsp-container py-4">
      <div className="vsp-section-head">
        <div>
          <span className="vsp-eyebrow">Specialist Capsule</span>
          <h1 className="vsp-section-title">{loading ? "Loading..." : sub?.name || "Capsule"}</h1>
        </div>
        <Link to="/shop" className="vsp-btn-outline">
          All Editions ({products.length})
        </Link>
      </div>

      {loading ? (
        <LoadingCard count={4} />
      ) : products.length === 0 ? (
        <div className="vsp-panel text-center py-5">
          <p style={{ color: "#a79ab7" }}>No pieces currently listed in this capsule.</p>
          <Link to="/shop" className="vsp-btn-gold">Explore Full Collection</Link>
        </div>
      ) : (
        <div className="row" style={{ rowGap: 24 }}>
          {products.map((p) => (
            <div className="col-lg-3 col-md-6" key={p._id}>
              <ProductCard product={p} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SubHome;
