const initialCurrency =
  typeof window !== "undefined" && localStorage.getItem("vespera_currency")
    ? localStorage.getItem("vespera_currency")
    : "INR";

export const currencyReducer = (state = initialCurrency, action) => {
  switch (action.type) {
    case "SET_CURRENCY":
      if (typeof window !== "undefined") {
        localStorage.setItem("vespera_currency", action.payload);
      }
      return action.payload;
    default:
      return state;
  }
};
