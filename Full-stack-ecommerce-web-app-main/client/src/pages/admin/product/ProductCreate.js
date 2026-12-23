import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { useSelector } from "react-redux";
import { LoadingOutlined } from "@ant-design/icons";
import AdminNav from "../../../components/nav/AdminNav";
import { createProduct } from "../../../functions/product";
import ProductCreateForm from "../../../components/forms/ProductCreateForm";
import { getCategories, getCategorySubs } from "../../../functions/category";
import FileUpload from "../../../components/forms/FileUpload";

const initialState = {
  title: "",
  subtitle: "",
  sku: "",
  badge: "New Arrival",
  description: "",
  craftsmanship: "",
  price: "",
  originalPrice: "",
  categories: [],
  category: "",
  subs: [],
  shipping: "Yes",
  quantity: "",
  images: [],
  colors: ["Black", "White", "Gray", "Blue", "Red", "Green", "Yellow", "Pink", "Purple", "Orange", "Brown"],
  brands: [
    "Rolex",
    "Patek Philippe",
    "Omega",
    "Cartier",
    "Tom Ford",
    "Dior",
    "Chanel",
    "Valentino",
    "Gucci",
    "Prada",
    "Hermès",
    "Louis Vuitton",
    "Christian Louboutin",
    "Jimmy Choo",
    "Berluti",
    "Burberry",
    "Ralph Lauren",
    "Zegna",
    "Saint Laurent",
    "Bottega Veneta",
    "Maison Vespera",
  ],
  color: "Black",
  brand: "Rolex",
  gender: "Men",
  section: "Watches",
};

const ProductCreate = () => {
  const { user } = useSelector((state) => ({ ...state }));
  const [loading, setLoading] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const [values, setValues] = useState(initialState);
  const [subOptions, setSubOptions] = useState([]);
  const [showSub, setShowSub] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    getCategories()
      .then((c) => setValues((prev) => ({ ...prev, categories: c.data || [] })))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await createProduct(values, user.token);
      toast.success(`"${values.title}" published to Maison Vespera.`, { theme: "dark" });
      navigate("/admin/products");
    } catch (error) {
      toast.error(error?.response?.data?.error || "Create product failed.", { theme: "dark" });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setValues((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleCategoryChange = (e) => {
    const catId = e.target.value;
    setValues((prev) => ({ ...prev, subs: [], category: catId }));
    if (catId) {
      getCategorySubs(catId)
        .then((res) => setSubOptions(res.data || []))
        .catch(() => {});
      setShowSub(true);
    } else {
      setShowSub(false);
    }
  };

  return (
    <div className="vsp-container py-4">
      <div className="vsp-section-head">
        <div>
          <span className="vsp-eyebrow">Atelier Studio</span>
          <h1 className="vsp-section-title">Publish New Edition</h1>
        </div>
        {imageLoading && <LoadingOutlined style={{ fontSize: 22, color: "#d9bc8c" }} />}
      </div>

      <div className="row" style={{ rowGap: 24 }}>
        <div className="col-lg-3">
          <AdminNav />
        </div>
        <div className="col-lg-9">
          <div className="vsp-panel">
            <FileUpload values={values} setValues={setValues} setImageLoading={setImageLoading} />
            <ProductCreateForm
              handleSubmit={handleSubmit}
              handleChange={handleChange}
              values={values}
              loading={loading}
              handleCategoryChange={handleCategoryChange}
              subOptions={subOptions}
              showSub={showSub}
              setValues={setValues}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductCreate;
