import axios from "axios";
import { API_URL } from "./apiConfig";

export const createProduct = async (product, authtoken) =>
  await axios.post(`${API_URL}/product`, product, { headers: { authtoken } });

export const getProductsByCount = async (count) =>
  await axios.get(`${API_URL}/products/${count}`);

export const removeProduct = async (slug, authtoken) =>
  await axios.delete(`${API_URL}/product/${slug}`, { headers: { authtoken } });

export const getProduct = async (slug) =>
  await axios.get(`${API_URL}/product/${slug}`);

export const updateProduct = async (slug, product, authtoken) =>
  await axios.put(`${API_URL}/product/${slug}`, product, { headers: { authtoken } });

export const getProducts = async (sort, order, page, perPage = 8) =>
  await axios.post(`${API_URL}/products`, { sort, order, page, perPage });

export const getProductsCount = async () =>
  await axios.get(`${API_URL}/products/total`);

export const productStar = async (productId, starData, authtoken) => {
  const payload = typeof starData === "object" ? starData : { star: starData };
  return await axios.put(`${API_URL}/product/star/${productId}`, payload, {
    headers: { authtoken },
  });
};

export const getRelated = async (productId) =>
  await axios.get(`${API_URL}/products/related/${productId}`);

export const fetchProductsByFilter = async (arg) =>
  await axios.post(`${API_URL}/search/filters`, arg);
