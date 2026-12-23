import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { useSelector } from "react-redux";
import { EditOutlined, DeleteOutlined, LoadingOutlined } from "@ant-design/icons";
import AdminNav from "../../../components/nav/AdminNav";
import { createCategory, getCategories, removeCategory } from "../../../functions/category";
import CategoryForm from "../../../components/forms/CategoryForm";
import LocalSearch from "../../../components/forms/LocalSearch";

const CategoryCreate = () => {
  const [values, setValues] = useState({ name: "", images: [] });
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const [keyword, setKeyword] = useState("");
  const { user } = useSelector((state) => ({ ...state }));

  const loadCategories = () => {
    getCategories().then((res) => setCategories(res.data || [])).catch(() => {});
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const handleChange = (e) => {
    setValues((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await createCategory(values, user.token);
      setValues({ name: "", images: [] });
      toast.success(`Department "${res.data.category.name}" created.`, { theme: "dark" });
      loadCategories();
    } catch (err) {
      toast.error(err?.response?.data || "Creation failed.", { theme: "dark" });
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (slug) => {
    if (!window.confirm("Delete this department?")) return;
    try {
      const res = await removeCategory(slug, user.token);
      toast.info(`"${res.data.deleted?.name}" deleted.`, { theme: "dark" });
      loadCategories();
    } catch (err) {
      toast.error("Delete failed.", { theme: "dark" });
    }
  };

  return (
    <div className="vsp-container py-4">
      <div className="vsp-section-head">
        <div>
          <span className="vsp-eyebrow">Atelier Structure</span>
          <h1 className="vsp-section-title">Maison Departments</h1>
        </div>
        {imageLoading && <LoadingOutlined style={{ color: "#d9bc8c" }} />}
      </div>

      <div className="row" style={{ rowGap: 24 }}>
        <div className="col-lg-3">
          <AdminNav />
        </div>
        <div className="col-lg-9">
          <div className="vsp-panel mb-4">
            <h3 style={{ fontSize: 22, marginBottom: 14 }}>Create Department</h3>
            <CategoryForm
              values={values}
              setValues={setValues}
              handleChange={handleChange}
              handleSubmit={handleSubmit}
              loading={loading}
              setImageLoading={setImageLoading}
            />
          </div>

          <div className="vsp-panel">
            <LocalSearch keyword={keyword} setKeyword={setKeyword} placeholder="Search departments..." />
            <div className="d-flex flex-column" style={{ gap: 10 }}>
              {categories
                .filter((c) => c.name.toLowerCase().includes(keyword))
                .map((category) => (
                  <div
                    key={category._id}
                    className="d-flex align-items-center justify-content-between p-3"
                    style={{
                      borderRadius: 10,
                      border: "1px solid rgba(217,188,140,0.16)",
                      background: "rgba(255,255,255,0.02)",
                    }}
                  >
                    <div className="d-flex align-items-center" style={{ gap: 12 }}>
                      <img
                        src={category.images?.[0]?.url || "/images/brands/rolex-daytona.jpg"}
                        alt={category.name}
                        className="vsp-thumb-stage"
                        style={{ width: 46, height: 46 }}
                      />
                      <span style={{ fontWeight: 600, fontSize: 15 }}>{category.name}</span>
                    </div>
                    <div className="d-flex" style={{ gap: 10 }}>
                      <Link to={`/admin/category/${category.slug}`} className="vsp-btn-outline" style={{ padding: "6px 12px", fontSize: 11 }}>
                        <EditOutlined /> Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleRemove(category.slug)}
                        className="vsp-btn-outline"
                        style={{ padding: "6px 12px", fontSize: 11, borderColor: "#e36576", color: "#e36576" }}
                      >
                        <DeleteOutlined />
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CategoryCreate;
