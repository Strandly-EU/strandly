import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// ✅ Sliplane-specific config with full env support
export default defineConfig(({ mode }) => {
  // Load envs for this mode (production in Sliplane)
  const env = loadEnv(mode, process.cwd(), "");

  // Helper to safely access vars
  const getEnv = (key: string, fallback = "") =>
    env[key] || process.env[key] || fallback;

  return {
    define: {
      // Clerk key (MUST exist)
      "import.meta.env.VITE_CLERK_PUBLISHABLE_KEY": JSON.stringify(
        getEnv("VITE_CLERK_PUBLISHABLE_KEY", "")
      ),

      // Directus
      "import.meta.env.VITE_DIRECTUS_URL": JSON.stringify(
        getEnv("VITE_DIRECTUS_URL", "https://api.strandlyeu.com")
      ),
      "import.meta.env.VITE_DIRECTUS_TOKEN": JSON.stringify(
        getEnv("VITE_DIRECTUS_TOKEN", "daUsD1PA_800uk6XBwzM5xBLBgRrGXmW")
      ),
      "import.meta.env.VITE_DIRECTUS_STATIC_TOKEN": JSON.stringify(
        getEnv("VITE_DIRECTUS_STATIC_TOKEN", getEnv("VITE_DIRECTUS_TOKEN", ""))
      ),

      // Google APIs
      "import.meta.env.VITE_GOOGLE_MAPS_API_KEY": JSON.stringify(
        getEnv("VITE_GOOGLE_MAPS_API_KEY", "AIzaSyDOvK43B_tUOzVNhPNKKuWiMiIaJSd8Gjk")
      ),
      "import.meta.env.VITE_GOOGLE_CLIENT_ID": JSON.stringify(
        getEnv("VITE_GOOGLE_CLIENT_ID", "")
      ),
    },
    plugins: [react()],
    optimizeDeps: {
      include: ["@clerk/clerk-react"],
    },
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    build: {
      outDir: "dist",
      assetsDir: "assets",
      sourcemap: false,
      minify: "terser",
      rollupOptions: {
        output: {
          manualChunks: {
            vendor: ["react", "react-dom"],
            router: ["react-router-dom"],
            ui: ["@radix-ui/react-dialog", "@radix-ui/react-dropdown-menu", "@radix-ui/react-popover", "@radix-ui/react-select"],
            clerk: ["@clerk/clerk-react"],
            directus: ["@directus/sdk"],
            maps: ["@react-google-maps/api"],
            charts: ["recharts"],
            icons: ["lucide-react"],
            stripe: ["@stripe/stripe-js", "@stripe/react-stripe-js"],
          },
        },
      },
      target: "es2015",
      cssCodeSplit: true,
      chunkSizeWarningLimit: 1000,
    },
    server: {
      host: "::",
      port: 3000,
      hmr: {
        port: 3000,
      },
    },
  };
});