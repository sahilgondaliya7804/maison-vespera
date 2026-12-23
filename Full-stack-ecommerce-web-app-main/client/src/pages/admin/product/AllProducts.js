import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import AdminProductCard from "../../../components/cards/AdminProductCard";
import AdminNav from "../../../components/nav/AdminNav";
import LocalSearch from "../../../components/forms/LocalSearch";
import { getProductsByCount, removeProduct } from "../../../functions/product";

const AllProducts = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState("");
  const { user } = useSelector((state) => ({ ...state }));

  const loadAllProducts = () => {
    setLoading(true);
    getProductsByCount(100)
      .then((res) => {
        setProducts(res.data || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    loadAllProducts();
  }, []);

  const handleRemove = async (slug) => {
    if (!window.confirm("Remove this edition from the archive?")) return;
    try {
      const res = await removeProduct(slug, user.token);
      loadAllProducts();
      toast.info(`${res.data?.title || "Edition"} deleted.`, { theme: "dark" });
    } catch (err) {
      toast.error("Delete failed.", { theme: "dark" });
    }
  };

  const filtered = products.filter(
    (p) =>
      p.title.toLowerCase().includes(keyword) ||
      (p.brand || "").toLowerCase().includes(keyword) ||
      (p.sku || "").toLowerCase().includes(keyword)
  );

  return (
    <div className="vsp-container py-4">
      <div className="vsp-section-head">
        <div>
          <span className="vsp-eyebrow">Atelier Studio</span>
          <h1 className="vsp-section-title">Inventory Archive ({filtered.length})</h1>
        </div>
        <Link to="/admin/product" className="vsp-btn-gold">+ New Edition</Link>
      </div>

      <div className="row" style={{ rowGap: 24 }}>
        <div className="col-lg-3">
          <AdminNav />
        </div>
        <div className="col-lg-9">
          <LocalSearch keyword={keyword} setKeyword={setKeyword} placeholder="Search inventory by title, brand, or SKU..." />
          {loading ? (
            <div style={{ color: "#d9bc8c" }}>Loading inventory...</div>
          ) : (
            <div className="row" style={{ rowGap: 20 }}>
              {filtered.map((product) => (
                <div className="col-md-6 col-xl-4" key={product._id}>
                  <AdminProductCard product={product} handleRemove={handleRemove} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AllProducts;
