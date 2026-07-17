import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams } from "react-router-dom";
import {
  Box,
  Typography,
  Grid,
  Button,
  Rating,
  Card,
  CardContent,
  Divider,
  TextField,
  Stack,
} from "@mui/material";
import { useTheme } from "@mui/system";
import { ArrowForward, ShoppingCart } from "@mui/icons-material";
import { getProductById } from "../../redux/slice/product/ProductApi";
import { addToCart } from "../../redux/slice/cart/cartApi";
import { getImageUrl } from "../../utils/imageUrl";
import API from "../../config/Api";

const ProductDetailPage = () => {
  const { id } = useParams();
  const dispatch = useDispatch();
  const { product } = useSelector((state) => state.productReducer);
  const role = useSelector((state) => state.userReducer.user?.role);
  const theme = useTheme();

  const isUser = role === "USER";

  const [commentText, setCommentText] = useState("");

  useEffect(() => {
    dispatch(getProductById(id));
  }, [dispatch, id]);

  // Safely calculate the average rating
  const averageRating =
    product?.ratings && product.ratings.length > 0
      ? product.ratings.reduce((acc, rating) => acc + rating.rating, 0) /
        product.ratings.length
      : 0;

  const handleAddToCart = () => {
    if (product?._id) {
      dispatch(addToCart(product._id));
    }
  };

  const handleSubmitComment = async () => {
    const text = commentText.trim();
    if (!product?._id || !text) return;

    await API.post("/comment", { product: product._id, text });
    setCommentText("");
    dispatch(getProductById(id));
  };

  return (
    <Box sx={{ padding: 4, backgroundColor: theme.palette.background.default }}>
      {/* Product Detail Section */}
      <Grid container spacing={4} justifyContent="center">
        {/* Left Side: Product Images */}
        <Grid item xs={12} md={6}>
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            <Box
              component="img"
              src={getImageUrl(product?.image)}
              alt={product?.title}
              sx={{
                width: "100%",
                maxHeight: 500,
                objectFit: "contain",
                borderRadius: 2,
                border: `1px solid ${theme.palette.divider}`,
              }}
            />
            {/* Thumbnail Gallery (Optional) */}
            <Grid container spacing={1} justifyContent="center" sx={{ mt: 2 }}>
              {product?.thumbnailImages?.map((thumbnail, index) => (
                <Grid item key={index}>
                  <Box
                    component="img"
                    src={thumbnail}
                    alt={`thumbnail-${index}`}
                    sx={{
                      width: 50,
                      height: 50,
                      objectFit: "cover",
                      borderRadius: 1,
                      border: `1px solid ${theme.palette.divider}`,
                      cursor: "pointer",
                    }}
                  />
                </Grid>
              ))}
            </Grid>
          </Box>
        </Grid>

        {/* Right Side: Product Information */}
        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: 3, boxShadow: 6, p: 3 }}>
            <CardContent>
              <Typography
                variant="h4"
                sx={{ fontWeight: "bold", color: "#172831" }}
              >
                {product?.title}
              </Typography>

              <Typography
                variant="h5"
                sx={{ color: theme.palette.primary.main, mt: 2 }}
              >
                ${product?.price}
              </Typography>

              {/* Average Rating Display */}
              <Stack direction="row" alignItems="center" sx={{ my: 2 }}>
                <Rating value={averageRating} readOnly precision={0.5} />
                <Typography variant="body2" sx={{ ml: 1 }}>
                  {product?.ratings?.length || 0}{" "}
                  {product?.ratings?.length === 1 ? "Review" : "Reviews"}
                </Typography>
              </Stack>

              <Typography variant="body2" sx={{ color: "#7f8c8d", mb: 2 }}>
                In Stock: <b>{product?.InStockQty}</b>
              </Typography>

              {/* Total Purchases (visible for admin & superadmin) */}
              {!isUser && (
                <Typography variant="body2" sx={{ color: "#7f8c8d", mb: 2 }}>
                  Total Purchases: <b>{product?.purchases || 0}</b>
                </Typography>
              )}

              <Typography variant="body1" sx={{ color: "#7f8c8d", mb: 3 }}>
                <b>Description:</b> {product?.description}
              </Typography>

              {/* Action Buttons */}
              {isUser && (
                <Grid container spacing={2}>
                  <Grid item xs={6}>
                    <Button
                      variant="contained"
                      color="primary"
                      fullWidth
                      startIcon={<ShoppingCart />}
                      onClick={handleAddToCart}
                      sx={{ textTransform: "capitalize" }}
                    >
                      Add to Cart
                    </Button>
                  </Grid>
                  <Grid item xs={6}>
                    <Button
                      variant="contained"
                      color="secondary"
                      fullWidth
                      endIcon={<ArrowForward />}
                      sx={{ textTransform: "capitalize" }}
                    >
                      Buy Now
                    </Button>
                  </Grid>
                </Grid>
              )}

            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* For Users: Interactive Rating & Comment Form */}
      {isUser && (
        <Box>
          <Box sx={{ mt: 4 }}>
            <Box sx={{ mt: 3 }}>
              <Typography variant="h6" sx={{ mb: 1 }}>
                Add a Comment
              </Typography>
              <TextField
                label="Your Review"
                fullWidth
                multiline
                rows={4}
                variant="outlined"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                sx={{ mb: 2 }}
              />
              <Button
                variant="contained"
                color="primary"
                disabled={!commentText.trim()}
                onClick={handleSubmitComment}
              >
                Submit Review
              </Button>
            </Box>
          </Box>
          <Box sx={{ mt: 6 }}>
            <Typography variant="h5" sx={{ fontWeight: "bold", mb: 2 }}>
              Customer Reviews
            </Typography>
            {product?.comments?.map((comment) => (
              <Box key={comment._id} sx={{ mb: 3 }}>
                <Card sx={{ p: 3, borderRadius: 3, boxShadow: 3 }}>
                  <Typography
                    variant="body2"
                    sx={{ fontWeight: "bold", color: "#172831" }}
                  >
                    {comment.user?.username}
                  </Typography>
                  <Typography variant="body1">{comment.text}</Typography>
                  <Divider sx={{ my: 1 }} />
                  <Typography variant="caption" sx={{ color: "#7f8c8d" }}>
                    {new Date(comment.createdAt).toLocaleDateString()}
                  </Typography>
                </Card>
              </Box>
            ))}
          </Box>
        </Box>
      )}

    </Box>
  );
};

export default ProductDetailPage;
