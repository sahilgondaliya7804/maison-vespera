import React from "react";
import { NavLink } from "react-router-dom";
import { HistoryOutlined, HeartOutlined, LockOutlined } from "@ant-design/icons";

const UserNav = () => {
  const linkStyle = ({ isActive }) => ({
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "11px 14px",
    borderRadius: 8,
    fontSize: 13.5,
    fontWeight: isActive ? 600 : 400,
    color: isActive ? "#0b0910" : "#f6f2ea",
    background: isActive ? "linear-gradient(135deg, #e5cca0 0%, #c8a46c 100%)" : "transparent",
    border: isActive ? "1px solid #d9bc8c" : "1px solid transparent",
  });

  return (
    <aside className="vsp-panel mb-4">
      <div style={{ fontSize: 11, color: "#d9bc8c", letterSpacing: "0.18em", textTransform: "uppercase", marginBottom: 14 }}>
        Client Portal
      </div>
      <nav className="d-flex flex-column" style={{ gap: 6 }}>
        <NavLink to="/user/history" style={linkStyle}>
          <HistoryOutlined /> Orders & Invoices
        </NavLink>
        <NavLink to="/user/wishlist" style={linkStyle}>
          <HeartOutlined /> Private Wishlist
        </NavLink>
        <NavLink to="/user/password" style={linkStyle}>
          <LockOutlined /> Security & Profile
        </NavLink>
      </nav>
    </aside>
  );
};

export default UserNav;
