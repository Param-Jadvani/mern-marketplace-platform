import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import API from "../../../config/Api";

export const createRazorpayOrder = createAsyncThunk(
  "order/createRazorpayOrder",
  async (payload, { rejectWithValue }) => {
    try {
      const res = await API.post("/api/create-order", payload);
      return res.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || "Failed to create order.");
    }
  }
);

export const verifyRazorpayPayment = createAsyncThunk(
  "order/verifyRazorpayPayment",
  async (payload, { rejectWithValue }) => {
    try {
      const res = await API.post("/api/verify-payment", payload);
      return res.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || "Failed to verify payment.");
    }
  }
);

export const getMyOrders = createAsyncThunk(
  "order/getMyOrders",
  async (_, { rejectWithValue }) => {
    try {
      const res = await API.get("/api/orders/me");
      return res.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || "Failed to load orders.");
    }
  }
);

export const getAllOrders = createAsyncThunk(
  "order/getAllOrders",
  async (_, { rejectWithValue }) => {
    try {
      const res = await API.get("/api/orders");
      return res.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || "Failed to load orders.");
    }
  }
);

export const getOrderById = createAsyncThunk(
  "order/getOrderById",
  async (orderId, { rejectWithValue }) => {
    try {
      const res = await API.get(`/api/orders/${orderId}`);
      return res.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || "Failed to load order.");
    }
  }
);

export const updateOrderStatus = createAsyncThunk(
  "order/updateOrderStatus",
  async ({ orderId, status }, { rejectWithValue }) => {
    try {
      const res = await API.patch(`/api/orders/${orderId}/status`, { status });
      return res.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || "Failed to update order.");
    }
  }
);

const orderSlice = createSlice({
  name: "order",
  initialState: {
    orders: [],
    currentOrder: null,
    loading: false,
    error: null,
  },
  reducers: {
    clearCurrentOrder: (state) => {
      state.currentOrder = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(createRazorpayOrder.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createRazorpayOrder.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(createRazorpayOrder.rejected, (state, { payload }) => {
        state.loading = false;
        state.error = payload;
      })
      .addCase(verifyRazorpayPayment.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(verifyRazorpayPayment.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(verifyRazorpayPayment.rejected, (state, { payload }) => {
        state.loading = false;
        state.error = payload;
      })
      .addCase(getMyOrders.fulfilled, (state, { payload }) => {
        state.orders = payload;
      })
      .addCase(getAllOrders.fulfilled, (state, { payload }) => {
        state.orders = payload;
      })
      .addCase(getOrderById.fulfilled, (state, { payload }) => {
        state.currentOrder = payload;
      })
      .addCase(updateOrderStatus.fulfilled, (state, { payload }) => {
        state.currentOrder = payload;
        state.orders = state.orders.map((order) =>
          order._id === payload._id ? payload : order
        );
      });
  },
});

export const { clearCurrentOrder } = orderSlice.actions;
export default orderSlice.reducer;
