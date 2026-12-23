import React, { useState, useEffect } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Badge, Drawer, Dropdown, Menu } from "antd";
import {
  HeartOutlined,
  UserOutlined,
  MenuOutlined,
  CrownOutlined,
  LogoutOutlined,
  DashboardOutlined,
  HistoryOutlined,
  GlobalOutlined,
  SettingOutlined,
} from "@ant-design/icons";
import { useDispatch, useSelector } from "react-redux";
import { auth } from "../../firebase";
import Search from "../forms/Search";
import RightNav from "./RightNav";
import { CURRENCIES } from "../../functions/apiConfig";

const Header = () => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user, cart, wishlist, currency } = useSelector((state) => ({ ...state }));

  useEffect(() => {
    setDrawerOpen(false);
  }, [location]);

  const logout = () => {
    try {
      auth.signOut();
    } catch (_) {}
    localStorage.removeItem("vespera_auth");
    dispatch({ type: "LOGOUT", payload: null });
    navigate("/login");
  };

  const totalBagCount = (cart || []).reduce((sum, item) => sum + Number(item.count || 1), 0);

  const currencyMenu = (
    <Menu
      style={{ background: "#161121", border: "1px solid rgba(217,188,140,0.28)" }}
      onClick={({ key }) => dispatch({ type: "SET_CURRENCY", payload: key })}
    >
      {Object.values(CURRENCIES).map((c) => (
        <Menu.Item key={c.code} style={{ color: currency === c.code ? "#d9bc8c" : "#f6f2ea" }}>
          {c.label}
        </Menu.Item>
      ))}
    </Menu>
  );

  const accountMenu = (
    <Menu style={{ background: "#161121", border: "1px solid rgba(217,188,140,0.28)", minWidth: 210 }}>
      <Menu.Item key="tier" disabled style={{ color: "#d9bc8c", fontSize: 11, letterSpacing: "0.1em" }}>
        {user?.tier || (user?.role === "admin" ? "ATELIER DIRECTOR" : "PRIVATE CLIENT")}
      </Menu.Item>
      <Menu.Divider style={{ borderColor: "rgba(217,188,140,0.14)" }} />
      {user?.role === "admin" && (
        <Menu.Item
          key="admin"
          icon={<DashboardOutlined />}
          onClick={() => window.open("http://localhost:8001", "_blank", "noopener,noreferrer")}
          style={{ color: "#f6f2ea" }}
        >
          Executive Portal (8001) &#8599;
        </Menu.Item>
      )}
      <Menu.Item key="history" icon={<HistoryOutlined />} onClick={() => navigate("/user/history")} style={{ color: "#f6f2ea" }}>
        Orders, Emails &amp; Invoices
      </Menu.Item>
      <Menu.Item key="wishlist" icon={<HeartOutlined />} onClick={() => navigate("/user/wishlist")} style={{ color: "#f6f2ea" }}>
        Private Wishlist ({(wishlist || []).length})
      </Menu.Item>
      <Menu.Item key="settings" icon={<SettingOutlined />} onClick={() => navigate("/settings")} style={{ color: "#f6f2ea" }}>
        Settings &amp; Theme Studio
      </Menu.Item>
      <Menu.Item key="password" icon={<CrownOutlined />} onClick={() => navigate("/user/password")} style={{ color: "#f6f2ea" }}>
        Security &amp; Profile
      </Menu.Item>
      <Menu.Divider style={{ borderColor: "rgba(217,188,140,0.14)" }} />
      <Menu.Item key="logout" icon={<LogoutOutlined />} onClick={logout} style={{ color: "#e36576" }}>
        Sign Out
      </Menu.Item>
    </Menu>
  );

  return (
    <>
      <div className="vsp-ticker">
        Ahmedabad Flagship · Rolex · Patek Philippe · Tom Ford · Dior · Louboutin · Hermès · Privilege Code{" "}
        <strong>VESPERA20</strong>
      </div>

      <header className="vsp-header">
        <div className="vsp-header-inner">
          <div className="d-flex align-items-center" style={{ gap: 20 }}>
            <Link to="/" className="vsp-brand">
              <img src="/logo.svg" alt="Maison Vespera" />
              <div>
                <span className="vsp-brand-title">Vespera</span>
                <span className="vsp-brand-sub">Ahmedabad · India</span>
              </div>
            </Link>

            <nav className="vsp-nav-links d-none d-lg-flex">
              <NavLink to="/" end className={({ isActive }) => `vsp-nav-link ${isActive ? "active" : ""}`}>
                Maison
              </NavLink>
              <NavLink to="/men" className={({ isActive }) => `vsp-nav-link ${isActive ? "active" : ""}`}>
                Men
              </NavLink>
              <NavLink to="/women" className={({ isActive }) => `vsp-nav-link ${isActive ? "active" : ""}`}>
                Women
              </NavLink>
              <NavLink to="/category/horology" className={({ isActive }) => `vsp-nav-link ${isActive ? "active" : ""}`}>
                Watches
              </NavLink>
              <NavLink to="/shop" className={({ isActive }) => `vsp-nav-link ${isActive ? "active" : ""}`}>
                All Shop
              </NavLink>
            </nav>
          </div>

          <div className="vsp-header-actions">
            <Search />

            <Dropdown overlay={currencyMenu} trigger={["click"]}>
              <button type="button" className="vsp-icon-btn d-none d-md-inline-flex" title="Currency">
                <GlobalOutlined style={{ color: "var(--vsp-gold)" }} />
                <span>{currency}</span>
              </button>
            </Dropdown>

            <Link to="/settings" className="vsp-icon-btn d-none d-md-inline-flex" title="Settings & Themes">
              <SettingOutlined style={{ color: "var(--vsp-gold)", fontSize: 15 }} />
            </Link>

            <Link to="/user/wishlist" className="vsp-icon-btn d-none d-sm-inline-flex" title="Wishlist">
              <Badge count={(wishlist || []).length} size="small" style={{ backgroundColor: "#d9bc8c", color: "#0b0910" }}>
                <HeartOutlined style={{ color: "#f6f2ea", fontSize: 15 }} />
              </Badge>
            </Link>

            <button
              type="button"
              className="vsp-icon-btn"
              onClick={() => dispatch({ type: "SET_VISIBLE", payload: true })}
              title="Open Shopping Bag"
            >
              <Badge count={totalBagCount} size="small" style={{ backgroundColor: "#d9bc8c", color: "#0b0910" }}>
                <ShoppingBagIcon />
              </Badge>
              <span className="d-none d-md-inline" style={{ marginLeft: 4 }}>
                Bag
              </span>
            </button>

            {user && user.token ? (
              <Dropdown overlay={accountMenu} trigger={["click"]}>
                <button type="button" className="vsp-icon-btn d-none d-sm-inline-flex">
                  <UserOutlined style={{ color: "var(--vsp-gold)" }} />
                  <span className="d-none d-md-inline">
                    {user.name || (user.email && user.email.split("@")[0])}
                  </span>
                </button>
              </Dropdown>
            ) : (
              <Link to="/login" className="vsp-btn-outline d-none d-sm-inline-flex" style={{ padding: "8px 16px" }}>
                Sign In
              </Link>
            )}

            <button
              type="button"
              className="vsp-icon-btn d-lg-none"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
            >
              <MenuOutlined style={{ color: "var(--vsp-gold)" }} />
            </button>
          </div>
        </div>
      </header>

      <Drawer
        width={300}
        placement="right"
        onClose={() => setDrawerOpen(false)}
        open={drawerOpen}
        visible={drawerOpen}
        title="Maison Vespera"
      >
        <RightNav onClose={() => setDrawerOpen(false)} />
      </Drawer>
    </>
  );
};

const ShoppingBagIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
    <line x1="3" y1="6" x2="21" y2="6" />
    <path d="M16 10a4 4 0 0 1-8 0" />
  </svg>
);

export default Header;
