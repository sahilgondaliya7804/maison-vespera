import React, { useState, useEffect, useCallback } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import {
  DollarOutlined,
  ShoppingOutlined,
  RiseOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import AdminNav from "../../components/nav/AdminNav";
import Orders from "../../components/order/Orders";
import { changeStatus, getOrders, getAdminAnalytics } from "../../functions/admin";
import { formatPrice } from "../../functions/apiConfig";

const STATUS_FILTERS = ["All", "Not Processed", "Processing", "Dispatched", "Completed", "Cash On Delivery", "Cancelled"];

const AdminDashboard = () => {
  const [orders, setOrders] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [statusFilter, setStatusFilter] = useState("All");
  const { user, currency } = useSelector((state) => ({ ...state }));

  const loadData = useCallback(() => {
    if (!user || !user.token) return;
    getOrders(user.token).then((res) => setOrders(res.data || [])).catch(() => {});
    getAdminAnalytics(user.token).then((res) => setAnalytics(res.data || null)).catch(() => {});
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStatusChange = async (orderId, orderStatus) => {
    try {
      await changeStatus(orderId, orderStatus, user.token);
      toast.success(`Order status updated to ${orderStatus}`, { theme: "dark" });
      loadData();
    } catch (err) {
      toast.error("Failed to update status", { theme: "dark" });
    }
  };

  const filteredOrders =
    statusFilter === "All" ? orders : orders.filter((o) => o.orderStatus === statusFilter);

  const maxCatRevenue = Math.max(
    1,
    ...((analytics?.categoryBreakdown || []).map((c) => c.revenue || 0))
  );

  return (
    <div className="vsp-container py-4">
      <div className="vsp-section-head">
        <div>
          <span className="vsp-eyebrow">Executive Suite</span>
          <h1 className="vsp-section-title">Atelier Command Center</h1>
        </div>
        <Link to="/admin/product" className="vsp-btn-gold">
          + New Edition
        </Link>
      </div>

      <div className="row" style={{ rowGap: 24 }}>
        <div className="col-lg-3">
          <AdminNav />
        </div>

        <div className="col-lg-9">
          {/* KPI Row */}
          <div className="row mb-4" style={{ rowGap: 16 }}>
            <div className="col-sm-6 col-xl-3">
              <div className="vsp-panel h-100">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span style={{ fontSize: 11, color: "#d9bc8c", letterSpacing: "0.14em", textTransform: "uppercase" }}>
                    Gross Revenue
                  </span>
                  <DollarOutlined style={{ color: "#d9bc8c" }} />
                </div>
                <div className="tabular-nums" style={{ fontFamily: "var(--vsp-font-display)", fontSize: 32, color: "#efe1c6" }}>
                  {formatPrice(analytics?.totalRevenue || 0, currency)}
                </div>
              </div>
            </div>

            <div className="col-sm-6 col-xl-3">
              <div className="vsp-panel h-100">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span style={{ fontSize: 11, color: "#d9bc8c", letterSpacing: "0.14em", textTransform: "uppercase" }}>
                    Total Orders
                  </span>
                  <ShoppingOutlined style={{ color: "#d9bc8c" }} />
                </div>
                <div className="tabular-nums" style={{ fontFamily: "var(--vsp-font-display)", fontSize: 32, color: "#f6f2ea" }}>
                  {analytics?.totalOrders ?? orders.length}
                </div>
              </div>
            </div>

            <div className="col-sm-6 col-xl-3">
              <div className="vsp-panel h-100">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span style={{ fontSize: 11, color: "#d9bc8c", letterSpacing: "0.14em", textTransform: "uppercase" }}>
                    Avg Order Value
                  </span>
                  <RiseOutlined style={{ color: "#44c496" }} />
                </div>
                <div className="tabular-nums" style={{ fontFamily: "var(--vsp-font-display)", fontSize: 32, color: "#44c496" }}>
                  {formatPrice(analytics?.avgOrderValue || 0, currency)}
                </div>
              </div>
            </div>

            <div className="col-sm-6 col-xl-3">
              <div className="vsp-panel h-100">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span style={{ fontSize: 11, color: "#d9bc8c", letterSpacing: "0.14em", textTransform: "uppercase" }}>
                    Low Stock Alerts
                  </span>
                  <WarningOutlined style={{ color: "#e36576" }} />
                </div>
                <div className="tabular-nums" style={{ fontFamily: "var(--vsp-font-display)", fontSize: 32, color: "#f6f2ea" }}>
                  {analytics?.lowStockProducts?.length || 0}
                </div>
              </div>
            </div>
          </div>

          {/* Analytics Row */}
          {analytics && (
            <div className="row mb-4" style={{ rowGap: 20 }}>
              <div className="col-lg-7">
                <div className="vsp-panel h-100">
                  <h4 style={{ fontSize: 22, marginBottom: 16 }}>Department Revenue Performance</h4>
                  <div className="d-flex flex-column" style={{ gap: 12 }}>
                    {(analytics.categoryBreakdown || []).map((cat) => {
                      const pct = Math.max(6, Math.round((cat.revenue / maxCatRevenue) * 100));
                      return (
                        <div key={cat.name}>
                          <div className="d-flex justify-content-between mb-1" style={{ fontSize: 12.5 }}>
                            <span style={{ color: "#f6f2ea" }}>
                              {cat.name} <span style={{ color: "#a79ab7" }}>({cat.count} SKUs)</span>
                            </span>
                            <span className="tabular-nums" style={{ color: "#d9bc8c" }}>
                              {formatPrice(cat.revenue, currency)}
                            </span>
                          </div>
                          <div style={{ height: 7, borderRadius: 999, background: "rgba(255,255,255,0.06)", overflow: "hidden" }}>
                            <div
                              style={{
                                width: `${pct}%`,
                                height: "100%",
                                borderRadius: 999,
                                background: "linear-gradient(90deg, #c8a46c 0%, #efe1c6 100%)",
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="col-lg-5">
                <div className="vsp-panel h-100">
                  <h4 style={{ fontSize: 22, marginBottom: 16 }}>Low Stock Concierge Watch</h4>
                  {analytics.lowStockProducts?.length ? (
                    <div className="d-flex flex-column" style={{ gap: 10 }}>
                      {analytics.lowStockProducts.map((p) => (
                        <div
                          key={p._id}
                          className="d-flex justify-content-between align-items-center p-2"
                          style={{
                            borderRadius: 8,
                            border: "1px solid rgba(217,188,140,0.14)",
                            background: "rgba(255,255,255,0.02)",
                          }}
                        >
                          <Link to={`/admin/product/${p.slug}`} style={{ fontSize: 13, color: "#f6f2ea" }}>
                            {p.title}
                          </Link>
                          <span className="vsp-badge" style={{ borderColor: "#e36576", color: "#e36576" }}>
                            {p.quantity} left
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p style={{ color: "#a79ab7", fontSize: 13 }}>All atelier editions are comfortably stocked.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Orders Management */}
          <div className="vsp-panel">
            <div className="d-flex flex-wrap justify-content-between align-items-center mb-3" style={{ gap: 12 }}>
              <h3 style={{ fontSize: 26, margin: 0 }}>Order Fulfillment Queue</h3>
              <div className="d-flex flex-wrap" style={{ gap: 6 }}>
                {STATUS_FILTERS.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={statusFilter === st ? "vsp-btn-gold" : "vsp-pill"}
                    style={{ cursor: "pointer", padding: "5px 12px", fontSize: 11 }}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <Orders orders={filteredOrders} handleStatusChange={handleStatusChange} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
