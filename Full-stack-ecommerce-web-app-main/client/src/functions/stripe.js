import axios from "axios";
import { API_URL } from "./apiConfig";

export const createPaymentIntent = async (coupon, authtoken) =>
  await axios.post(
    `${API_URL}/create-payment-intent`,
    { couponApplied: coupon },
    { headers: { authtoken } }
  );
