import React, { useEffect, useState } from "react";
import { Pagination } from "antd";
import LoadingCard from "../cards/LoadingCard";
import ProductCard from "../cards/ProductCard";
import { getProducts, getProductsCount } from "../../functions/product";

const NewArrivals = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [productsCount, setProductsCount] = useState(0);

  useEffect(() => {
    setLoading(true);
    getProducts("createdAt", "desc", page, 4)
      .then((res) => {
        setProducts(res.data || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [page]);

  useEffect(() => {
    getProductsCount()
      .then((res) => setProductsCount(Number(res.data) || 0))
      .catch(() => {});
  }, []);

  return (
    <div>
      {loading ? (
        <LoadingCard count={4} />
      ) : (
        <div className="row" style={{ rowGap: 24 }}>
          {products.map((product) => (
            <div key={product._id} className="col-lg-3 col-md-6 col-sm-6">
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      )}
      {productsCount > 4 && (
        <div className="d-flex justify-content-center mt-4 pt-2">
          <Pagination
            current={page}
            pageSize={4}
            onChange={(nextPage) => setPage(nextPage)}
            total={productsCount}
            showSizeChanger={false}
          />
        </div>
      )}
    </div>
  );
};

export default NewArrivals;
