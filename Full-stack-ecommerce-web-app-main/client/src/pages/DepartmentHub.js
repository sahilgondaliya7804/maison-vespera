import React, { useState, useEffect, useCallback } from "react";
import { useLocation } from "react-router-dom";
import { fetchProductsByFilter } from "../functions/product";
import ProductCard from "../components/cards/ProductCard";
import LoadingCard from "../components/cards/LoadingCard";

const MEN_SECTIONS = ["All", "Tops", "Bottoms", "Outerwear", "Formalwear", "Footwear", "Accessories", "Watches"];
const WOMEN_SECTIONS = ["All", "Tops", "Bottoms", "Dresses", "Outerwear", "Footwear", "Accessories"];

const MEN_BRANDS = ["All Brands", "Rolex", "Patek Philippe", "Omega", "Tom Ford", "Zegna", "Burberry", "Ralph Lauren", "Prada", "Berluti", "Gucci", "Louis Vuitton", "Cartier"];
const WOMEN_BRANDS = ["All Brands", "Valentino", "Dior", "Chanel", "Saint Laurent", "Gucci", "Burberry", "Prada", "Christian Louboutin", "Jimmy Choo", "Hermès", "Cartier", "Bottega Veneta"];

const DepartmentHub = ({ gender = "Men" }) => {
  const isMen = gender.toLowerCase() === "men";
  const sections = isMen ? MEN_SECTIONS : WOMEN_SECTIONS;
  const brands = isMen ? MEN_BRANDS : WOMEN_BRANDS;

  const location = useLocation();
  const [activeSection, setActiveSection] = useState("All");
  const [activeBrand, setActiveBrand] = useState("All Brands");
  const [sortOption, setSortOption] = useState("createdAt:desc");
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const sec = params.get("section");
    if (sec && sections.includes(sec)) {
      setActiveSection(sec);
    } else {
      setActiveSection("All");
    }
    setActiveBrand("All Brands");
  }, [gender, location.search]);

  const loadProducts = useCallback(() => {
    setLoading(true);
    const [sort, order] = sortOption.split(":");
    fetchProductsByFilter({
      gender,
      section: activeSection === "All" ? undefined : activeSection,
      brand: activeBrand === "All Brands" ? undefined : activeBrand,
      sort,
      order,
    })
      .then((res) => {
        setProducts(res.data || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [gender, activeSection, activeBrand, sortOption]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  return (
    <div className="vsp-container py-4">
      {/* Editorial Hero Banner */}
      <div
        className="vsp-panel p-0 mb-4"
        style={{
          overflow: "hidden",
          borderRadius: 24,
          background: "linear-gradient(135deg, var(--vsp-surface-elevated) 0%, var(--vsp-surface) 100%)",
        }}
      >
        <div className="row align-items-center no-gutters">
          <div className="col-lg-7 p-4 p-md-5">
            <span className="vsp-eyebrow">{isMen ? "Gentlemen’s Atelier" : "Ladies’ Couture Salon"}</span>
            <h1 style={{ fontSize: "clamp(36px, 4.5vw, 58px)", margin: "10px 0 12px" }}>
              {isMen ? "The Men’s Luxury Edit" : "The Women’s Couture Edit"}
            </h1>
            <p style={{ color: "var(--vsp-ink-muted)", fontSize: 15, maxWidth: 540, marginBottom: 0 }}>
              {isMen
                ? "Curated Tops, Bottoms, Outerwear, Formalwear, Footwear, Accessories & Rolex / Patek Philippe / Omega Watches."
                : "Curated Tops, Bottoms, Evening Dresses, Outerwear, Louboutin & Jimmy Choo Footwear, and Hermès / Cartier Accessories."}
            </p>
          </div>
          <div className="col-lg-5 vsp-gallery-stage" style={{ height: 300, padding: 20 }}>
            <img
              src={isMen ? "/images/brands/tom-ford-tuxedo.jpg" : "/images/brands/dior-dress.jpg"}
              alt={gender}
            />
          </div>
        </div>
      </div>

      {/* Section Filter Pills */}
      <div className="vsp-panel mb-3 p-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between mb-3" style={{ gap: 12 }}>
          <span style={{ fontSize: 11.5, color: "var(--vsp-gold)", letterSpacing: "0.16em", textTransform: "uppercase", fontWeight: 600 }}>
            {gender}’s Sections
          </span>
          <div className="d-flex align-items-center" style={{ gap: 12 }}>
            <span style={{ fontSize: 12.5, color: "var(--vsp-ink-muted)" }}>
              {loading ? "Loading..." : `${products.length} Editions`}
            </span>
            <select
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value)}
              className="form-control vsp-input"
              style={{ width: "auto", minWidth: 190 }}
            >
              <option value="createdAt:desc">Newest Arrivals</option>
              <option value="sold:desc">Most Coveted</option>
              <option value="price:asc">Price: Low to High</option>
              <option value="price:desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        <div className="d-flex flex-wrap mb-3" style={{ gap: 8 }}>
          {sections.map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => setActiveSection(sec)}
              className={activeSection === sec ? "vsp-btn-gold" : "vsp-btn-outline"}
              style={{ padding: "8px 16px", fontSize: 11.5 }}
            >
              {sec}
            </button>
          ))}
        </div>

        <div className="d-flex flex-wrap align-items-center pt-2" style={{ gap: 7, borderTop: "1px solid var(--vsp-border)" }}>
          <span style={{ fontSize: 11, color: "var(--vsp-ink-muted)", letterSpacing: "0.12em", textTransform: "uppercase", marginRight: 6 }}>
            Maison Brand:
          </span>
          {brands.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => setActiveBrand(b)}
              className={activeBrand === b ? "vsp-btn-gold" : "vsp-pill"}
              style={{ cursor: "pointer", padding: "5px 12px", fontSize: 11 }}
            >
              {b}
            </button>
          ))}
        </div>
      </div>

      {/* Products Grid */}
      {loading ? (
        <LoadingCard count={4} />
      ) : products.length === 0 ? (
        <div className="vsp-panel text-center py-5">
          <h3 style={{ fontSize: 26 }}>No Editions Match This Combination</h3>
          <p style={{ color: "var(--vsp-ink-muted)", marginBottom: 18 }}>
            Reset section or brand filters to explore all {gender.toLowerCase()}’s luxury pieces.
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveSection("All");
              setActiveBrand("All Brands");
            }}
            className="vsp-btn-gold"
          >
            Show All {gender}’s Pieces
          </button>
        </div>
      ) : (
        <div className="row" style={{ rowGap: 24 }}>
          {products.map((p) => (
            <div key={p._id} className="col-xl-3 col-lg-4 col-md-6">
              <ProductCard product={p} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DepartmentHub;
