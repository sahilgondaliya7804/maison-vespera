import React, { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { Link } from "react-router-dom";
import { DeleteOutlined, ShoppingOutlined } from "@ant-design/icons";
import UserNav from "../../components/nav/UserNav";
import { getWishlist, removeWishlist } from "../../functions/user";
import { addItemToCart } from "../../functions/cartUtils";
import { formatPrice } from "../../functions/apiConfig";

const Wishlist = () => {
  const [items, setItems] = useState([]);
  const { user, wishlist, currency } = useSelector((state) => ({ ...state }));
  const dispatch = useDispatch();

  useEffect(() => {
    if (user && user.token) {
      getWishlist(user.token)
        .then((res) => {
          const list = res.data?.wishlist || [];
          setItems(list);
          dispatch({ type: "SET_WISHLIST", payload: list });
        })
        .catch(() => setItems(wishlist || []));
    } else {
      setItems(wishlist || []);
    }
  }, [user]);

  const handleRemove = async (productId) => {
    const next = items.filter((p) => p._id !== productId);
    setItems(next);
    dispatch({ type: "SET_WISHLIST", payload: next });
    if (user && user.token) {
      try {
        await removeWishlist(productId, user.token);
      } catch (_) {}
    }
  };

  return (
    <div className="vsp-container py-4">
      <div className="vsp-section-head">
        <div>
          <span className="vsp-eyebrow">Curated Selections</span>
          <h1 className="vsp-section-title">Private Wishlist ({items.length})</h1>
        </div>
      </div>

      <div className="row" style={{ rowGap: 24 }}>
        <div className="col-lg-3">
          <UserNav />
        </div>
        <div className="col-lg-9">
          {items.length === 0 ? (
            <div className="vsp-panel text-center py-5">
              <h3 style={{ fontSize: 26 }}>Your Wishlist Is Empty</h3>
              <p style={{ color: "#a79ab7", marginBottom: 20 }}>Save your favorite pieces to revisit or acquire anytime.</p>
              <Link to="/shop" className="vsp-btn-gold">Explore Collection</Link>
            </div>
          ) : (
            <div className="row" style={{ rowGap: 20 }}>
              {items.map((product) => (
                <div className="col-md-6 col-xl-4" key={product._id}>
                  <div className="vsp-product-card">
                    <div className="vsp-product-media">
                      <Link to={`/product/${product.slug}`} style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "100%", height: "100%" }}>
                        <img
                          src={product.images?.[0]?.url || "/images/brands/rolex-daytona.jpg"}
                          alt={product.title}
                        />
                      </Link>
                    </div>
                    <div className="vsp-product-body">
                      <div className="vsp-product-meta">
                        <span>{product.brand || "Maison Vespera"}</span>
                        <span className="tabular-nums">{formatPrice(product.price, currency)}</span>
                      </div>
                      <Link to={`/product/${product.slug}`} className="vsp-product-title">
                        {product.title}
                      </Link>
                      <div className="d-flex mt-auto pt-3" style={{ gap: 8 }}>
                        <button
                          type="button"
                          onClick={() => addItemToCart(product, { count: 1 }, dispatch)}
                          className="vsp-btn-gold flex-grow-1"
                          style={{ padding: "8px 10px", fontSize: 11 }}
                        >
                          <ShoppingOutlined /> Move to Bag
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemove(product._id)}
                          className="vsp-btn-outline"
                          style={{ padding: "8px 12px", borderColor: "#e36576", color: "#e36576" }}
                          aria-label="Remove from wishlist"
                        >
                          <DeleteOutlined />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Wishlist;
