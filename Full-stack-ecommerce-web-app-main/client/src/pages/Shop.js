import React, { useState, useEffect, useCallback } from "react";
import { useLocation } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { Slider, Checkbox, Radio, Drawer, Switch } from "antd";
import { FilterOutlined, ReloadOutlined, StarFilled } from "@ant-design/icons";
import ProductCard from "../components/cards/ProductCard";
import LoadingCard from "../components/cards/LoadingCard";
import { fetchProductsByFilter } from "../functions/product";
import { getCategories } from "../functions/category";
import { getSubCategories } from "../functions/subCategory";
import { formatPrice } from "../functions/apiConfig";

const BRANDS = [
  "Rolex",
  "Patek Philippe",
  "Omega",
  "Cartier",
  "Tom Ford",
  "Dior",
  "Chanel",
  "Valentino",
  "Gucci",
  "Prada",
  "Hermès",
  "Louis Vuitton",
  "Christian Louboutin",
  "Jimmy Choo",
  "Berluti",
  "Burberry",
  "Ralph Lauren",
  "Zegna",
  "Saint Laurent",
  "Bottega Veneta",
];
const COLORS = ["Black", "Brown", "Gray", "Blue", "Purple", "Yellow", "White", "Red"];
const GENDERS = ["", "Men", "Women", "Unisex"];

