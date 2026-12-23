import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { getCategories } from "../../functions/category";

const CategoryList = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    getCategories()
      .then((res) => {
        setCategories(res.data || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return <div style={{ color: "var(--vsp-ink-muted)" }}>Loading maison departments...</div>;
  }

  return (
    <div className="vsp-bento-grid">
      {categories.map((c, idx) => {
        const sizeClass =
          idx === 0 ? "vsp-bento-lg" : idx === 1 || idx === 2 ? "vsp-bento-md" : "vsp-bento-sm";
        return (
          <Link key={c._id} to={`/category/${c.slug}`} className={`vsp-bento-tile ${sizeClass}`}>
            <img src={c.images?.[0]?.url || "/images/brands/rolex-daytona.jpg"} alt={c.name} />
            <div className="vsp-bento-overlay">
              <div style={{ fontSize: 10.5, color: "var(--vsp-gold)", letterSpacing: "0.16em", textTransform: "uppercase" }}>
                {c.productCount ? `${c.productCount} Editions` : "Maison Department"}
              </div>
              <div className="d-flex justify-content-between align-items-end">
                <h3 style={{ fontFamily: "var(--vsp-font-display)", fontSize: 28, margin: "4px 0 0", color: "#fff" }}>
                  {c.name}
                </h3>
                <span style={{ color: "var(--vsp-gold-bright)", fontSize: 18 }}>→</span>
              </div>
              {c.description && (
                <p style={{ fontSize: 12.5, color: "rgba(255,255,255,0.75)", margin: "4px 0 0" }}>{c.description}</p>
              )}
            </div>
          </Link>
        );
      })}
    </div>
  );
};

export default CategoryList;
