import React from "react";
import { useSelector } from "react-redux";
import { CheckCircleOutlined, CloseCircleOutlined } from "@ant-design/icons";
import ShowPaymentInfo from "../cards/ShowPaymentInfo";
import { formatPrice } from "../../functions/apiConfig";

const Orders = ({ orders, handleStatusChange }) => {
  const { currency } = useSelector((state) => ({ ...state }));

  if (!orders || orders.length === 0) {
    return (
      <div className="text-center py-4" style={{ color: "#a79ab7" }}>
        No orders match the selected filter.
      </div>
    );
  }

  return (
    <div className="d-flex flex-column" style={{ gap: 18 }}>
      {orders.map((order) => (
        <div
          key={order._id}
          style={{
            borderRadius: 12,
            border: "1px solid rgba(217,188,140,0.2)",
            background: "rgba(255,255,255,0.02)",
            padding: 18,
          }}
        >
          <ShowPaymentInfo order={order} showStatus={false} />

          <div className="row align-items-center my-3 py-2" style={{ borderTop: "1px solid rgba(217,188,140,0.1)", borderBottom: "1px solid rgba(217,188,140,0.1)", rowGap: 10 }}>
            <div className="col-md-5" style={{ fontSize: 12.5, color: "#a79ab7" }}>
              Client:{" "}
              <strong style={{ color: "#f6f2ea" }}>
                {order.shippingAddress?.name || order.orderdBy?.name || "Private Client"}
              </strong>{" "}
              {order.shippingAddress?.city ? `· ${order.shippingAddress.city}` : ""}
            </div>
            <div className="col-md-3" style={{ fontSize: 12, color: "#d9bc8c", textTransform: "uppercase", letterSpacing: "0.1em" }}>
              Fulfillment Status
            </div>
            <div className="col-md-4">
              <select
                onChange={(e) => handleStatusChange(order._id, e.target.value)}
                className="form-control vsp-input"
                value={order.orderStatus}
                name="status"
              >
                <option value="Not Processed">Not Processed</option>
                <option value="Cash On Delivery">Cash On Delivery</option>
                <option value="Processing">Processing</option>
                <option value="Dispatched">Dispatched</option>
                <option value="Cancelled">Cancelled</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table className="vsp-table">
              <thead>
                <tr>
                  <th>Piece</th>
                  <th>Unit Price</th>
                  <th>Finish</th>
                  <th>Qty</th>
                  <th className="text-center">Courier</th>
                </tr>
              </thead>
              <tbody>
                {(order.products || []).map((p, i) => (
                  <tr key={i}>
                    <td style={{ fontWeight: 600 }}>{p?.product?.title || p.title}</td>
                    <td className="tabular-nums">{formatPrice(p?.product?.price || p.price || 0, currency)}</td>
                    <td style={{ color: "#a79ab7" }}>{p.color || p?.product?.color || "Standard"}</td>
                    <td className="tabular-nums">{p.count}</td>
                    <td className="text-center">
                      {(p?.product?.shipping || "Yes") === "Yes" ? (
                        <CheckCircleOutlined style={{ color: "#44c496" }} />
                      ) : (
                        <CloseCircleOutlined style={{ color: "#e36576" }} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
};

export default Orders;
