import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { formatPrice } from "../../functions/apiConfig";
import { getProductsByCount } from "../../functions/product";

export const readRecent = () => {
  try {
    const raw = JSON.parse(localStorage.getItem("recent")) || [];
    return raw.filter(
      (p) =>
        p &&
        p.slug &&
        p.image &&
        !p.image.includes("/images/prod-") &&
        !p.image.includes("/images/hero-")
    );
  } catch {
    return [];
  }
};

export const saveRecent = (product) => {
  if (!product || !product.slug) return;
  const item = {
    slug: product.slug,
    title: product.title,
    price: product.price,
    brand: product.brand,
    image: product.images?.[0]?.url || "/images/brands/rolex-daytona.jpg",
  };
  const list = [item, ...readRecent().filter((p) => p.slug !== product.slug)].slice(0, 6);
  localStorage.setItem("recent", JSON.stringify(list));
};

const RecentlyViewed = () => {
  const { currency } = useSelector((state) => ({ ...state }));
  const [list, setList] = useState(() => readRecent());

  useEffect(() => {
    const current = readRecent();
    localStorage.setItem("recent", JSON.stringify(current));
    if (!current.length) return;

    let mounted = true;
    getProductsByCount(100)
      .then((res) => {
        if (!mounted) return;
        const bySlug = new Map((res.data || []).map((p) => [p.slug, p]));
        const synced = current
          .filter((item) => bySlug.has(item.slug))
          .map((item) => {
            const live = bySlug.get(item.slug);
            return {
              slug: live.slug,
              title: live.title,
              price: live.price,
              brand: live.brand,
              image: live.images?.[0]?.url || "/images/brands/rolex-daytona.jpg",
            };
          });
        localStorage.setItem("recent", JSON.stringify(synced));
        setList(synced);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  if (!list.length) return null;

  return (
    <section className="vsp-container mt-5 pt-4">
      <div className="vsp-section-head">
        <div>
          <span className="vsp-eyebrow">Your Archive</span>
          <h2 className="vsp-section-title">Recently Inspected</h2>
        </div>
        <Link to="/shop" className="vsp-btn-outline">
          Full Catalog
        </Link>
      </div>

      <div className="recent-rail">
        {list.map((p) => (
          <Link key={p.slug} to={`/product/${p.slug}`} className="recent-card">
            <div className="vsp-recent-stage">
              <img
                src={p.image}
                alt={p.title}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = "/images/brands/rolex-daytona.jpg";
                }}
              />
            </div>
            <span style={{ fontSize: 10.5, color: "var(--vsp-gold)", letterSpacing: "0.12em", textTransform: "uppercase" }}>
              {p.brand || "Maison Vespera"}
            </span>
            <span style={{ fontFamily: "var(--vsp-font-display)", fontSize: 18, color: "var(--vsp-ink)", margin: "4px 0" }}>
              {p.title}
            </span>
            <b className="tabular-nums" style={{ color: "var(--vsp-gold-bright)", fontSize: 14 }}>
              {formatPrice(p.price, currency)}
            </b>
          </Link>
        ))}
      </div>
    </section>
  );
};

export default RecentlyViewed;
