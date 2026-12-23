import { combineReducers } from "redux";
import { userReducer } from "./userReducer";
import { searchReducer } from "./searchReducer";
import { cartReducer } from "./cartReducer";
import { drawerReducer } from "./drawerReducer";
import { couponReducer } from "./couponReducer";
import { CODReducer } from "./CODReducer";
import { currencyReducer } from "./currencyReducer";
import { wishlistReducer } from "./wishlistReducer";
import { themeReducer } from "./themeReducer";

const rootReducer = combineReducers({
  user: userReducer,
  search: searchReducer,
  cart: cartReducer,
  drawer: drawerReducer,
  coupon: couponReducer,
  COD: CODReducer,
  currency: currencyReducer,
  wishlist: wishlistReducer,
  prefs: themeReducer,
});

export default rootReducer;
