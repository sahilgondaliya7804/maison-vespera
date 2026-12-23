import axios from "axios";
import { API_URL } from "./apiConfig";

export const userCart = async (cart, authtoken) =>
  await axios.post(`${API_URL}/user/cart`, { cart }, { headers: { authtoken } });

export const getUserCart = async (authtoken) =>
  await axios.get(`${API_URL}/user/cart`, { headers: { authtoken } });

export const emptyUserCart = async (authtoken) =>
  await axios.delete(`${API_URL}/user/cart`, { headers: { authtoken } });

export const saveUserAddress = async (address, authtoken) =>
  await axios.post(`${API_URL}/user/address`, { address }, { headers: { authtoken } });

export const addSavedAddress = async (address, authtoken) =>
  await axios.post(`${API_URL}/user/addresses`, address, { headers: { authtoken } });

export const setDefaultSavedAddress = async (id, authtoken) =>
  await axios.put(`${API_URL}/user/addresses/${id}/default`, {}, { headers: { authtoken } });

export const removeSavedAddress = async (id, authtoken) =>
  await axios.delete(`${API_URL}/user/addresses/${id}`, { headers: { authtoken } });

export const addSavedPaymentMethod = async (pm, authtoken) =>
  await axios.post(`${API_URL}/user/payment-methods`, pm, { headers: { authtoken } });

export const setDefaultPaymentMethod = async (id, authtoken) =>
  await axios.put(`${API_URL}/user/payment-methods/${id}/default`, {}, { headers: { authtoken } });

export const removeSavedPaymentMethod = async (id, authtoken) =>
  await axios.delete(`${API_URL}/user/payment-methods/${id}`, { headers: { authtoken } });

export const applyCoupon = async (coupon, authtoken) =>
  await axios.post(`${API_URL}/user/cart/coupon`, { coupon }, { headers: { authtoken } });

export const createOrder = async (stripeResponse, authtoken, extras = {}) =>
  await axios.post(
    `${API_URL}/user/order`,
    { stripeResponse, ...extras },
    { headers: { authtoken } }
  );

export const createCashOrderForUser = async (authtoken, COD, coupon, extras = {}) =>
  await axios.post(
    `${API_URL}/user/cash-order`,
    { COD, couponApplied: coupon, ...extras },
    { headers: { authtoken } }
  );

export const createUpiOrderForUser = async (authtoken, payload) =>
  await axios.post(`${API_URL}/user/upi-order`, payload, { headers: { authtoken } });

export const getUserEmails = async (authtoken) =>
  await axios.get(`${API_URL}/user/emails`, { headers: { authtoken } });

export const getUserOrders = async (authtoken) =>
  await axios.get(`${API_URL}/user/orders`, { headers: { authtoken } });

export const getWishlist = async (authtoken) =>
  await axios.get(`${API_URL}/user/wishlist`, { headers: { authtoken } });

export const removeWishlist = async (productId, authtoken) =>
  await axios.put(`${API_URL}/user/wishlist/${productId}`, {}, { headers: { authtoken } });

export const addToWishlist = async (productId, authtoken) =>
  await axios.post(`${API_URL}/user/wishlist`, { productId }, { headers: { authtoken } });

export const subscribeNewsletter = async (email) =>
  await axios.post(`${API_URL}/newsletter`, { email });
