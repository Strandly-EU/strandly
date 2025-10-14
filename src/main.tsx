import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import "./lib/asset-retry"; // Initialize asset retry mechanism

createRoot(document.getElementById("root")!).render(<App />);
