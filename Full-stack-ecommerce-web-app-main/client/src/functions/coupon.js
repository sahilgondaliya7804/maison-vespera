import axios from "axios";
import { API_URL } from "./apiConfig";

export const getCoupons = async () =>
  await axios.get(`${API_URL}/coupons`);

export const removeCoupon = async (couponId, authtoken) =>
  await axios.delete(`${API_URL}/coupon/${couponId}`, { headers: { authtoken } });

export const createCoupon = async (coupon, authtoken) =>
  await axios.post(`${API_URL}/coupon`, { coupon }, { headers: { authtoken } });
