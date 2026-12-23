import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { SearchOutlined, ArrowRightOutlined } from "@ant-design/icons";
import { Modal } from "antd";
import { fetchProductsByFilter } from "../../functions/product";
import { formatPrice } from "../../functions/apiConfig";

const TRENDING = ["Cashmere", "Skeleton Watch", "Weekender", "Oud", "Marble Lamp"];

const Search = () => {
  const [open, setOpen] = useState(false);
  const [liveResults, setLiveResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const { search, currency } = useSelector((state) => ({ ...state }));
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const text = search?.text || "";

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!open) return;
    if (!text.trim()) {
      setLiveResults([]);
      return;
    }
    const timer = setTimeout(() => {
      setSearching(true);
      fetchProductsByFilter({ query: text.trim() })
        .then((res) => {
          setLiveResults((res.data || []).slice(0, 6));
          setSearching(false);
        })
        .catch(() => setSearching(false));
    }, 220);
    return () => clearTimeout(timer);
  }, [text, open]);

  const handleChange = (e) => {
    dispatch({ type: "SEARCH_QUERY", payload: { text: e.target.value } });
  };

  const handleSubmit = (e) => {
    if (e) e.preventDefault();
    setOpen(false);
    navigate(`/shop${text.trim() ? `?q=${encodeURIComponent(text.trim())}` : ""}`);
  };

  const pickProduct = (slug) => {
    setOpen(false);
    navigate(`/product/${slug}`);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="vsp-icon-btn"
        aria-label="Search Maison Vespera"
      >
        <SearchOutlined style={{ color: "#d9bc8c" }} />
        <span className="d-none d-xl-inline" style={{ color: "#a79ab7" }}>
          Search Atelier
        </span>
        <span className="vsp-kbd d-none d-xl-inline">⌘K</span>
      </button>

      <Modal
        title="Search Maison Vespera"
        centered
        open={open}
        visible={open}
        footer={null}
        onCancel={() => setOpen(false)}
        width={760}
      >
        <form onSubmit={handleSubmit} className="mb-3">
          <div className="d-flex" style={{ gap: 10 }}>
            <input
              type="search"
              value={text}
              onChange={handleChange}
              className="form-control vsp-input"
              placeholder="Search timepieces, cashmere, oud, leather..."
              autoFocus
            />
            <button type="submit" className="vsp-btn-gold" style={{ whiteSpace: "nowrap" }}>
              Explore <ArrowRightOutlined />
            </button>
          </div>
        </form>

        <div className="d-flex flex-wrap align-items-center mb-4" style={{ gap: 8 }}>
          <span style={{ fontSize: 11, letterSpacing: "0.14em", color: "#a79ab7", textTransform: "uppercase" }}>
            Trending:
          </span>
          {TRENDING.map((term) => (
            <button
              key={term}
              type="button"
              className="vsp-pill"
              style={{ cursor: "pointer" }}
              onClick={() => dispatch({ type: "SEARCH_QUERY", payload: { text: term } })}
            >
              {term}
            </button>
          ))}
        </div>

        {searching && (
          <div className="text-center py-4" style={{ color: "#d9bc8c" }}>
            Curating matching editions...
          </div>
        )}

        {!searching && liveResults.length > 0 && (
          <div className="d-flex flex-column" style={{ gap: 10 }}>
            {liveResults.map((p) => (
              <div
                key={p._id}
                onClick={() => pickProduct(p.slug)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 14,
                  padding: "10px 14px",
                  borderRadius: 10,
                  border: "1px solid rgba(217,188,140,0.16)",
                  background: "rgba(255,255,255,0.03)",
                  cursor: "pointer",
                }}
              >
                <div className="d-flex align-items-center" style={{ gap: 14 }}>
                  <img
                    src={p.images?.[0]?.url || "/images/brands/rolex-daytona.jpg"}
                    alt={p.title}
                    className="vsp-thumb-stage"
                    style={{ width: 54, height: 54 }}
                  />
                  <div>
                    <div style={{ fontSize: 11, color: "#d9bc8c", textTransform: "uppercase", letterSpacing: "0.1em" }}>
                      {p.brand} · {p.category?.name || "Collection"}
                    </div>
                    <div style={{ fontSize: 16, fontWeight: 600, color: "#f6f2ea" }}>{p.title}</div>
                  </div>
                </div>
                <div className="tabular-nums" style={{ color: "#efe1c6", fontWeight: 600 }}>
                  {formatPrice(p.price, currency)}
                </div>
              </div>
            ))}
          </div>
        )}

        {!searching && text.trim() && liveResults.length === 0 && (
          <div className="text-center py-4" style={{ color: "#a79ab7" }}>
            No pieces matched "{text}". Press Explore to browse all collections.
          </div>
        )}
      </Modal>
    </>
  );
};

export default Search;
