import React from "react";

const LoadingCard = ({ count = 4 }) => {
  return (
    <div className="row" style={{ rowGap: 24 }}>
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="col-lg-3 col-md-4 col-sm-6">
          <div
            className="vsp-product-card"
            style={{ minHeight: 380, padding: 14, justifyContent: "space-between" }}
          >
            <div
              style={{
                height: 240,
                borderRadius: 8,
                background: "linear-gradient(90deg, #161121 25%, #221933 50%, #161121 75%)",
              }}
            />
            <div style={{ height: 14, width: "45%", borderRadius: 4, background: "#221933", marginTop: 14 }} />
            <div style={{ height: 22, width: "85%", borderRadius: 4, background: "#221933", marginTop: 10 }} />
            <div style={{ height: 14, width: "65%", borderRadius: 4, background: "#221933", marginTop: 8 }} />
          </div>
        </div>
      ))}
    </div>
  );
};

export default LoadingCard;