const Shop = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [subs, setSubs] = useState([]);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [price, setPrice] = useState([0, 95000]);
  const [priceActive, setPriceActive] = useState(false);
  const [selectedGender, setSelectedGender] = useState("");
  const [selectedCats, setSelectedCats] = useState([]);
  const [selectedSub, setSelectedSub] = useState("");
  const [selectedBrand, setSelectedBrand] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [minStars, setMinStars] = useState(0);
  const [shipping, setShipping] = useState("");
  const [inStock, setInStock] = useState(false);
  const [sortOption, setSortOption] = useState("createdAt:desc");

  const { search, currency } = useSelector((state) => ({ ...state }));
  const dispatch = useDispatch();
  const location = useLocation();
  const queryText = search?.text || "";

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const q = params.get("q");
    if (q !== null) {
      dispatch({ type: "SEARCH_QUERY", payload: { text: q } });
    }
  }, [location.search, dispatch]);

  useEffect(() => {
    getCategories().then((res) => setCategories(res.data || [])).catch(() => {});
    getSubCategories().then((res) => setSubs(res.data || [])).catch(() => {});
  }, []);

  const runFilteredFetch = useCallback(() => {
    setLoading(true);
    const [sort, order] = sortOption.split(":");
    const payload = {
      query: queryText || undefined,
      gender: selectedGender || undefined,
      price: priceActive ? price : undefined,
      categories: selectedCats.length ? selectedCats : undefined,
      sub: selectedSub || undefined,
      brand: selectedBrand || undefined,
      color: selectedColor || undefined,
      stars: minStars || undefined,
      shipping: shipping || undefined,
      inStock: inStock || undefined,
      sort,
      order,
    };

    fetchProductsByFilter(payload)
      .then((res) => {
        setProducts(res.data || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [
    queryText,
    selectedGender,
    price,
    priceActive,
    selectedCats,
    selectedSub,
    selectedBrand,
    selectedColor,
    minStars,
    shipping,
    inStock,
    sortOption,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      runFilteredFetch();
    }, 180);
    return () => clearTimeout(timer);
  }, [runFilteredFetch]);

  const resetAllFilters = () => {
    dispatch({ type: "SEARCH_QUERY", payload: { text: "" } });
    setPrice([0, 95000]);
    setPriceActive(false);
    setSelectedGender("");
    setSelectedCats([]);
    setSelectedSub("");
    setSelectedBrand("");
    setSelectedColor("");
    setMinStars(0);
    setShipping("");
    setInStock(false);
    setSortOption("createdAt:desc");
  };

  const toggleCategory = (catId) => {
    setSelectedCats((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  const renderFilterSidebar = () => (
    <div className="d-flex flex-column" style={{ gap: 20 }}>
      <div className="d-flex justify-content-between align-items-center pb-2" style={{ borderBottom: "1px solid var(--vsp-border)" }}>
        <span style={{ fontSize: 12, letterSpacing: "0.18em", textTransform: "uppercase", color: "var(--vsp-gold)", fontWeight: 600 }}>
          Refine Archive
        </span>
        <button
          type="button"
          onClick={resetAllFilters}
          style={{ background: "transparent", color: "var(--vsp-ink-muted)", fontSize: 12, cursor: "pointer" }}
        >
          <ReloadOutlined /> Reset
        </button>
      </div>

      {/* Gender */}
      <div>
        <div style={{ fontSize: 12, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--vsp-gold)", marginBottom: 8 }}>
          Section
        </div>
        <div className="d-flex flex-wrap" style={{ gap: 6 }}>
          {GENDERS.map((g) => (
            <button
              key={g || "all"}
              type="button"
              onClick={() => setSelectedGender(g)}
              className={selectedGender === g ? "vsp-btn-gold" : "vsp-btn-outline"}
              style={{ padding: "5px 12px", fontSize: 11 }}
            >
              {g || "All"}
            </button>
          ))}
        </div>
      </div>

      {/* Price */}
      <div>
        <div className="d-flex justify-content-between mb-2" style={{ fontSize: 12 }}>
          <span style={{ color: "var(--vsp-ink)", fontWeight: 600 }}>Price Range</span>
          <span className="tabular-nums" style={{ color: "var(--vsp-gold)" }}>
            {formatPrice(price[0], currency)} – {formatPrice(price[1], currency)}
          </span>
        </div>
        <Slider
          range
          min={0}
          max={95000}
          step={250}
          value={price}
          onChange={(val) => {
            setPrice(val);
            setPriceActive(true);
          }}
        />
      </div>

      {/* In Stock */}
      <div className="d-flex justify-content-between align-items-center">
        <span style={{ fontSize: 13, color: "var(--vsp-ink)" }}>Immediate Dispatch</span>
        <Switch checked={inStock} onChange={setInStock} />
      </div>

      {/* Categories */}
      <div>
        <div style={{ fontSize: 12, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--vsp-gold)", marginBottom: 10 }}>
          Departments
        </div>
        <div className="d-flex flex-column" style={{ gap: 8 }}>
          {categories.map((c) => (
            <Checkbox
              key={c._id}
              checked={selectedCats.includes(c._id)}
              onChange={() => toggleCategory(c._id)}
            >
              {c.name}
            </Checkbox>
          ))}
        </div>
      </div>

      {/* Brands */}
      <div>
        <div style={{ fontSize: 12, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--vsp-gold)", marginBottom: 10 }}>
          Luxury Maison
        </div>
        <Radio.Group
          value={selectedBrand}
          onChange={(e) => setSelectedBrand(e.target.value)}
          className="d-flex flex-column"
          style={{ gap: 6, maxHeight: 240, overflowY: "auto" }}
        >
          <Radio value="">All Maisons</Radio>
          {BRANDS.map((b) => (
            <Radio key={b} value={b}>{b}</Radio>
          ))}
        </Radio.Group>
      </div>

      {/* Subcategories */}
      <div>
        <div style={{ fontSize: 12, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--vsp-gold)", marginBottom: 10 }}>
          Men &amp; Women Sections
        </div>
        <div className="d-flex flex-wrap" style={{ gap: 6 }}>
          {subs.map((s) => (
            <button
              key={s._id}
              type="button"
              onClick={() => setSelectedSub(selectedSub === s._id ? "" : s._id)}
              className={selectedSub === s._id ? "vsp-btn-gold" : "vsp-pill"}
              style={{ cursor: "pointer", padding: "5px 10px", fontSize: 10.5 }}
            >
              {s.name}
            </button>
          ))}
        </div>
      </div>

      {/* Colors */}
      <div>
        <div style={{ fontSize: 12, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--vsp-gold)", marginBottom: 10 }}>
          Palette
        </div>
        <div className="d-flex flex-wrap" style={{ gap: 6 }}>
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setSelectedColor(selectedColor === c ? "" : c)}
              className={selectedColor === c ? "vsp-btn-gold" : "vsp-btn-outline"}
              style={{ padding: "5px 10px", fontSize: 11 }}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Ratings */}
      <div>
        <div style={{ fontSize: 12, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--vsp-gold)", marginBottom: 10 }}>
          Minimum Rating
        </div>
        <div className="d-flex flex-wrap" style={{ gap: 6 }}>
          {[5, 4, 3].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setMinStars(minStars === st ? 0 : st)}
              className={minStars === st ? "vsp-btn-gold" : "vsp-btn-outline"}
              style={{ padding: "5px 10px", fontSize: 11 }}
            >
              {st}+ <StarFilled />
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="vsp-container py-4">
      <div className="vsp-section-head">
        <div>
          <span className="vsp-eyebrow">Curated Archive</span>
          <h1 className="vsp-section-title">The Vespera Collection</h1>
        </div>

        <div className="d-flex flex-wrap align-items-center" style={{ gap: 12 }}>
          <span style={{ fontSize: 13, color: "var(--vsp-ink-muted)" }}>
            {loading ? "Curating..." : `${products.length} Editions`}
          </span>

          <select
            value={sortOption}
            onChange={(e) => setSortOption(e.target.value)}
            className="form-control vsp-input"
            style={{ width: "auto", minWidth: 200 }}
          >
            <option value="createdAt:desc">Sort: Newest Arrivals</option>
            <option value="sold:desc">Sort: Most Coveted</option>
            <option value="price:asc">Price: Low to High</option>
            <option value="price:desc">Price: High to Low</option>
            <option value="rating:desc">Highest Rated</option>
          </select>

          <button
            type="button"
            className="vsp-btn-outline d-lg-none"
            onClick={() => setMobileFiltersOpen(true)}
          >
            <FilterOutlined /> Filters
          </button>
        </div>
      </div>

      {queryText && (
        <div className="vsp-panel mb-4 d-flex justify-content-between align-items-center" style={{ padding: "12px 18px" }}>
          <span>
            Showing results for <strong style={{ color: "var(--vsp-gold)" }}>"{queryText}"</strong>
          </span>
          <button
            type="button"
            onClick={() => dispatch({ type: "SEARCH_QUERY", payload: { text: "" } })}
            className="vsp-btn-outline"
            style={{ padding: "5px 12px", fontSize: 11 }}
          >
            Clear Search
          </button>
        </div>
      )}

      <div className="row" style={{ rowGap: 28 }}>
        <aside className="col-lg-3 d-none d-lg-block">
          <div className="vsp-panel" style={{ position: "sticky", top: 96 }}>
            {renderFilterSidebar()}
          </div>
        </aside>

        <div className="col-lg-9">
          {loading ? (
            <LoadingCard count={6} />
          ) : products.length === 0 ? (
            <div className="vsp-panel text-center py-5">
              <h3 style={{ fontSize: 28 }}>No Editions Match Your Selection</h3>
              <p style={{ color: "var(--vsp-ink-muted)", marginBottom: 20 }}>
                Adjust or clear your filters to explore all Men’s &amp; Women’s luxury pieces.
              </p>
              <button type="button" onClick={resetAllFilters} className="vsp-btn-gold">
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="row" style={{ rowGap: 24 }}>
              {products.map((p) => (
                <div key={p._id} className="col-xl-4 col-md-6">
                  <ProductCard product={p} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Drawer
        title="Filter Archive"
        placement="left"
        width={310}
        onClose={() => setMobileFiltersOpen(false)}
        open={mobileFiltersOpen}
        visible={mobileFiltersOpen}
      >
        {renderFilterSidebar()}
      </Drawer>
    </div>
  );
};

export default Shop;
