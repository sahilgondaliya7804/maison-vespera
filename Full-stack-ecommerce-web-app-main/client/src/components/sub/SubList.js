import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { getSubCategories } from "../../functions/subCategory";

const SubList = () => {
  const [subs, setSubs] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    getSubCategories()
      .then((res) => {
        setSubs(res.data || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return null;

  return (
    <div className="d-flex flex-wrap" style={{ gap: 12 }}>
      {subs.map((s) => (
        <Link
          key={s._id}
          to={`/subs/${s.slug}`}
          className="vsp-pill"
          style={{
            padding: "10px 18px",
            fontSize: 13,
            letterSpacing: "0.06em",
            background: "rgba(22, 17, 33, 0.9)",
          }}
        >
          <span>{s.name}</span>
          <span style={{ color: "#d9bc8c" }}>→</span>
        </Link>
      ))}
    </div>
  );
};

export default SubList;
