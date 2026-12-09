import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./styles/global.css";
import "./styles/pixel-theme.css";
import "./styles/fantasy-theme.css";
import "./styles/site-theme.css";

// iPhones only show a button's :active (pressed) style when the page listens
// for touches; an empty listener is enough.
document.addEventListener("touchstart", () => {}, { passive: true });

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);
