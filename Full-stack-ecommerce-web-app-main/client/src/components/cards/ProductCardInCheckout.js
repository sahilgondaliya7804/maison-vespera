import React from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { CheckCircleOutlined, CloseCircleOutlined, DeleteOutlined } from "@ant-design/icons";
import { formatPrice } from "../../functions/apiConfig";

const ProductCardInCheckout = ({ product, index }) => {
  const dispatch = useDispatch();
  const { currency } = useSelector((state) => ({ ...state }));
  const colors = product.colors?.length ? product.colors : ["Black", "Brown", "Gray", "Blue", "White"];

  const updateCart = (updater) => {
    let cart = [];
    if (typeof window !== "undefined" && localStorage.getItem("cart")) {
      cart = JSON.parse(localStorage.getItem("cart"));
    }
    const next = updater(cart);
    localStorage.setItem("cart", JSON.stringify(next));
    dispatch({ type: "ADD_TO_CART", payload: next });
  };

  const handleColorChange = (e) => {
    const val = e.target.value;
    updateCart((cart) =>
      cart.map((item, i) => (i === index ? { ...item, color: val } : item))
    );
  };

  const handleQuantityChange = (deltaOrVal, isExact = false) => {
    const raw = isExact ? Number(deltaOrVal) : Number(product.count || 1) + deltaOrVal;
    const count = raw < 1 ? 1 : raw;
    const maxQty = Number(product.quantity || 99);
    if (count > maxQty) {
      toast.error(`Maximum available in atelier: ${maxQty}`, { theme: "dark" });
      return;
    }
    updateCart((cart) =>
      cart.map((item, i) => (i === index ? { ...item, count } : item))
    );
  };

  const handleRemove = () => {
    updateCart((cart) => cart.filter((_, i) => i !== index));
    toast.info(`${product.title} removed from bag`, { theme: "dark" });
  };

  return (
    <tr>
      <td>
        <Link to={`/product/${product.slug}`}>
          <img
            src={product.images?.[0]?.url || "/images/brands/rolex-daytona.jpg"}
            alt={product.title}
            className="vsp-thumb-stage"
            style={{ width: 64, height: 64 }}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = "/images/brands/rolex-daytona.jpg";
            }}
          />
        </Link>
      </td>
      <td>
        <Link to={`/product/${product.slug}`} style={{ fontWeight: 600, color: "#f6f2ea" }}>
          {product.title}
        </Link>
        <div style={{ fontSize: 12, color: "#a79ab7" }}>
          {product.brand || "Maison Vespera"} {product.size ? `· ${product.size}` : ""}
        </div>
      </td>
      <td className="tabular-nums">{formatPrice(product.price, currency)}</td>
      <td>
        <select
          className="form-control vsp-input"
          style={{ minWidth: 110, padding: "6px 10px" }}
          onChange={handleColorChange}
          value={product.color || "Black"}
        >
          {colors.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </td>
      <td>
        <div className="d-inline-flex align-items-center" style={{ border: "1px solid rgba(217,188,140,0.28)", borderRadius: 4 }}>
          <button
            type="button"
            onClick={() => handleQuantityChange(-1)}
            style={{ background: "transparent", color: "#f6f2ea", padding: "5px 10px", cursor: "pointer" }}
          >
            −
          </button>
          <span className="tabular-nums px-2">{product.count}</span>
          <button
            type="button"
            onClick={() => handleQuantityChange(1)}
            style={{ background: "transparent", color: "#f6f2ea", padding: "5px 10px", cursor: "pointer" }}
          >
            +
          </button>
        </div>
      </td>
      <td className="text-center">
        {product.shipping === "Yes" ? (
          <CheckCircleOutlined style={{ color: "#44c496", fontSize: 16 }} />
        ) : (
          <CloseCircleOutlined style={{ color: "#d9bc8c", fontSize: 16 }} />
        )}
      </td>
      <td className="tabular-nums" style={{ fontWeight: 600, color: "#efe1c6" }}>
        {formatPrice(product.price * product.count, currency)}
      </td>
      <td className="text-center">
        <button
          type="button"
          onClick={handleRemove}
          style={{ background: "transparent", color: "#e36576", cursor: "pointer", padding: 6 }}
          aria-label="Remove product"
        >
          <DeleteOutlined />
        </button>
      </td>
    </tr>
  );
};

export default ProductCardInCheckout;
