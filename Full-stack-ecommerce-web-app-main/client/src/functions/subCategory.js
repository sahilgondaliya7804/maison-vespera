import axios from "axios";
import { API_URL } from "./apiConfig";

export const getSubCategories = async () =>
  await axios.get(`${API_URL}/subs`);

export const getSubCategory = async (slug) =>
  await axios.get(`${API_URL}/sub/${slug}`);

export const removeSubCategory = async (slug, authtoken) =>
  await axios.delete(`${API_URL}/sub/${slug}`, { headers: { authtoken } });

export const updateSubCategory = async (slug, category, authtoken) =>
  await axios.put(`${API_URL}/sub/${slug}`, category, { headers: { authtoken } });

export const createSubCategory = async (subCategory, authtoken) =>
  await axios.post(`${API_URL}/sub`, subCategory, { headers: { authtoken } });
