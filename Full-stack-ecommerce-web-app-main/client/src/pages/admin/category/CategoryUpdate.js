import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { useSelector } from "react-redux";
import { LoadingOutlined } from "@ant-design/icons";
import AdminNav from "../../../components/nav/AdminNav";
import { getCategory, updateCategory } from "../../../functions/category";
import CategoryForm from "../../../components/forms/CategoryForm";

const CategoryUpdate = () => {
  const [values, setValues] = useState({ name: "", images: [] });
  const [loading, setLoading] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector((state) => ({ ...state }));

  useEffect(() => {
    getCategory(slug)
      .then((res) => {
        if (res.data?.category) setValues(res.data.category);
      })
      .catch(() => {});
  }, [slug]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await updateCategory(slug, values, user.token);
      toast.success(`"${res.data.name}" updated.`, { theme: "dark" });
      navigate("/admin/category");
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
          <h1 className="vsp-section-title">Update Department</h1>
        </div>
        {imageLoading && <LoadingOutlined style={{ color: "#d9bc8c" }} />}
      </div>

      <div className="row" style={{ rowGap: 24 }}>
        <div className="col-lg-3">
          <AdminNav />
        </div>
        <div className="col-lg-9">
          <div className="vsp-panel">
            <CategoryForm
              values={values}
              setValues={setValues}
              setImageLoading={setImageLoading}
              handleSubmit={handleSubmit}
              loading={loading}
              handleChange={handleChange}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default CategoryUpdate;
