import React, { useEffect } from "react";
import { Routes, Route, Link, useLocation } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { useDispatch } from "react-redux";
import { auth } from "./firebase";
import { currentUser } from "./functions/auth";
import { getWishlist } from "./functions/user";

import Header from "./components/nav/Header";
import SideDrawer from "./components/drawer/SideDrawer";
import Footer from "./components/footer/Footer";
import VesperaConcierge from "./components/concierge/VesperaConcierge";
import UserRoute from "./components/routes/UserRoute";
import AdminRoute from "./components/routes/AdminRoute";

import Home from "./pages/Home";
import Shop from "./pages/Shop";
import Product from "./pages/Product";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Payment from "./pages/Payment";
import Settings from "./pages/Settings";
import DepartmentHub from "./pages/DepartmentHub";
import CategoryHome from "./pages/category/CategoryHome";
import SubHome from "./pages/sub/SubHome";

import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import RegisterComplete from "./pages/auth/RegisterComplete";
import ForgotPassword from "./pages/auth/ForgotPassword";

import History from "./pages/user/History";
import Password from "./pages/user/Password";
import Wishlist from "./pages/user/Wishlist";

import AdminDashboard from "./pages/admin/AdminDashboard";
import CategoryCreate from "./pages/admin/category/CategoryCreate";
import CategoryUpdate from "./pages/admin/category/CategoryUpdate";
import SubCategoryCreate from "./pages/admin/subCategory/SubCategoryCreate";
import SubCategoryUpdate from "./pages/admin/subCategory/SubCategoryUpdate";
import ProductCreate from "./pages/admin/product/ProductCreate";
import AllProducts from "./pages/admin/product/AllProducts";
import ProductUpdate from "./pages/admin/product/ProductUpdate";
import CreateCouponPage from "./pages/admin/coupon/CreateCouponPage";

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [pathname]);
  return null;
};

const App = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    // 1. Hydrate local Vespera JWT session if present
    const hydrateSession = async () => {
      try {
        const stored = localStorage.getItem("vespera_auth");
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed && parsed.token) {
            const res = await currentUser(parsed.token);
            const userPayload = { ...res.data, token: parsed.token };
            dispatch({ type: "LOGGED_IN_USER", payload: userPayload });
            getWishlist(parsed.token)
              .then((w) => {
                if (w.data?.wishlist) {
                  dispatch({ type: "SET_WISHLIST", payload: w.data.wishlist });
                }
              })
              .catch(() => {});
            return;
          }
        }
      } catch (_) {
        localStorage.removeItem("vespera_auth");
      }
    };
    hydrateSession();

    // 2. Also listen for Firebase Auth sessions when no Vespera JWT is active
    const unsubscribe = auth.onAuthStateChanged(async (fbUser) => {
      if (fbUser && !localStorage.getItem("vespera_auth")) {
        try {
          const idTokenResult = await fbUser.getIdTokenResult();
          const res = await currentUser(idTokenResult.token);
          const { name, email, role, _id, tier, address } = res.data;
          dispatch({
            type: "LOGGED_IN_USER",
            payload: { name, email, role, _id, tier, address, token: idTokenResult.token },
          });
        } catch (err) {
          console.log("Firebase sync skipped:", err.message);
        }
      }
    });
    return () => unsubscribe();
  }, [dispatch]);

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <ScrollToTop />
      <Header />
      <SideDrawer />
      <ToastContainer position="bottom-right" autoClose={2800} theme="dark" />
      <main style={{ flex: 1 }}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/register/complete" element={<RegisterComplete />} />
          <Route path="/forgot/password" element={<ForgotPassword />} />

          <Route path="/product/:slug" element={<Product />} />
          <Route path="/category/:slug" element={<CategoryHome />} />
          <Route path="/subs/:slug" element={<SubHome />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/men" element={<DepartmentHub gender="Men" />} />
          <Route path="/women" element={<DepartmentHub gender="Women" />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/settings" element={<Settings />} />

          <Route path="/checkout" element={<UserRoute><Checkout /></UserRoute>} />
          <Route path="/payment" element={<UserRoute><Payment /></UserRoute>} />
          <Route path="/user/history" element={<UserRoute><History /></UserRoute>} />
          <Route path="/user/password" element={<UserRoute><Password /></UserRoute>} />
          <Route path="/user/wishlist" element={<UserRoute><Wishlist /></UserRoute>} />

          <Route path="/admin/dashboard" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
          <Route path="/admin/category" element={<AdminRoute><CategoryCreate /></AdminRoute>} />
          <Route path="/admin/category/:slug" element={<AdminRoute><CategoryUpdate /></AdminRoute>} />
          <Route path="/admin/subcategory" element={<AdminRoute><SubCategoryCreate /></AdminRoute>} />
          <Route path="/admin/sub/:slug" element={<AdminRoute><SubCategoryUpdate /></AdminRoute>} />
          <Route path="/admin/product" element={<AdminRoute><ProductCreate /></AdminRoute>} />
          <Route path="/admin/products" element={<AdminRoute><AllProducts /></AdminRoute>} />
          <Route path="/admin/product/:slug" element={<AdminRoute><ProductUpdate /></AdminRoute>} />
          <Route path="/admin/coupon" element={<AdminRoute><CreateCouponPage /></AdminRoute>} />

          <Route
            path="*"
            element={
              <div className="vsp-container text-center py-5">
                <div className="vsp-panel mx-auto" style={{ maxWidth: 520, padding: 48 }}>
                  <span className="vsp-eyebrow">404 · Private Archive</span>
                  <h2 style={{ fontSize: 38, margin: "14px 0" }}>This Salon Does Not Exist</h2>
                  <p style={{ color: "#a79ab7", marginBottom: 24 }}>
                    The edition or route you requested could not be found in our archive.
                  </p>
                  <Link to="/" className="vsp-btn-gold">Return to Maison</Link>
                </div>
              </div>
            }
          />
        </Routes>
      </main>
      <Footer />
      <VesperaConcierge />
    </div>
  );
};

export default App;
