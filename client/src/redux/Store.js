import { configureStore } from "@reduxjs/toolkit";
import userReducer from "./slice/auth/AuthApi";
import productReducer from "./slice/product/ProductApi";
import adminReducer from "./slice/admin/AdminApi";
import cartReducer from "./slice/cart/cartApi";
import orderReducer from "./slice/order/OrderApi";

const store = configureStore({
  reducer: {
    userReducer: userReducer,
    productReducer: productReducer,
    adminReducer: adminReducer,
    cartReducer: cartReducer,
    orderReducer: orderReducer,
  },
});

export default store;
