import "@fontsource-variable/dm-sans/index.css";
import "@fontsource-variable/manrope/index.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/App";
import { startColorScheme } from "./lib/colorScheme";
import "./styles/index.css";

const container = document.getElementById("root");
if (!container) throw new Error("The page has no #root element.");

startColorScheme();

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
