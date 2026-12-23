import React from "react";
import FileUpload from "./FileUpload";

const CategoryForm = ({ values, setValues, setImageLoading, loading, handleSubmit, handleChange }) => {
  return (
    <form onSubmit={handleSubmit}>
      <div className="form-group mb-3">
        <label htmlFor="name" style={{ fontSize: 12, color: "#d9bc8c" }}>
          Name
        </label>
        <input
          type="text"
          className="form-control vsp-input"
          id="name"
          name="name"
          placeholder="Enter department or capsule name"
          value={values?.name || ""}
          onChange={handleChange}
          required
        />
      </div>
      <FileUpload values={values} setValues={setValues} setImageLoading={setImageLoading} />
      <button type="submit" disabled={loading} className="vsp-btn-gold mt-2">
        {loading ? "Saving..." : "Save"}
      </button>
    </form>
  );
};

export default CategoryForm;
