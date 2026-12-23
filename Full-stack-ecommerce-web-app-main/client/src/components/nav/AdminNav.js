import React from "react";
import { NavLink } from "react-router-dom";
import {
  DashboardOutlined,
  PlusSquareOutlined,
  AppstoreOutlined,
  TagsOutlined,
  BranchesOutlined,
  GiftOutlined,
  LockOutlined,
} from "@ant-design/icons";

const AdminNav = () => {
  const linkStyle = ({ isActive }) => ({
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "10px 14px",
    borderRadius: 8,
    fontSize: 13.5,
    fontWeight: isActive ? 600 : 400,
    color: isActive ? "#0b0910" : "#f6f2ea",
    background: isActive ? "linear-gradient(135deg, #e5cca0 0%, #c8a46c 100%)" : "transparent",
    border: isActive ? "1px solid #d9bc8c" : "1px solid transparent",
  });

  return (
    <aside className="vsp-panel mb-4" style={{ position: "sticky", top: 96 }}>
      <div style={{ fontSize: 11, color: "#d9bc8c", letterSpacing: "0.18em", textTransform: "uppercase", marginBottom: 14 }}>
        Atelier Director
      </div>
      <nav className="d-flex flex-column" style={{ gap: 6 }}>
        <NavLink to="/admin/dashboard" style={linkStyle}>
          <DashboardOutlined /> Command Center
        </NavLink>
        <NavLink to="/admin/product" style={linkStyle}>
          <PlusSquareOutlined /> Create Edition
        </NavLink>
        <NavLink to="/admin/products" style={linkStyle}>
          <AppstoreOutlined /> Inventory Studio
        </NavLink>
        <NavLink to="/admin/category" style={linkStyle}>
          <TagsOutlined /> Departments
        </NavLink>
        <NavLink to="/admin/subcategory" style={linkStyle}>
          <BranchesOutlined /> Capsules
        </NavLink>
        <NavLink to="/admin/coupon" style={linkStyle}>
          <GiftOutlined /> Privilege Codes
        </NavLink>
        <NavLink to="/user/password" style={linkStyle}>
          <LockOutlined /> Security
        </NavLink>
      </nav>
    </aside>
  );
};

export default AdminNav;
