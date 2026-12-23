import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import ProductCard from "../../components/cards/ProductCard";
import LoadingCard from "../../components/cards/LoadingCard";
import { getCategory } from "../../functions/category";

const CategoryHome = () => {
  const [category, setCategory] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const { slug } = useParams();

  useEffect(() => {
    setLoading(true);
    getCategory(slug)
      .then((res) => {
        setCategory(res.data?.category || null);
        setProducts(res.data?.products || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [slug]);

  return (
    <div className="vsp-container py-4">
      <div className="vsp-section-head">
        <div>
          <span className="vsp-eyebrow">Maison Department</span>
          <h1 className="vsp-section-title">{loading ? "Loading..." : category?.name || "Department"}</h1>
          {category?.description && (
            <p style={{ color: "#a79ab7", marginTop: 8, marginBottom: 0 }}>{category.description}</p>
          )}
        </div>
        <Link to="/shop" className="vsp-btn-outline">
          All Collections ({products.length})
        </Link>
      </div>

      {loading ? (
        <LoadingCard count={4} />
      ) : products.length === 0 ? (
        <div className="vsp-panel text-center py-5">
          <p style={{ color: "#a79ab7" }}>No editions currently listed in this department.</p>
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

export default CategoryHome;
