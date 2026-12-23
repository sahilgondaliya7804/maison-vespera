import React from "react";

const LocalSearch = ({ keyword, setKeyword, placeholder = "Filter archive..." }) => {
  return (
    <input
      type="search"
      value={keyword}
      onChange={(e) => setKeyword(e.target.value.toLowerCase())}
      className="form-control vsp-input my-3"
      placeholder={placeholder}
    />
  );
};

export default LocalSearch;
