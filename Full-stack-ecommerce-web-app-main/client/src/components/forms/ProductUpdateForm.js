import React from "react";
import { Select } from "antd";
const { Option } = Select;

const ProductUpdateForm = ({
  handleChange,
  handleSubmit,
  values,
  handleCategoryChange,
  categories,
  subOptions,
  arrayOfSubs,
  setArrayOfSubs,
  selectedCategory,
  loading,
}) => {
  const {
    title,
    subtitle,
    badge,
    description,
    price,
    originalPrice,
    category,
    shipping,
    quantity,
    colors,
    brands,
    color,
    brand,
  } = values;

  return (
    <form onSubmit={handleSubmit}>
      <div className="row">
        <div className="col-md-8 form-group mb-3">
          <label style={{ fontSize: 12, color: "#d9bc8c" }}>Edition Title</label>
          <input
            type="text"
            name="title"
            className="form-control vsp-input"
            value={title || ""}
            onChange={handleChange}
            required
          />
        </div>
        <div className="col-md-4 form-group mb-3">
          <label style={{ fontSize: 12, color: "#d9bc8c" }}>Badge</label>
          <input
            type="text"
            name="badge"
            className="form-control vsp-input"
            value={badge || ""}
            onChange={handleChange}
          />
        </div>
      </div>

      <div className="form-group mb-3">
        <label style={{ fontSize: 12, color: "#d9bc8c" }}>Subtitle</label>
        <input
          type="text"
          name="subtitle"
          className="form-control vsp-input"
          value={subtitle || ""}
          onChange={handleChange}
        />
      </div>

      <div className="form-group mb-3">
        <label style={{ fontSize: 12, color: "#d9bc8c" }}>Description</label>
        <textarea
          rows={3}
          name="description"
          className="form-control vsp-input"
          value={description || ""}
          onChange={handleChange}
          required
        />
      </div>

      <div className="row">
        <div className="col-md-3 form-group mb-3">
          <label style={{ fontSize: 12, color: "#d9bc8c" }}>Price (USD)</label>
          <input
            type="number"
            name="price"
            className="form-control vsp-input"
            value={price || ""}
            onChange={handleChange}
            required
          />
        </div>
        <div className="col-md-3 form-group mb-3">
          <label style={{ fontSize: 12, color: "#d9bc8c" }}>Compare-At Price</label>
          <input
            type="number"
            name="originalPrice"
            className="form-control vsp-input"
            value={originalPrice || ""}
            onChange={handleChange}
          />
        </div>
        <div className="col-md-3 form-group mb-3">
          <label style={{ fontSize: 12, color: "#d9bc8c" }}>Inventory Qty</label>
          <input
            type="number"
            name="quantity"
            className="form-control vsp-input"
            value={quantity ?? 0}
            onChange={handleChange}
            required
          />
        </div>
        <div className="col-md-3 form-group mb-3">
          <label style={{ fontSize: 12, color: "#d9bc8c" }}>Express Courier</label>
          <select name="shipping" className="form-control vsp-input" value={shipping || "Yes"} onChange={handleChange}>
            <option value="Yes">Yes</option>
            <option value="No">No</option>
          </select>
        </div>
      </div>

      <div className="row">
        <div className="col-md-6 form-group mb-3">
          <label style={{ fontSize: 12, color: "var(--vsp-gold)" }}>Collection (Men / Women)</label>
          <select name="gender" className="form-control vsp-input" value={values.gender || "Men"} onChange={handleChange}>
            <option value="Men">Men</option>
            <option value="Women">Women</option>
            <option value="Unisex">Unisex</option>
          </select>
        </div>
        <div className="col-md-6 form-group mb-3">
          <label style={{ fontSize: 12, color: "var(--vsp-gold)" }}>Section</label>
          <select name="section" className="form-control vsp-input" value={values.section || "Tops"} onChange={handleChange}>
            {["Tops", "Bottoms", "Dresses", "Outerwear", "Formalwear", "Footwear", "Accessories", "Watches"].map((sec) => (
              <option key={sec} value={sec}>{sec}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="row">
        <div className="col-md-4 form-group mb-3">
          <label style={{ fontSize: 12, color: "#d9bc8c" }}>Finish</label>
          <select name="color" className="form-control vsp-input" value={color || ""} onChange={handleChange}>
            <option value="">Please Select</option>
            {colors.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="col-md-4 form-group mb-3">
          <label style={{ fontSize: 12, color: "#d9bc8c" }}>Maison / Brand</label>
          <select name="brand" className="form-control vsp-input" value={brand || ""} onChange={handleChange}>
            <option value="">Please Select</option>
            {brands.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
        </div>
        <div className="col-md-4 form-group mb-3">
          <label style={{ fontSize: 12, color: "#d9bc8c" }}>Department</label>
          <select
            name="category"
            className="form-control vsp-input"
            value={selectedCategory || category?._id || ""}
            onChange={handleCategoryChange}
          >
            {categories.map((c) => (
              <option key={c._id} value={c._id}>{c.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="form-group mb-4">
        <label style={{ fontSize: 12, color: "#d9bc8c" }}>Specialist Capsules</label>
        <Select
          mode="multiple"
          style={{ width: "100%" }}
          placeholder="Select capsules"
          value={arrayOfSubs}
          onChange={(value) => setArrayOfSubs(value)}
        >
          {subOptions.map((s) => (
            <Option key={s._id} value={s._id}>{s.name}</Option>
          ))}
        </Select>
      </div>

      <button type="submit" disabled={loading} className="vsp-btn-gold">
        {loading ? "Updating..." : "Save Changes"}
      </button>
    </form>
  );
};

export default ProductUpdateForm;
