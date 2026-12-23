import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRightOutlined } from "@ant-design/icons";

const SLIDES = [
  {
    eyebrow: "Geneva Horology · Ahmedabad Private Salon",
    titleTop: "Crafted for the",
    titleAccent: "Evening",
    titleEnd: "Hours",
    desc: "Authentic Rolex, Patek Philippe, Omega, Tom Ford, Dior, Chanel, Valentino & Hermès acquisitions curated for Discerning Collectors.",
    img: "/images/brands/rolex-daytona.jpg",
    badge: "Rolex Geneva · Ref. 126505",
    cardTitle: "Rolex Cosmograph Daytona Everose",
    link: "/product/rolex-cosmograph-daytona-everose",
  },
  {
    eyebrow: "Men’s Atelier · Savile Row & Milan",
    titleTop: "Tailored with",
    titleAccent: "Quiet",
    titleEnd: "Authority",
    desc: "Tom Ford silk-lapel tuxedos, Zegna Oasi Cashmere tailoring, Burberry trench coats, and hand-patinated Berluti Oxfords.",
    img: "/images/brands/tom-ford-tuxedo.jpg",
    badge: "Tom Ford Milano · Evening",
    cardTitle: "Tom Ford O’Connor Silk Lapel Tuxedo",
    link: "/product/tom-ford-oconnor-silk-lapel-tuxedo",
  },
  {
    eyebrow: "Women’s Couture · Paris & Rome",
    titleTop: "Sculpted for",
    titleAccent: "Galas",
    titleEnd: "Worldwide",
    desc: "Valentino crepe couture dresses, Christian Louboutin So Kate stilettos, Hermès Togo leather, and Cartier Panthère gold.",
    img: "/images/brands/louboutin-pumps.jpg",
    badge: "Christian Louboutin Paris",
    cardTitle: "Christian Louboutin So Kate 100mm",
    link: "/product/christian-louboutin-so-kate-100-pumps",
  },
];

const HomeBanner = () => {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % SLIDES.length);
    }, 6500);
    return () => clearInterval(timer);
  }, []);

  const slide = SLIDES[active];

  return (
    <section className="vsp-container">
      <div className="vsp-hero">
        <div className="vsp-hero-copy">
          <span className="vsp-eyebrow">{slide.eyebrow}</span>
          <h1 className="vsp-hero-title">
            {slide.titleTop} <em>{slide.titleAccent}</em> {slide.titleEnd}
          </h1>
          <p className="vsp-hero-desc">{slide.desc}</p>

          <div className="d-flex flex-wrap align-items-center" style={{ gap: 12 }}>
            <Link to="/shop" className="vsp-btn-gold">
              Explore 18 Editions <ArrowRightOutlined />
            </Link>
            <Link to="/settings" className="vsp-btn-outline">
              Theme &amp; Vault Settings
            </Link>
          </div>

          <div className="d-flex align-items-center mt-4" style={{ gap: 8 }}>
            {SLIDES.map((s, idx) => (
              <button
                key={s.cardTitle}
                type="button"
                onClick={() => setActive(idx)}
                style={{
                  height: 6,
                  width: active === idx ? 34 : 14,
                  borderRadius: 999,
                  border: "none",
                  cursor: "pointer",
                  background: active === idx ? "var(--vsp-gold)" : "rgba(255,255,255,0.22)",
                  transition: "all 300ms ease",
                }}
                aria-label={`Spotlight ${idx + 1}`}
              />
            ))}
          </div>

          <div className="vsp-hero-metrics">
            <div>
              <strong>18+</strong>
              <span>Curated Editions</span>
            </div>
            <div>
              <strong>UPI / INR</strong>
              <span>Instant Checkout</span>
            </div>
            <div>
              <strong>Ahmedabad</strong>
              <span>Flagship Salon</span>
            </div>
          </div>
        </div>

        <div className="vsp-hero-media">
          <img src={slide.img} alt={slide.cardTitle} />
          <Link to={slide.link} className="vsp-hero-floating-card">
            <div>
              <div style={{ fontSize: 10, color: "var(--vsp-gold)", letterSpacing: "0.18em", textTransform: "uppercase" }}>
                {slide.badge}
              </div>
              <div style={{ fontFamily: "var(--vsp-font-display)", fontSize: 22, color: "var(--vsp-ink)", lineHeight: 1.15 }}>
                {slide.cardTitle}
              </div>
            </div>
            <span className="vsp-btn-gold" style={{ padding: "8px 14px", fontSize: 10.5 }}>
              Inspect →
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default HomeBanner;
