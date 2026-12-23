export const getApiUrl = () => {
  if (process.env.REACT_APP_API && process.env.REACT_APP_API.trim()) {
    return process.env.REACT_APP_API.replace(/\/$/, "");
  }
  if (typeof window !== "undefined") {
    const { hostname, port } = window.location;
    if (hostname === "localhost" && port !== "8000") {
      return "http://localhost:8000/api";
    }
    return "/api";
  }
  return "http://localhost:8000/api";
};

export const API_URL = getApiUrl();

export const CURRENCIES = {
  INR: { code: "INR", symbol: "₹", rate: 84, label: "INR ₹", locale: "en-IN" },
  USD: { code: "USD", symbol: "$", rate: 1, label: "USD $", locale: "en-US" },
  EUR: { code: "EUR", symbol: "€", rate: 0.92, label: "EUR €", locale: "en-US" },
  GBP: { code: "GBP", symbol: "£", rate: 0.79, label: "GBP £", locale: "en-US" },
  AED: { code: "AED", symbol: "AED ", rate: 3.67, label: "AED", locale: "en-US" },
};

export const formatPrice = (amountInUsd = 0, currencyCode = "INR") => {
  const curr = CURRENCIES[currencyCode] || CURRENCIES.INR;
  const raw = Number(amountInUsd || 0) * curr.rate;
  const converted = curr.code === "INR" ? Math.round(raw) : raw;
  return `${curr.symbol}${converted.toLocaleString(curr.locale || "en-US", {
    minimumFractionDigits: converted % 1 === 0 ? 0 : 2,
    maximumFractionDigits: curr.code === "INR" ? 0 : 2,
  })}`;
};

export const getAverageStar = (product) => {
  if (!product || !Array.isArray(product.ratings) || product.ratings.length === 0) {
    return 0;
  }
  const total = product.ratings.reduce((sum, r) => sum + Number(r.star || 0), 0);
  return Number((total / product.ratings.length).toFixed(1));
};

export const LUXURY_THEMES = {
  noir: {
    id: "noir",
    name: "Noir Obsidian & Champagne",
    desc: "Deep velvet obsidian with warm brushed champagne gold.",
    preview: ["#09070e", "#261a3b", "#d9bc8c"],
  },
  emerald: {
    id: "emerald",
    name: "Royal Emerald & Gold",
    desc: "Botanical forest obsidian paired with antique brass.",
    preview: ["#050f0c", "#0f2e24", "#d9bc8c"],
  },
  sapphire: {
    id: "sapphire",
    name: "Midnight Sapphire & Platinum",
    desc: "Celestial navy glass with cool brushed platinum.",
    preview: ["#050914", "#122142", "#d6e0f0"],
  },
  crimson: {
    id: "crimson",
    name: "Velvet Burgundy & Rose Gold",
    desc: "Imperial plum-crimson glass with warm rose gold.",
    preview: ["#11060b", "#331220", "#e6b8a2"],
  },
};

export const applyThemeToDom = (themeId = "noir", glassLevel = "high") => {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("data-theme", themeId || "noir");
  document.documentElement.setAttribute("data-glass", glassLevel || "high");
};
