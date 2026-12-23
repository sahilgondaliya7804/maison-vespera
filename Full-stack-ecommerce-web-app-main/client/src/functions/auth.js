import axios from "axios";
import { API_URL } from "./apiConfig";

export const createOrUpdateUser = async (authToken) =>
  await axios.post(`${API_URL}/create-or-update-user`, {}, { headers: { authToken } });

export const currentUser = async (authToken) =>
  await axios.post(`${API_URL}/current-user`, {}, { headers: { authToken } });

export const currentAdmin = async (authToken) =>
  await axios.post(`${API_URL}/current-admin`, {}, { headers: { authToken } });

export const registerUser = async (payload) =>
  await axios.post(`${API_URL}/auth/register`, payload);

export const loginUser = async (payload) =>
  await axios.post(`${API_URL}/auth/login`, payload);

export const demoLoginUser = async (role = "subscriber") =>
  await axios.post(`${API_URL}/auth/demo-login`, { role });

export const forgotPasswordRequest = async (email) =>
  await axios.post(`${API_URL}/auth/forgot-password`, { email });

export const updateAccountPassword = async (password, authtoken) =>
  await axios.put(`${API_URL}/auth/password`, { password }, { headers: { authtoken } });

export const updateAccountProfile = async (profile, authtoken) =>
  await axios.put(`${API_URL}/user/profile`, profile, { headers: { authtoken } });
