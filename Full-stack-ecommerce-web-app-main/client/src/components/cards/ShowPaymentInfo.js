import React from "react";
import { useSelector } from "react-redux";
import { formatPrice } from "../../functions/apiConfig";

export const formatPaymentDate = (rawCreated) => {
  if (!rawCreated) return new Date().toLocaleDateString();
  const ms = rawCreated > 1e12 ? rawCreated : rawCreated * 1000;
  return new Date(ms).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const ShowPaymentInfo = ({ order, showStatus = true }) => {
  const { currency } = useSelector((state) => ({ ...state }));
  const amountUsd = Number(order?.paymentIntent?.amount || 0) / 100;

  return (
    <div className="d-flex flex-wrap align-items-center justify-content-between" style={{ gap: 12 }}>
      <div className="d-flex flex-wrap align-items-center" style={{ gap: 18 }}>
        <div>
          <div style={{ fontSize: 10.5, color: "#d9bc8c", letterSpacing: "0.12em", textTransform: "uppercase" }}>
            Order Reference
          </div>
          <div className="tabular-nums" style={{ fontWeight: 600, color: "#f6f2ea" }}>
            {order.orderNumber || order.paymentIntent?.id || order._id}
          </div>
        </div>

        <div>
          <div style={{ fontSize: 10.5, color: "#d9bc8c", letterSpacing: "0.12em", textTransform: "uppercase" }}>
            Total Settled
          </div>
          <div className="tabular-nums" style={{ fontWeight: 600, color: "#efe1c6" }}>
            {formatPrice(amountUsd, currency)}
          </div>
        </div>

        <div>
          <div style={{ fontSize: 10.5, color: "#d9bc8c", letterSpacing: "0.12em", textTransform: "uppercase" }}>
            Method
          </div>
          <div style={{ color: "#cfc5dc", textTransform: "capitalize" }}>
            {order.paymentIntent?.brand || order.paymentIntent?.payment_method_types?.[0] || "Card"}
          </div>
        </div>

        <div>
          <div style={{ fontSize: 10.5, color: "#d9bc8c", letterSpacing: "0.12em", textTransform: "uppercase" }}>
            Date
          </div>
          <div style={{ color: "#cfc5dc" }}>
            {formatPaymentDate(order.paymentIntent?.created || Date.parse(order.createdAt))}
          </div>
        </div>
      </div>

      {showStatus && (
        <span className="vsp-badge" style={{ padding: "6px 14px", fontSize: 11 }}>
          {order.orderStatus}
        </span>
      )}
    </div>
  );
};

export default ShowPaymentInfo;
