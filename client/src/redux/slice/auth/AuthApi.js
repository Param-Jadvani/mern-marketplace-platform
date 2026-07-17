import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import API from "../../../config/Api.js";
import {
  decodeToken,
  getToken,
  removeCookies,
  setRefreshToken,
  setToken,
} from "../../../utils/Cookies.js";

const token = getToken();
const data = token ? decodeToken(token) : null;

const intialState = {
  user: data ? data : {},
  isLogin: !!data,
  isActive: data ? data.isActive : true,
  isLoading: false,
  error: null,
};

const createAccount = createAsyncThunk(
  "user/create",
  async (signupData, { rejectWithValue }) => {
    try {
      const res = await API.post("/user/register", signupData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      if (res.data.accessToken && res.data.refreshToken) {
        setToken(res.data.accessToken);
        setRefreshToken(res.data.refreshToken);
      }
      res.data.isActive = res.data.user.isActive;
      return res.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || "Signup failed.");
    }
  }
);

const loginAccount = createAsyncThunk(
  "user/login",
  async (loginData, { rejectWithValue }) => {
    try {
      const res = await API.post("/user/login", loginData);
      if (res.data) {
        setToken(res.data.accessToken);
        setRefreshToken(res.data.refreshToken);
        res.data.isActive = res.data.user.isActive;
        delete res.data.user.isActive;
        return res.data;
      } else {
        return rejectWithValue("Your account is not activated.");
      }
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || "Login failed.");
    }
  }
);

const userSlice = createSlice({
  name: "user",
  initialState: intialState,
  reducers: {
    logout: (state) => {
      state.user = {};
      state.isLogin = false;
      state.isActive = true;
      state.isLoading = false;
      state.error = null;
      removeCookies("accessToken");
      removeCookies("refreshToken");
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(createAccount.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(createAccount.fulfilled, (state, { payload }) => {
        state.user = payload.user;
        state.isActive = payload.isActive;
        state.isLogin = Boolean(payload.accessToken);
        state.isLoading = false;
      })
      .addCase(createAccount.rejected, (state, { payload }) => {
        state.isLoading = false;
        state.error = payload;
      })
      .addCase(loginAccount.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(loginAccount.fulfilled, (state, { payload }) => {
        state.user = payload.user;
        state.isActive = payload.isActive;
        state.isLogin = true;
        state.isLoading = false;
      })
      .addCase(loginAccount.rejected, (state, { payload }) => {
        state.isLoading = false;
        state.error = payload;
      });
  },
});

const userReducer = userSlice.reducer;
export const { logout } = userSlice.actions;
export { createAccount, loginAccount };
export default userReducer;
