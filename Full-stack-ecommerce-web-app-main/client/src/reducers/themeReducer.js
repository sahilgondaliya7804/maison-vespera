import { applyThemeToDom } from "../functions/apiConfig";

let initial = { theme: "noir", glass: "high", notifications: true };
if (typeof window !== "undefined") {
  try {
    const saved = JSON.parse(localStorage.getItem("vespera_prefs"));
    if (saved) initial = { ...initial, ...saved };
  } catch (_) {}
  applyThemeToDom(initial.theme, initial.glass);
}

export const themeReducer = (state = initial, action) => {
  switch (action.type) {
    case "SET_PREFS": {
      const next = { ...state, ...action.payload };
      if (typeof window !== "undefined") {
        localStorage.setItem("vespera_prefs", JSON.stringify(next));
      }
      applyThemeToDom(next.theme, next.glass);
      return next;
    }
    default:
      return state;
  }
};
