let initialWishlist = [];
if (typeof window !== "undefined") {
  try {
    initialWishlist = JSON.parse(localStorage.getItem("vespera_wishlist")) || [];
  } catch {
    initialWishlist = [];
  }
}

export const wishlistReducer = (state = initialWishlist, action) => {
  switch (action.type) {
    case "SET_WISHLIST":
      if (typeof window !== "undefined") {
        localStorage.setItem("vespera_wishlist", JSON.stringify(action.payload));
      }
      return action.payload;
    default:
      return state;
  }
};
