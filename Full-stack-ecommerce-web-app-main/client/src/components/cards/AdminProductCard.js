import React from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { EditOutlined, DeleteOutlined } from "@ant-design/icons";
import { formatPrice } from "../../functions/apiConfig";

const AdminProductCard = ({ product, handleRemove }) => {
  const { currency } = useSelector((state) => ({ ...state }));
  const { title, description, images, slug, price, quantity, brand } = product;

  return (
    <article className="vsp-product-card">
      <div className="vsp-product-media">
        <img
          src={images && images.length ? images[0].url : "/images/brands/rolex-daytona.jpg"}
          alt={title}
        />
        <div className="vsp-card-badges">
          <span className="vsp-badge">Stock: {quantity ?? 0}</span>
        </div>
      </div>

      <div className="vsp-product-body">
        <div className="vsp-product-meta">
          <span>{brand || "Maison Vespera"}</span>
          <span className="tabular-nums">{formatPrice(price, currency)}</span>
        </div>
        <div className="vsp-product-title">{title}</div>
        <p className="vsp-product-sub">{description}</p>

        <div className="d-flex mt-auto pt-2" style={{ gap: 8 }}>
          <Link
            to={`/admin/product/${slug}`}
            className="vsp-btn-outline flex-grow-1"
            style={{ padding: "8px 10px", fontSize: 11 }}
          >
            <EditOutlined /> Edit
          </Link>
          <button
            type="button"
            onClick={() => handleRemove(slug)}
            className="vsp-btn-outline"
            style={{ padding: "8px 12px", borderColor: "#e36576", color: "#e36576", fontSize: 11 }}
          >
            <DeleteOutlined /> Delete
          </button>
        </div>
      </div>
    </article>
  );
};

export default AdminProductCard;
