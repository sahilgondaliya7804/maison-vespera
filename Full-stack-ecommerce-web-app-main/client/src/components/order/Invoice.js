import React from "react";
import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";

const Invoice = ({ order }) => {
  const createdRaw = order?.paymentIntent?.created;
  const createdMs = createdRaw ? (createdRaw > 1e12 ? createdRaw : createdRaw * 1000) : Date.now();
  const amountUsd = Number(order?.paymentIntent?.amount || 0) / 100;
  const totalInr = `INR ${Math.round(amountUsd * 84).toLocaleString("en-IN")} (USD $${amountUsd.toLocaleString("en-US")})`;

  return (
    <Document>
      <Page style={styles.body}>
        <Text style={styles.brand}>MAISON VESPERA</Text>
        <Text style={styles.subtitle}>AHMEDABAD FLAGSHIP · INDIA — OFFICIAL ACQUISITION INVOICE</Text>

        <View style={styles.metaBox}>
          <Text style={styles.metaText}>Order Reference: {order.orderNumber || order._id}</Text>
          <Text style={styles.metaText}>Date Issued: {new Date(createdMs).toLocaleDateString()}</Text>
          <Text style={styles.metaText}>Status: {order.orderStatus}</Text>
          <Text style={styles.metaText}>
            Client: {order.shippingAddress?.name || "Private Client"} ({order.shippingAddress?.city || "Ahmedabad"})
          </Text>
          <Text style={styles.metaText}>
            Atelier Salon: Sindhu Bhavan Marg, Bodakdev, Ahmedabad · +91 98252 65692
          </Text>
        </View>

        <View style={styles.tableHeader}>
          <Text style={[styles.colTitle, styles.th]}>Edition</Text>
          <Text style={[styles.colBrand, styles.th]}>Maison</Text>
          <Text style={[styles.colQty, styles.th]}>Qty</Text>
          <Text style={[styles.colPrice, styles.th]}>Amount (INR)</Text>
        </View>

        {(order?.products || []).map((item, idx) => (
          <View key={idx} style={styles.tableRow}>
            <Text style={styles.colTitle}>{item?.product?.title || item.title}</Text>
            <Text style={styles.colBrand}>{item?.product?.brand || item.brand || "Vespera"}</Text>
            <Text style={styles.colQty}>{item.count}</Text>
            <Text style={styles.colPrice}>
              INR {Math.round((item?.product?.price || item.price || 0) * item.count * 84).toLocaleString("en-IN")}
            </Text>
          </View>
        ))}

        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total Settled:</Text>
          <Text style={styles.totalValue}>{totalInr}</Text>
        </View>

        <Text style={styles.footer}>
          Maison Vespera India · concierge@vespera.luxury · Developed by Sahil Gondaliya
        </Text>
      </Page>
    </Document>
  );
};

const styles = StyleSheet.create({
  body: { padding: 40, fontFamily: "Helvetica", color: "#1a1524" },
  brand: { fontSize: 22, fontWeight: "bold", letterSpacing: 4, textAlign: "center", color: "#16111f" },
  subtitle: { fontSize: 9, letterSpacing: 2, textAlign: "center", color: "#8c6d3f", marginTop: 4, marginBottom: 24 },
  metaBox: { padding: 12, backgroundColor: "#f7f4ee", marginBottom: 20, borderRadius: 4 },
  metaText: { fontSize: 10, marginBottom: 4 },
  tableHeader: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#d9bc8c", paddingBottom: 6, marginBottom: 6 },
  tableRow: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: "#e6e0d4", paddingVertical: 6 },
  th: { fontSize: 9, fontWeight: "bold", textTransform: "uppercase", color: "#8c6d3f" },
  colTitle: { width: "44%", fontSize: 10 },
  colBrand: { width: "22%", fontSize: 10 },
  colQty: { width: "10%", fontSize: 10, textAlign: "center" },
  colPrice: { width: "24%", fontSize: 10, textAlign: "right" },
  totalRow: { flexDirection: "row", justifyContent: "flex-end", marginTop: 18, paddingTop: 10, borderTopWidth: 1, borderTopColor: "#16111f" },
  totalLabel: { fontSize: 11, fontWeight: "bold", marginRight: 12 },
  totalValue: { fontSize: 11, fontWeight: "bold", color: "#8c6d3f" },
  footer: { marginTop: 40, fontSize: 9, textAlign: "center", color: "#777" },
});

export default Invoice;
