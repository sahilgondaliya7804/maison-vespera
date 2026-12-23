import axios from "axios";
import { API_URL } from "./apiConfig";

export const getOrders = async (authtoken) =>
  await axios.get(`${API_URL}/admin/orders`, { headers: { authtoken } });

export const changeStatus = async (orderId, orderStatus, authtoken) =>
  await axios.put(
    `${API_URL}/admin/order-status`,
    { orderId, orderStatus },
    { headers: { authtoken } }
  );

export const getAdminAnalytics = async (authtoken) =>
  await axios.get(`${API_URL}/admin/analytics`, { headers: { authtoken } });
