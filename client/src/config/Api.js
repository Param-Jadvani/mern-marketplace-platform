import axios from "axios";
import {
  getRefreshToken,
  getToken,
  removeCookies,
  setRefreshToken,
  setToken,
} from "../utils/Cookies";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

const API = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

API.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

API.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status !== 401 ||
      originalRequest?._retry ||
      originalRequest?.url === "/user/refresh-token"
    ) {
      return Promise.reject(error);
    }

    const refreshToken = getRefreshToken();
    if (!refreshToken) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      const { data } = await API.post("/user/refresh-token", { refreshToken });
      setToken(data.accessToken);
      setRefreshToken(data.refreshToken);
      originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
      return API(originalRequest);
    } catch (refreshError) {
      removeCookies("accessToken");
      removeCookies("refreshToken");
      return Promise.reject(refreshError);
    }
  }
);

export default API;
