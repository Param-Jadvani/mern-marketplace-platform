import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams, Link as RouterLink } from "react-router-dom";
import { Box, Button, Card, CardContent, Divider, Typography } from "@mui/material";
import { clearCurrentOrder, getOrderById } from "../../redux/slice/order/OrderApi";
import Navbar from "../Navbar";

const ReceiptPage = () => {
  const { orderId } = useParams();
  const dispatch = useDispatch();
  const { currentOrder } = useSelector((state) => state.orderReducer);

  useEffect(() => {
    if (orderId) {
      dispatch(clearCurrentOrder());
      dispatch(getOrderById(orderId));
    }
    return () => {
      dispatch(clearCurrentOrder());
    };
  }, [dispatch, orderId]);

  if (!currentOrder) {
    return (
      <>
        <Navbar />
        <Box sx={{ p: 3 }}>
          <Typography>Loading receipt...</Typography>
        </Box>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <Box sx={{ p: 3, backgroundColor: "#f7f7f7", minHeight: "100vh" }}>
        <Card sx={{ maxWidth: 900, mx: "auto", p: 2, boxShadow: 4 }}>
          <CardContent>
            <Typography variant="h4" gutterBottom>
              Payment Receipt
            </Typography>
            <Typography variant="body2">Order ID: {currentOrder._id}</Typography>
            <Typography variant="body2">Receipt: {currentOrder.receipt}</Typography>
            <Typography variant="body2">Status: {currentOrder.status}</Typography>
            <Typography variant="body2">Amount: ₹{(currentOrder.amount / 100).toFixed(2)}</Typography>
            <Typography variant="body2">
              Paid At: {currentOrder.paidAt ? new Date(currentOrder.paidAt).toLocaleString() : "Pending"}
            </Typography>
            <Divider sx={{ my: 2 }} />
            <Typography variant="h6" gutterBottom>
              Items
            </Typography>
            {currentOrder.items?.map((item) => (
              <Box key={`${item.product?._id || item.title}-${item.title}`} sx={{ mb: 1 }}>
                <Typography variant="body1">
                  {item.title} x {item.quantity}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  ₹{item.price} each
                </Typography>
              </Box>
            ))}
          </CardContent>
          <Box sx={{ px: 2, pb: 2 }}>
            <Button component={RouterLink} to="/my-orders" variant="contained">
              View My Orders
            </Button>
          </Box>
        </Card>
      </Box>
    </>
  );
};

export default ReceiptPage;
