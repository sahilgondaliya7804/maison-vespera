import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { useSelector } from "react-redux";
import { EditOutlined, DeleteOutlined, LoadingOutlined } from "@ant-design/icons";
import AdminNav from "../../../components/nav/AdminNav";
import { createSubCategory, getSubCategories, removeSubCategory } from "../../../functions/subCategory";
import { getCategories } from "../../../functions/category";
import CategoryForm from "../../../components/forms/CategoryForm";
import LocalSearch from "../../../components/forms/LocalSearch";

const SubCategoryCreate = () => {
  const [values, setValues] = useState({ name: "", images: [] });
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [category, setCategory] = useState("");
  const [loading, setLoading] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const [keyword, setKeyword] = useState("");
  const { user } = useSelector((state) => ({ ...state }));

  const loadData = () => {
    getCategories().then((res) => setCategories(res.data || [])).catch(() => {});
    getSubCategories().then((res) => setSubCategories(res.data || [])).catch(() => {});
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!category) {
      toast.error("Please select a parent department.", { theme: "dark" });
      return;
    }
    setLoading(true);
    try {
      const res = await createSubCategory({ ...values, parent: category }, user.token);
      setValues({ name: "", images: [] });
      toast.success(`Capsule "${res.data.sub.name}" created.`, { theme: "dark" });
      loadData();
    } catch (err) {
      toast.error(err?.response?.data || "Creation failed.", { theme: "dark" });
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (slug) => {
    if (!window.confirm("Delete this capsule?")) return;
    try {
      const res = await removeSubCategory(slug, user.token);
      toast.info(`"${res.data.deleted?.name}" deleted.`, { theme: "dark" });
      loadData();
    } catch (_) {
      toast.error("Delete failed.", { theme: "dark" });
    }
  };

  const handleChange = (e) => {
    setValues((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  return (
    <div className="vsp-container py-4">
      <div className="vsp-section-head">
        <div>
          <span className="vsp-eyebrow">Atelier Structure</span>
          <h1 className="vsp-section-title">Specialist Capsules</h1>
        </div>
        {imageLoading && <LoadingOutlined style={{ color: "#d9bc8c" }} />}
      </div>

      <div className="row" style={{ rowGap: 24 }}>
        <div className="col-lg-3">
          <AdminNav />
        </div>
        <div className="col-lg-9">
          <div className="vsp-panel mb-4">
            <h3 style={{ fontSize: 22, marginBottom: 14 }}>Create Capsule</h3>
            <div className="form-group mb-3">
              <label style={{ fontSize: 12, color: "#d9bc8c" }}>Parent Department</label>
              <select
                className="form-control vsp-input"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="">Please select department</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
            </div>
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
            <LocalSearch keyword={keyword} setKeyword={setKeyword} placeholder="Search capsules..." />
            <div className="d-flex flex-column" style={{ gap: 10 }}>
              {subCategories
                .filter((s) => s.name.toLowerCase().includes(keyword))
                .map((sub) => (
                  <div
                    key={sub._id}
                    className="d-flex align-items-center justify-content-between p-3"
                    style={{
                      borderRadius: 10,
                      border: "1px solid rgba(217,188,140,0.16)",
                      background: "rgba(255,255,255,0.02)",
                    }}
                  >
                    <div className="d-flex align-items-center" style={{ gap: 12 }}>
                      <img
                        src={sub.images?.[0]?.url || "/images/brands/rolex-daytona.jpg"}
                        alt={sub.name}
                        className="vsp-thumb-stage"
                        style={{ width: 46, height: 46 }}
                      />
                      <span style={{ fontWeight: 600, fontSize: 15 }}>{sub.name}</span>
                    </div>
                    <div className="d-flex" style={{ gap: 10 }}>
                      <Link to={`/admin/sub/${sub.slug}`} className="vsp-btn-outline" style={{ padding: "6px 12px", fontSize: 11 }}>
                        <EditOutlined /> Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleRemove(sub.slug)}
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

export default SubCategoryCreate;
