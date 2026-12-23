import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { CheckCircleOutlined, FilePdfOutlined, MailOutlined } from "@ant-design/icons";
import { PDFDownloadLink } from "@react-pdf/renderer";
import UserNav from "../../components/nav/UserNav";
import ShowPaymentInfo from "../../components/cards/ShowPaymentInfo";
import Invoice from "../../components/order/Invoice";
import EmailPreviewModal from "../../components/order/EmailPreviewModal";
import { getUserOrders, getUserEmails } from "../../functions/user";
import { formatPrice } from "../../functions/apiConfig";

const STAGES = ["Not Processed", "Processing", "Dispatched", "Completed"];

const OrderTracker = ({ status }) => {
  if (status === "Cancelled") {
    return (
      <div className="my-3 p-2" style={{ borderRadius: 6, background: "rgba(227,101,118,0.12)", color: "#e36576", fontSize: 12.5 }}>
        This order was cancelled.
      </div>
    );
  }
  const normalized = status === "Cash On Delivery" ? "Not Processed" : status;
  const activeIdx = Math.max(0, STAGES.indexOf(normalized));

  return (
    <div className="my-3 py-3" style={{ borderTop: "1px solid var(--vsp-border)", borderBottom: "1px solid var(--vsp-border)" }}>
      <div className="row text-center" style={{ rowGap: 10 }}>
        {STAGES.map((stage, i) => {
          const done = i <= activeIdx;
          return (
            <div key={stage} className="col-3">
              <div
                style={{
                  width: 26,
                  height: 26,
                  margin: "0 auto 6px",
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 12,
                  background: done ? "var(--vsp-gold)" : "rgba(255,255,255,0.06)",
                  color: done ? "#0b0910" : "var(--vsp-ink-muted)",
                  fontWeight: 600,
                }}
              >
                {done ? <CheckCircleOutlined /> : i + 1}
              </div>
              <div style={{ fontSize: 11, color: done ? "var(--vsp-gold-bright)" : "var(--vsp-ink-muted)" }}>
                {stage === "Not Processed" ? "Confirmed" : stage}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const History = () => {
  const [orders, setOrders] = useState([]);
  const [emails, setEmails] = useState([]);
  const [activeEmail, setActiveEmail] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user, currency } = useSelector((state) => ({ ...state }));

  useEffect(() => {
    if (!user || !user.token) return;
    Promise.all([
      getUserOrders(user.token).catch(() => ({ data: [] })),
      getUserEmails(user.token).catch(() => ({ data: [] })),
    ]).then(([ordRes, emlRes]) => {
      setOrders(ordRes.data || []);
      setEmails(emlRes.data || []);
      setLoading(false);
    });
  }, [user]);

  const findEmailForOrder = (order) => {
    const ref = order.orderNumber || order._id;
    return emails.find((e) => e.orderNumber === ref) || null;
  };

  return (
    <div className="vsp-container py-4">
      <div className="vsp-section-head">
        <div>
          <span className="vsp-eyebrow">Private Client Archive</span>
          <h1 className="vsp-section-title">Acquisitions, Emails &amp; Invoices</h1>
        </div>
      </div>

      <div className="row" style={{ rowGap: 24 }}>
        <div className="col-lg-3">
          <UserNav />
        </div>

        <div className="col-lg-9">
          {loading ? (
            <div className="vsp-panel text-center" style={{ color: "var(--vsp-gold)" }}>
              Loading your acquisitions...
            </div>
          ) : orders.length === 0 ? (
            <div className="vsp-panel text-center py-5">
              <h3 style={{ fontSize: 26 }}>No Acquisitions Recorded Yet</h3>
              <p style={{ color: "var(--vsp-ink-muted)", marginBottom: 20 }}>
                Explore the collection to place your first order.
              </p>
              <Link to="/shop" className="vsp-btn-gold">Explore Collection</Link>
            </div>
          ) : (
            <div className="d-flex flex-column" style={{ gap: 22 }}>
              {orders.map((order) => {
                const emailRecord = findEmailForOrder(order);
                return (
                  <div key={order._id} className="vsp-panel">
                    <ShowPaymentInfo order={order} />
                    <OrderTracker status={order.orderStatus} />

                    <div style={{ overflowX: "auto" }}>
                      <table className="vsp-table">
                        <thead>
                          <tr>
                            <th>Edition</th>
                            <th>Finish / Size</th>
                            <th>Qty</th>
                            <th>Price</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(order.products || []).map((p, i) => (
                            <tr key={i}>
                              <td>
                                <Link to={`/product/${p?.product?.slug || ""}`} style={{ fontWeight: 600 }}>
                                  {p?.product?.title || p.title}
                                </Link>
                              </td>
                              <td style={{ color: "var(--vsp-ink-muted)", fontSize: 13 }}>
                                {p.color || p?.product?.color || "Standard"} {p.size ? `· ${p.size}` : ""}
                              </td>
                              <td className="tabular-nums">{p.count}</td>
                              <td className="tabular-nums" style={{ color: "var(--vsp-gold-bright)" }}>
                                {formatPrice((p?.product?.price || p.price || 0) * p.count, currency)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="d-flex flex-wrap justify-content-between align-items-center mt-3 pt-3" style={{ borderTop: "1px solid var(--vsp-border)", gap: 10 }}>
                      <span style={{ fontSize: 12.5, color: "var(--vsp-ink-muted)" }}>
                        {order.giftWrap ? "Velvet Coffret Presentation Included" : "Standard Atelier Packaging"}
                      </span>
                      <div className="d-flex flex-wrap" style={{ gap: 10 }}>
                        {emailRecord && (
                          <button
                            type="button"
                            onClick={() => setActiveEmail(emailRecord)}
                            className="vsp-btn-outline"
                            style={{ padding: "8px 16px", fontSize: 11.5 }}
                          >
                            <MailOutlined /> View Order Email
                          </button>
                        )}
                        <PDFDownloadLink
                          document={<Invoice order={order} />}
                          fileName={`${order.orderNumber || order._id}-vespera-invoice.pdf`}
                          className="vsp-btn-outline"
                          style={{ padding: "8px 16px", fontSize: 11.5 }}
                        >
                          <FilePdfOutlined /> Download PDF Invoice
                        </PDFDownloadLink>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <EmailPreviewModal
        emailData={activeEmail}
        open={Boolean(activeEmail)}
        onClose={() => setActiveEmail(null)}
      />
    </div>
  );
};

export default History;
