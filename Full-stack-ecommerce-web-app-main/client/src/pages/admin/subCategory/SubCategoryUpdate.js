import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { useSelector } from "react-redux";
import { LoadingOutlined } from "@ant-design/icons";
import AdminNav from "../../../components/nav/AdminNav";
import { updateSubCategory, getSubCategory } from "../../../functions/subCategory";
import { getCategories } from "../../../functions/category";
import CategoryForm from "../../../components/forms/CategoryForm";

const SubCategoryUpdate = () => {
  const [values, setValues] = useState({ name: "", images: [] });
  const [categories, setCategories] = useState([]);
  const [parent, setParent] = useState("");
  const [loading, setLoading] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const { user } = useSelector((state) => ({ ...state }));
  const { slug } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    getCategories().then((res) => setCategories(res.data || [])).catch(() => {});
    getSubCategory(slug)
      .then((s) => {
        if (s.data?.sub) {
          setValues(s.data.sub);
          setParent(s.data.sub.parent || "");
        }
      })
      .catch(() => {});
  }, [slug]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await updateSubCategory(slug, { ...values, parent }, user.token);
      toast.success(`"${res.data.name}" updated.`, { theme: "dark" });
      navigate("/admin/subcategory");
    } catch (err) {
      toast.error(err?.response?.data || "Update failed.", { theme: "dark" });
    } finally {
      setLoading(false);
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
          <h1 className="vsp-section-title">Update Capsule</h1>
        </div>
        {imageLoading && <LoadingOutlined style={{ color: "#d9bc8c" }} />}
      </div>

      <div className="row" style={{ rowGap: 24 }}>
        <div className="col-lg-3">
          <AdminNav />
        </div>
        <div className="col-lg-9">
          <div className="vsp-panel">
            <div className="form-group mb-3">
              <label style={{ fontSize: 12, color: "#d9bc8c" }}>Parent Department</label>
              <select
                className="form-control vsp-input"
                value={parent}
                onChange={(e) => setParent(e.target.value)}
              >
                <option value="">Please select</option>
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
        </div>
      </div>
    </div>
  );
};

export default SubCategoryUpdate;
