import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  getCartByUserId,
  removeFromCart,
  increaseCart,
  decreaseCart,
} from "../redux/slice/cart/cartApi";
import {
  Button,
  Grid,
  Typography,
  IconButton,
  TextField,
  Box,
  Card,
  CardContent,
  CardActions,
  Divider,
} from "@mui/material";
import { Add, Remove, Delete } from "@mui/icons-material";
import Navbar from "./Navbar";
import Alert from "./Alert";
import { getImageUrl } from "../utils/imageUrl";
import API from "../config/Api";

const Cart = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { cart } = useSelector((state) => state.cartReducer);
  const { user } = useSelector((state) => state.userReducer);
  const [loading, setLoading] = useState(false); // Added loading state
  const [paying, setPaying] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState("");

  const loadRazorpayScript = () =>
    new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }

      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  useEffect(() => {
    if (user?._id) {
      dispatch(getCartByUserId());
    }
  }, [dispatch, user]);

  const calculateTotal = () => {
    const cartArray = Array.isArray(cart) ? cart : [];
    const totalAmount = cartArray.reduce(
      (sum, item) => sum + item.product.price * item.quantity,
      0
    );
    const gstAmount = totalAmount * 0.18; // 18% GST
    const finalAmount = totalAmount + gstAmount;

    return { totalAmount, gstAmount, finalAmount };
  };

  const { totalAmount, gstAmount, finalAmount } = calculateTotal();

  const createOrder = async (amount) => {
    const { data } = await API.post("/api/create-order", {
      amount,
      currency: "INR",
    });
    return data;
  };

  const verifyPayment = async (payload) => {
    const { data } = await API.post("/api/verify-payment", payload);
    return data;
  };

  const handleIncreaseQty = async (productId) => {
    setLoading(true); // Set loading state to true
    await dispatch(increaseCart(productId));
    setLoading(false); // Reset loading state after update
  };

  const handleDecreaseQty = async (productId, currentQty) => {
    if (currentQty > 1) {
      setLoading(true); // Set loading state to true
      await dispatch(decreaseCart(productId));
      setLoading(false); // Reset loading state after update
    }
  };

  const handleRemoveItem = async (productId) => {
    setLoading(true); // Set loading state to true
    await dispatch(removeFromCart(productId));
    setLoading(false); // Reset loading state after update
  };

  const checkOut = () => {
    Alert({
      type: "success",
      show: true,
      title: "Checkout",
      message: "Are you sure you want to proceed with checkout?",
      icon: "question",
      showConfirmButton: true,
      showCancelButton: true,
      cancelButtonText: "Cancel",
      confirmButtonText: "Proceed",
      onConfirm: handleProceedCheckout,
    });
  };
  const handleProceedCheckout = () => {
    startPayment();
  };

  const startPayment = async () => {
    setPaymentMessage("");

    if (!user?._id) {
      setPaymentMessage("Please log in to continue to payment.");
      return;
    }

    const scriptLoaded = await loadRazorpayScript();
    if (!scriptLoaded) {
      setPaymentMessage("Unable to load Razorpay Checkout.");
      return;
    }

    const amountInPaise = Math.max(100, Math.round(finalAmount * 100));

    try {
      setPaying(true);
      const order = await createOrder(amountInPaise);
      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: order.amount,
        currency: order.currency,
        name: "Project Checkout",
        description: "Order payment",
        order_id: order.order_id,
        handler: async function (response) {
          try {
            const verifyResponse = await verifyPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });

            if (verifyResponse?.success) {
              setPaymentMessage("Payment verified successfully.");
              dispatch(getCartByUserId());
              navigate(`/receipt/${verifyResponse.orderId}`);
            }
          } catch (error) {
            setPaymentMessage(
              error.response?.data?.message || "Payment verification failed."
            );
          } finally {
            setPaying(false);
          }
        },
        modal: {
          ondismiss: () => {
            setPaying(false);
            setPaymentMessage("Payment cancelled.");
          },
        },
        theme: {
          color: "#172831",
        },
        retry: {
          enabled: true,
        },
      };

      const paymentObject = new window.Razorpay(options);
      paymentObject.on("payment.failed", (response) => {
        setPaying(false);
        setPaymentMessage(
          response?.error?.description || "Payment failed. Please try again."
        );
      });
      paymentObject.open();
    } catch (error) {
      setPaying(false);
      setPaymentMessage(
        error.response?.data?.message || "Unable to start payment."
      );
    }
  };

  return (
    <>
      <Navbar />
      <Box sx={{ p: 3, backgroundColor: "#f9f9f9", minHeight: "100vh" }}>
        <Typography variant="h4" gutterBottom>
          Your Shopping Cart
        </Typography>
        {paymentMessage ? (
          <Typography variant="body1" sx={{ mb: 2, color: "error.main" }}>
            {paymentMessage}
          </Typography>
        ) : null}
        {loading ? (
          <Typography variant="h6">Updating cart...</Typography>
        ) : Array.isArray(cart) && cart.length > 0 ? (
          <Grid container spacing={3}>
            {/* Cart Items */}
            <Grid item xs={12} md={8}>
              {cart?.map((item) => (
                <Card
                  key={item._id}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    mb: 2,
                    boxShadow: 3,
                  }}
                >
                  <Box sx={{ display: "flex", alignItems: "center", p: 2 }}>
                    <img
                      src={getImageUrl(item.product.image)}
                      alt={item.product.title}
                      style={{
                        width: 80,
                        height: 80,
                        objectFit: "cover",
                        borderRadius: 4,
                        marginRight: 16,
                      }}
                    />
                    <Box>
                      <Typography variant="h6">{item.product.title}</Typography>
                      <Typography variant="body2" color="textSecondary">
                        ₹{item.product.price} / unit
                      </Typography>
                    </Box>
                  </Box>
                  <Box sx={{ display: "flex", alignItems: "center", p: 2 }}>
                    <IconButton
                      onClick={() => handleDecreaseQty(item._id, item.quantity)}
                    >
                      <Remove />
                    </IconButton>
                    <TextField
                      value={item.quantity}
                      variant="outlined"
                      size="small"
                      sx={{ width: 50, mx: 1 }}
                      disabled
                    />
                    <IconButton onClick={() => handleIncreaseQty(item._id)}>
                      <Add />
                    </IconButton>
                  </Box>
                  <Typography variant="h6" sx={{ mr: 2 }}>
                    ₹{item.product.price * item.quantity}
                  </Typography>
                  <IconButton
                    color="error"
                    onClick={() => handleRemoveItem(item._id)}
                  >
                    <Delete />
                  </IconButton>
                </Card>
              ))}
            </Grid>

            {/* Order Summary */}
            <Grid item xs={12} md={4}>
              <Card sx={{ boxShadow: 3 }}>
                <CardContent>
                  <Typography variant="h5" gutterBottom>
                    Order Summary
                  </Typography>
                  <Divider sx={{ mb: 2 }} />
                  <Typography variant="body1">
                    Subtotal: ₹{totalAmount.toFixed(2)}
                  </Typography>
                  <Typography variant="body1">
                    GST (18%): ₹{gstAmount.toFixed(2)}
                  </Typography>
                  <Divider sx={{ my: 2 }} />
                  <Typography variant="h6">
                    Total: ₹{finalAmount.toFixed(2)}
                  </Typography>
                </CardContent>
                <CardActions>
                  <Button
                    variant="contained"
                    color="primary"
                    fullWidth
                    disabled={paying}
                    sx={{ mt: 1 }}
                    onClick={() => checkOut()}
                  >
                    {paying ? "Opening Checkout..." : "Proceed to Checkout"}
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          </Grid>
        ) : (
          <Typography variant="h6">
            Your cart is empty. Start adding items!
          </Typography>
        )}
      </Box>
    </>
  );
};

export default Cart;
