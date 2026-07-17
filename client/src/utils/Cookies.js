import Cookies from "js-cookie";
import { jwtDecode } from "jwt-decode";

// Get token from cookies
export const getToken = () => {
  const token = Cookies.get("accessToken");
  return token;
};

export const getRefreshToken = () => {
  return Cookies.get("refreshToken");
};

export const setToken = (token) => {
  Cookies.set("accessToken", token, { expires: 1 });
};

export const setRefreshToken = (token) => {
  Cookies.set("refreshToken", token, { expires: 7 });
};

// Remove a specific key from cookies
export const removeCookies = (key) => {
  Cookies.remove(key);
};

export const decodeToken = (token) => {
  return jwtDecode(token);
};
