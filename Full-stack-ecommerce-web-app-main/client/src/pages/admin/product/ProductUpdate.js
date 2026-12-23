import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { useSelector } from "react-redux";
import { LoadingOutlined } from "@ant-design/icons";
import AdminNav from "../../../components/nav/AdminNav";
import { getProduct, updateProduct } from "../../../functions/product";
import { getCategories, getCategorySubs } from "../../../functions/category";
import FileUpload from "../../../components/forms/FileUpload";
import ProductUpdateForm from "../../../components/forms/ProductUpdateForm";

const initialState = {
  title: "",
  subtitle: "",
  badge: "",
  description: "",
  price: "",
  originalPrice: "",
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
  color: "",
  brand: "",
};

const ProductUpdate = () => {
  const { user } = useSelector((state) => ({ ...state }));
  const [values, setValues] = useState(initialState);
  const [imageLoading, setImageLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [subOptions, setSubOptions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [arrayOfSubs, setArrayOfSubs] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const navigate = useNavigate();
  const { slug } = useParams();

  useEffect(() => {
    getProduct(slug)
      .then((p) => {
        if (!p.data) return;
        setValues((prev) => ({ ...prev, ...p.data }));
        if (p.data.category?._id) {
          getCategorySubs(p.data.category._id).then((res) => setSubOptions(res.data || []));
        }
        const arr = (p.data.subs || []).map((s) => (typeof s === "object" ? s._id : s));
        setArrayOfSubs(arr);
      })
      .catch(() => {});

    getCategories()
      .then((c) => setCategories(c.data || []))
      .catch(() => {});
  }, [slug]);

  const handleCategoryChange = (e) => {
    const catId = e.target.value;
    setSelectedCategory(catId);
    getCategorySubs(catId)
      .then((res) => setSubOptions(res.data || []))
      .catch(() => {});
    setArrayOfSubs([]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const payload = {
      ...values,
      subs: arrayOfSubs,
      category: selectedCategory || values.category?._id || values.category,
    };
    try {
      const res = await updateProduct(slug, payload, user.token);
      toast.success(`"${res.data.title}" updated.`, { theme: "dark" });
      navigate("/admin/products");
    } catch (error) {
      toast.error(error?.response?.data?.err || "Update failed.", { theme: "dark" });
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
          <span className="vsp-eyebrow">Atelier Studio</span>
          <h1 className="vsp-section-title">Update Edition</h1>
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
            <ProductUpdateForm
              handleSubmit={handleSubmit}
              handleChange={handleChange}
              values={values}
              handleCategoryChange={handleCategoryChange}
              categories={categories}
              subOptions={subOptions}
              arrayOfSubs={arrayOfSubs}
              setArrayOfSubs={setArrayOfSubs}
              selectedCategory={selectedCategory}
              loading={loading}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductUpdate;
