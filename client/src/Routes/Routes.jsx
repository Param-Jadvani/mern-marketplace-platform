import { lazy, Suspense } from "react";
import { Route, Routes as ParentRoute } from "react-router-dom";
import PrivateRoute from "./PrivateRoute";

const Home = lazy(() => import("../pages/Home"));
const UserSignup = lazy(() => import("../pages/auth/Register/UserSignup"));
const AdminSignup = lazy(() => import("../pages/auth/Register/AdminSignup"));
const Login = lazy(() => import("../pages/auth/Login/Login"));
const SuperAdminDashboard = lazy(() =>
  import("../pages/superadmin/SuperAdminDashboard")
);
const AdminDashBoard = lazy(() => import("../pages/admin/AdminDashBoard"));
const ProductDetailPage = lazy(() =>
  import("../Components/Product/ProductDetailPage")
);
const Product = lazy(() => import("../Components/Product/Product"));
const Profile = lazy(() => import("../Components/Profile"));
const Cart = lazy(() => import("../Components/Cart"));
const ReceiptPage = lazy(() => import("../Components/Order/ReceiptPage"));
const CustomerOrders = lazy(() => import("../Components/Order/CustomerOrders"));
const AdminOrders = lazy(() => import("../Components/Order/AdminOrders"));

const Routes = () => {
  return (
    <div>
      <Suspense fallback={<div>Loading...</div>}>
        <ParentRoute>
          {/* Public Routes */}
          <Route path="/" element={<Home />} />
          <Route path="/signup/user" element={<UserSignup />} />
          <Route path="/signup/admin" element={<AdminSignup />} />
          <Route path="/login" element={<Login />} />
          <Route path="products" element={<Product />} />
          <Route
            path="/profile"
            element={<PrivateRoute allowedRoles={["USER", "ADMIN", "SUPERADMIN"]}><Profile /></PrivateRoute>}
          />
          <Route
            path="/cart"
            element={<PrivateRoute allowedRoles={["USER"]}><Cart /></PrivateRoute>}
          />
          <Route
            path="/receipt/:orderId"
            element={
              <PrivateRoute allowedRoles={["USER", "ADMIN", "SUPERADMIN"]}>
                <ReceiptPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/my-orders"
            element={
              <PrivateRoute allowedRoles={["USER", "ADMIN", "SUPERADMIN"]}>
                <CustomerOrders />
              </PrivateRoute>
            }
          />

          {/* Private Routes */}
          <Route
            path="/superAdmin/Dashboard"
            element={
              <PrivateRoute allowedRoles={["SUPERADMIN"]}>
                <SuperAdminDashboard />
              </PrivateRoute>
            }
          />
          <Route
            path="/admin/Dashboard"
            element={
              <PrivateRoute allowedRoles={["ADMIN"]}>
                <AdminDashBoard />
              </PrivateRoute>
            }
          />
          <Route
            path="/admin/orders"
            element={
              <PrivateRoute allowedRoles={["ADMIN", "SUPERADMIN"]}>
                <AdminOrders />
              </PrivateRoute>
            }
          />
          <Route path="/product/:id" element={<ProductDetailPage />} />
          <Route path="*" element={<Home />} />
        </ParentRoute>
      </Suspense>
    </div>
  );
};

export default Routes;
