import { createRoot } from "react-dom/client";
import { Suspense } from "react";
import App from "./App.tsx";
import "./index.css";
import "./lib/i18n";
// import "./lib/asset-retry"; // Initialize asset retry mechanism - temporarily disabled

createRoot(document.getElementById("root")!).render(
  <Suspense fallback="loading">
    <App />
  </Suspense>
);
