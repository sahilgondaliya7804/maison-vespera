import axios from "axios";
import { API_URL } from "./apiConfig";

export const getCategories = async () =>
  await axios.get(`${API_URL}/categories`);

export const getCategory = async (slug) =>
  await axios.get(`${API_URL}/category/${slug}`);

export const removeCategory = async (slug, authtoken) =>
  await axios.delete(`${API_URL}/category/${slug}`, { headers: { authtoken } });

export const updateCategory = async (slug, category, authtoken) =>
  await axios.put(`${API_URL}/category/${slug}`, category, { headers: { authtoken } });

export const createCategory = async (category, authtoken) =>
  await axios.post(`${API_URL}/category`, category, { headers: { authtoken } });

export const getCategorySubs = async (_id) =>
  await axios.get(`${API_URL}/categories/subs/${_id}`);
