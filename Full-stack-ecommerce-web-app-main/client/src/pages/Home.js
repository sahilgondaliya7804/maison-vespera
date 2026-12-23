import React from "react";
import { Link } from "react-router-dom";
import HomeBanner from "../components/Banner/HomeBanner";
import NewArrivals from "../components/home/NewArrivals";
import BestSellers from "../components/home/BestSellers";
import CategoryList from "../components/category/CategoryList";
import SubList from "../components/sub/SubList";
import RecentlyViewed from "../components/home/RecentlyViewed";

const MARQUEE_ITEMS = [
  "Rolex",
  "Patek Philippe",
  "Omega",
  "Cartier",
  "Tom Ford",
  "Dior",
  "Chanel",
  "Valentino",
  "Christian Louboutin",
  "Hermès",
  "Louis Vuitton",
  "Berluti",
  "Prada",
  "Gucci",
  "Burberry",
];

const MEN_SECTIONS = ["Tops", "Bottoms", "Outerwear", "Formalwear", "Footwear", "Accessories", "Watches"];
const WOMEN_SECTIONS = ["Tops", "Bottoms", "Dresses", "Outerwear", "Footwear", "Accessories"];

const Home = () => {
  return (
    <div>
      <HomeBanner />

      {/* Real Luxury Houses Marquee */}
      <div className="vsp-marquee-wrap">
        <div className="vsp-marquee-track">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((brand, i) => (
            <div key={i} className="vsp-marquee-item">
              <span>✦</span>
              {brand}
            </div>
          ))}
        </div>
      </div>

      {/* Dual Men & Women Flagship Entry */}
      <section className="vsp-container mt-5 pt-2">
        <div className="vsp-section-head">
          <div>
            <span className="vsp-eyebrow">Dedicated Salons</span>
            <h2 className="vsp-section-title">Men &amp; Women Collections</h2>
          </div>
          <Link to="/shop" className="vsp-btn-outline">
            View Full Archive
          </Link>
        </div>

        <div className="row" style={{ rowGap: 24 }}>
          {/* Men Salon */}
          <div className="col-lg-6">
            <div className="vsp-panel p-0 h-100 d-flex flex-column" style={{ overflow: "hidden", borderRadius: 20 }}>
              <div className="vsp-gallery-stage" style={{ height: 310, padding: "20px 24px" }}>
                <img
                  src="/images/brands/tom-ford-tuxedo.jpg"
                  alt="Men's Luxury Atelier"
                />
              </div>
              <div className="p-4 d-flex flex-column flex-grow-1 justify-content-between">
                <div>
                  <span style={{ fontSize: 11, color: "var(--vsp-gold)", letterSpacing: "0.2em", textTransform: "uppercase" }}>
                    Gentlemen’s Atelier
                  </span>
                  <h3 style={{ fontSize: 32, margin: "4px 0 14px", color: "var(--vsp-ink)" }}>Men’s Collection</h3>
                </div>
                <div className="d-flex flex-wrap mb-3" style={{ gap: 8 }}>
                  {MEN_SECTIONS.map((sec) => (
                    <Link
                      key={sec}
                      to={`/men?section=${encodeURIComponent(sec)}`}
                      className="vsp-pill"
                      style={{ fontSize: 11.5 }}
                    >
                      {sec}
                    </Link>
                  ))}
                </div>
                <Link to="/men" className="vsp-btn-gold w-100">
                  Enter Men’s Salon →
                </Link>
              </div>
            </div>
          </div>

          {/* Women Salon */}
          <div className="col-lg-6">
            <div className="vsp-panel p-0 h-100 d-flex flex-column" style={{ overflow: "hidden", borderRadius: 20 }}>
              <div className="vsp-gallery-stage" style={{ height: 310, padding: "20px 24px" }}>
                <img
                  src="/images/brands/valentino-gown.jpg"
                  alt="Women's Couture Salon"
                />
              </div>
              <div className="p-4 d-flex flex-column flex-grow-1 justify-content-between">
                <div>
                  <span style={{ fontSize: 11, color: "var(--vsp-gold)", letterSpacing: "0.2em", textTransform: "uppercase" }}>
                    Ladies’ Couture Salon
                  </span>
                  <h3 style={{ fontSize: 32, margin: "4px 0 14px", color: "var(--vsp-ink)" }}>Women’s Collection</h3>
                </div>
                <div className="d-flex flex-wrap mb-3" style={{ gap: 8 }}>
                  {WOMEN_SECTIONS.map((sec) => (
                    <Link
                      key={sec}
                      to={`/women?section=${encodeURIComponent(sec)}`}
                      className="vsp-pill"
                      style={{ fontSize: 11.5 }}
                    >
                      {sec}
                    </Link>
                  ))}
                </div>
                <Link to="/women" className="vsp-btn-gold w-100">
                  Enter Women’s Salon →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bento Departments */}
      <section className="vsp-container mt-5 pt-4">
        <div className="vsp-section-head">
          <div>
            <span className="vsp-eyebrow">Curated Salons</span>
            <h2 className="vsp-section-title">Explore by Department</h2>
          </div>
        </div>
        <CategoryList />
      </section>

      {/* New Arrivals */}
      <section className="vsp-container mt-5 pt-4">
        <div className="vsp-section-head">
          <div>
            <span className="vsp-eyebrow">Season Arrivals</span>
            <h2 className="vsp-section-title">Latest From the Houses</h2>
          </div>
          <Link to="/shop" className="vsp-btn-outline">
            View All Editions
          </Link>
        </div>
        <NewArrivals />
      </section>

      {/* Top Sellers */}
      <section className="vsp-container mt-5 pt-4">
        <div className="vsp-section-head">
          <div>
            <span className="vsp-eyebrow">Collector Favorites</span>
            <h2 className="vsp-section-title">Most Coveted Pieces</h2>
          </div>
          <Link to="/shop" className="vsp-btn-outline">
            Shop Bestsellers
          </Link>
        </div>
        <BestSellers />
      </section>

      {/* Sub-collections */}
      <section className="vsp-container mt-5 pt-3">
        <div className="vsp-section-head">
          <div>
            <span className="vsp-eyebrow">Direct Section Links</span>
            <h2 className="vsp-section-title">Men &amp; Women Sections</h2>
          </div>
        </div>
        <SubList />
      </section>

      <RecentlyViewed />
    </div>
  );
};

export default Home;
