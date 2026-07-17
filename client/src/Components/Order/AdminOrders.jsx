import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Box, Button, Card, CardContent, Divider, MenuItem, TextField, Typography } from "@mui/material";
import { getAllOrders, updateOrderStatus } from "../../redux/slice/order/OrderApi";

const AdminOrders = () => {
  const dispatch = useDispatch();
  const { orders, loading } = useSelector((state) => state.orderReducer);

  useEffect(() => {
    dispatch(getAllOrders());
  }, [dispatch]);

  const handleStatusChange = async (orderId, status) => {
    await dispatch(updateOrderStatus({ orderId, status }));
    dispatch(getAllOrders());
  };

  return (
    <Box>
      <Typography variant="h5" gutterBottom>
        Order Management
      </Typography>
      {loading ? (
        <Typography>Loading orders...</Typography>
      ) : orders?.length ? (
        orders.map((order) => (
          <Card key={order._id} sx={{ mb: 2 }}>
            <CardContent>
              <Typography variant="h6">{order.receipt}</Typography>
              <Typography variant="body2">
                Customer: {order.user?.username} ({order.user?.email})
              </Typography>
              <Typography variant="body2">Status: {order.status}</Typography>
              <Typography variant="body2">
                Amount: ₹{(order.amount / 100).toFixed(2)}
              </Typography>
              <Divider sx={{ my: 1 }} />
              <Typography variant="body2">Items: {order.items?.length || 0}</Typography>
            </CardContent>
            <Box sx={{ px: 2, pb: 2, display: "flex", gap: 2, alignItems: "center" }}>
              <TextField
                select
                size="small"
                label="Status"
                defaultValue={order.status}
                onChange={(e) => handleStatusChange(order._id, e.target.value)}
                sx={{ minWidth: 160 }}
              >
                {["CREATED", "PAID", "FAILED", "CANCELLED"].map((status) => (
                  <MenuItem key={status} value={status}>
                    {status}
                  </MenuItem>
                ))}
              </TextField>
              <Button href={`/receipt/${order._id}`} target="_blank" variant="outlined">
                Open Receipt
              </Button>
            </Box>
          </Card>
        ))
      ) : (
        <Typography>No orders found.</Typography>
      )}
    </Box>
  );
};

export default AdminOrders;
