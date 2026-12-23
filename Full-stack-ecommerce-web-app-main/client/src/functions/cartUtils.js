import { toast } from "react-toastify";
import { addToWishlist, removeWishlist } from "./user";

export const addItemToCart = (product, { count = 1, color, size } = {}, dispatch, openDrawer = true) => {
  if (!product || !product._id) return;
  const chosenColor = color || product.color || (product.colors && product.colors[0]) || "Black";
  const chosenSize = size || (product.sizes && product.sizes[0]) || "Standard";

  let cart = [];
  if (typeof window !== "undefined" && localStorage.getItem("cart")) {
    try {
      cart = JSON.parse(localStorage.getItem("cart")) || [];
    } catch {
      cart = [];
    }
  }

  const existingIdx = cart.findIndex(
    (item) =>
      item._id === product._id &&
      (item.color || "Black") === chosenColor &&
      (item.size || "Standard") === chosenSize
  );

  const maxStock = Number(product.quantity || 99);
  if (existingIdx !== -1) {
    const nextCount = Number(cart[existingIdx].count || 1) + Number(count);
    if (nextCount > maxStock) {
      toast.warning(`Only ${maxStock} pieces available in the atelier.`);
      cart[existingIdx].count = maxStock;
    } else {
      cart[existingIdx].count = nextCount;
    }
  } else {
    cart.push({
      ...product,
      count: Math.min(Number(count), maxStock),
      color: chosenColor,
      size: chosenSize,
    });
  }

  localStorage.setItem("cart", JSON.stringify(cart));
  dispatch({ type: "ADD_TO_CART", payload: cart });
  if (openDrawer) {
    dispatch({ type: "SET_VISIBLE", payload: true });
  }
  toast.success(`${product.title} added to your bag`, { theme: "dark" });
};

export const toggleWishlistItem = async (product, wishlist, user, dispatch) => {
  if (!product || !product._id) return;
  const exists = (wishlist || []).some((item) => (item._id || item) === product._id);

  let nextList;
  if (exists) {
    nextList = (wishlist || []).filter((item) => (item._id || item) !== product._id);
    if (user && user.token) {
      try {
        await removeWishlist(product._id, user.token);
      } catch (_) {}
    }
    toast.info(`Removed from Wishlist`, { theme: "dark" });
  } else {
    nextList = [product, ...(wishlist || [])];
    if (user && user.token) {
      try {
        await addToWishlist(product._id, user.token);
      } catch (_) {}
    }
    toast.success(`Saved to your Private Wishlist`, { theme: "dark" });
  }

  dispatch({ type: "SET_WISHLIST", payload: nextList });
};
