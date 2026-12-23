import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { auth } from "../../firebase";
import { CURRENCIES } from "../../functions/apiConfig";

const RightNav = ({ onClose }) => {
  const { user, cart, wishlist, currency } = useSelector((state) => ({ ...state }));
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const logout = () => {
    try {
      auth.signOut();
    } catch (_) {}
    localStorage.removeItem("vespera_auth");
    dispatch({ type: "LOGOUT", payload: null });
    if (onClose) onClose();
    navigate("/login");
  };

  const navLinkStyle = {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "12px 0",
    borderBottom: "1px solid rgba(217,188,140,0.12)",
    color: "#f6f2ea",
    fontSize: 14,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
  };

  return (
    <div className="d-flex flex-column" style={{ gap: 4 }}>
      <Link to="/" style={navLinkStyle} onClick={onClose}>Maison Home</Link>
      <Link to="/men" style={navLinkStyle} onClick={onClose}>Men’s Atelier</Link>
      <Link to="/women" style={navLinkStyle} onClick={onClose}>Women’s Couture</Link>
      <Link to="/category/horology" style={navLinkStyle} onClick={onClose}>Luxury Watches</Link>
      <Link to="/shop" style={navLinkStyle} onClick={onClose}>All Collections</Link>
      <Link to="/settings" style={navLinkStyle} onClick={onClose}>Settings &amp; Themes</Link>
      <Link to="/cart" style={navLinkStyle} onClick={onClose}>
        <span>Shopping Bag</span>
        <span className="vsp-pill">{(cart || []).length}</span>
      </Link>
      <Link to="/user/wishlist" style={navLinkStyle} onClick={onClose}>
        <span>Wishlist</span>
        <span className="vsp-pill">{(wishlist || []).length}</span>
      </Link>

      <div className="my-3">
        <div style={{ fontSize: 11, color: "var(--vsp-gold)", letterSpacing: "0.14em", marginBottom: 8 }}>
          CURRENCY
        </div>
        <div className="d-flex flex-wrap" style={{ gap: 8 }}>
          {Object.values(CURRENCIES).map((c) => (
            <button
              key={c.code}
              type="button"
              onClick={() => dispatch({ type: "SET_CURRENCY", payload: c.code })}
              className={currency === c.code ? "vsp-btn-gold" : "vsp-btn-outline"}
              style={{ padding: "6px 12px", fontSize: 11 }}
            >
              {c.code}
            </button>
          ))}
        </div>
      </div>

      {user && user.token ? (
        <div className="mt-3 d-flex flex-column" style={{ gap: 10 }}>
          {user.role === "admin" && (
            <a
              href="http://localhost:8001"
              target="_blank"
              rel="noopener noreferrer"
              onClick={onClose}
              className="vsp-btn-gold w-100"
            >
              Executive Portal &#8599;
            </a>
          )}
          <Link to="/user/history" onClick={onClose} className="vsp-btn-outline w-100">
            Order History
          </Link>
          <button type="button" onClick={logout} className="vsp-btn-outline w-100" style={{ borderColor: "#e36576", color: "#e36576" }}>
            Sign Out
          </button>
        </div>
      ) : (
        <div className="mt-3 d-flex flex-column" style={{ gap: 10 }}>
          <Link to="/login" onClick={onClose} className="vsp-btn-gold w-100">
            Sign In
          </Link>
          <Link to="/register" onClick={onClose} className="vsp-btn-outline w-100">
            Create Account
          </Link>
        </div>
      )}
    </div>
  );
};

export default RightNav;
