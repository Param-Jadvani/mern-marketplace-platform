import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link as RouterLink } from "react-router-dom";
import { Box, Button, Card, CardContent, Divider, Typography } from "@mui/material";
import { getMyOrders } from "../../redux/slice/order/OrderApi";
import Navbar from "../Navbar";

const CustomerOrders = () => {
  const dispatch = useDispatch();
  const { orders, loading } = useSelector((state) => state.orderReducer);

  useEffect(() => {
    dispatch(getMyOrders());
  }, [dispatch]);

  return (
    <>
      <Navbar />
      <Box sx={{ p: 3, backgroundColor: "#f7f7f7", minHeight: "100vh" }}>
        <Typography variant="h4" gutterBottom>
          My Orders
        </Typography>
        {loading ? (
          <Typography>Loading orders...</Typography>
        ) : orders?.length ? (
          orders.map((order) => (
            <Card key={order._id} sx={{ mb: 2, boxShadow: 2 }}>
              <CardContent>
                <Typography variant="h6">{order.receipt}</Typography>
                <Typography variant="body2">Status: {order.status}</Typography>
                <Typography variant="body2">
                  Amount: ₹{(order.amount / 100).toFixed(2)}
                </Typography>
                <Typography variant="body2">
                  Created: {new Date(order.createdAt).toLocaleString()}
                </Typography>
                <Divider sx={{ my: 1 }} />
                <Typography variant="body2">
                  Items: {order.items?.length || 0}
                </Typography>
              </CardContent>
              <Box sx={{ px: 2, pb: 2 }}>
                <Button component={RouterLink} to={`/receipt/${order._id}`} variant="outlined">
                  View Receipt
                </Button>
              </Box>
            </Card>
          ))
        ) : (
          <Typography>No orders found.</Typography>
        )}
      </Box>
    </>
  );
};

export default CustomerOrders;
