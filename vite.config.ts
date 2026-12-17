import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

export default defineConfig(({ mode }) => {
  // Load all env vars (.env, .env.local, etc.)
  const env = loadEnv(mode, process.cwd(), "");
  const isDevelopment = mode === "development" || process.env.NODE_ENV === "development";

  // Helper for fallback-safe env access
  const getEnv = (key: string, fallback = "") => env[key] || process.env[key] || fallback;

  // Clerk key management
  let clerkKey = getEnv("VITE_CLERK_PUBLISHABLE_KEY", "");

  if (!clerkKey) {
    console.error("\n❌ ERROR: VITE_CLERK_PUBLISHABLE_KEY is not set!");
    console.error("Add it to your .env or Sliplane build environment.\n");
  } else if (isDevelopment && clerkKey.startsWith("pk_live_")) {
    console.warn(
      "\n⚠️  WARNING: You’re using a production Clerk key (pk_live_...) in development!\n" +
      "Use a pk_test_... key locally.\n"
    );
  }

  return {
    define: {
      // Clerk
      "import.meta.env.VITE_CLERK_PUBLISHABLE_KEY": JSON.stringify(clerkKey),

      // Directus
      "import.meta.env.VITE_DIRECTUS_URL": JSON.stringify(
        getEnv("VITE_DIRECTUS_URL", "https://api.strandlyeu.com")
      ),
      "import.meta.env.VITE_DIRECTUS_TOKEN": JSON.stringify(getEnv("VITE_DIRECTUS_TOKEN", "daUsD1PA_800uk6XBwzM5xBLBgRrGXmW")),
      "import.meta.env.VITE_DIRECTUS_STATIC_TOKEN": JSON.stringify(
        getEnv("VITE_DIRECTUS_STATIC_TOKEN", getEnv("VITE_DIRECTUS_TOKEN", "daUsD1PA_800uk6XBwzM5xBLBgRrGXmW"))
      ),

      // Google
      "import.meta.env.VITE_GOOGLE_MAPS_API_KEY": JSON.stringify(getEnv("VITE_GOOGLE_MAPS_API_KEY", "AIzaSyDOvK43B_tUOzVNhPNKKuWiMiIaJSd8Gjk")),
      "import.meta.env.VITE_GOOGLE_CLIENT_ID": JSON.stringify(getEnv("VITE_GOOGLE_CLIENT_ID", "")),

      // Stripe
      "import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY": JSON.stringify(
        getEnv("VITE_STRIPE_PUBLISHABLE_KEY", "")
      ),
      "import.meta.env.VITE_STRIPE_SERVER_URL": JSON.stringify(
        getEnv("VITE_STRIPE_SERVER_URL", "https://europe-west1-strandly-app.cloudfunctions.net/stripeApi")
      ),
      "import.meta.env.VITE_WEBHOOK_SERVER_URL": JSON.stringify(
        getEnv("VITE_WEBHOOK_SERVER_URL", "https://europe-west1-strandly-app.cloudfunctions.net/clerkWebhook")
      ),
    },

    server: {
      host: "::",
      port: 5173,
      hmr: { port: 5173 },
      allowedHosts: [
        "strandly-app.onrender.com",
        "app.strandlyeu.com",
        "strandly.sliplane.app",
        "paginal-semipsychologically-ciara.ngrok-free.dev",
      ],
      headers: {
        'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob: https://js.clerk.com https://clerk.strandlyeu.com https://*.clerk.strandlyeu.com https://clerk-telemetry.com https://maps.googleapis.com https://*.googleapis.com https://js.stripe.com https://connect-js.stripe.com https://apis.google.com https://js.clerk.dev https://*.clerk.accounts.dev https://challenges.cloudflare.com https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https://*.stripe.com https://*.googleapis.com https://*.gstatic.com https://img.clerk.com https://*.clerk.com https://api.strandlyeu.com; connect-src 'self' https://stripe.strandlyeu.com https://api.strandlyeu.com https://*.sliplane.app https://stripe-server.sliplane.app https://strandly.onrender.com https://api.clerk.dev https://*.clerk.accounts.dev https://clerk.strandlyeu.com https://*.clerk.strandlyeu.com https://clerk-telemetry.com https://maps.googleapis.com https://maps.gstatic.com https://apis.google.com https://*.googleapis.com https://webhooks.strandlyeu.com https://api.stripe.com https://*.stripe.com https://connect-js.stripe.com https://m.stripe.network https://challenges.cloudflare.com https://static.cloudflareinsights.com; frame-src 'self' https://connect-js.stripe.com https://js.stripe.com https://hooks.stripe.com https://*.clerk.strandlyeu.com https://*.stripe.com https://accounts.google.com https://challenges.cloudflare.com; worker-src 'self' blob:;"
      },
      proxy: {
        "/api": {
          target: "https://api.strandlyeu.com",
          changeOrigin: true,
          secure: true,
          rewrite: (path) => path.replace(/^\/api/, ""),
          configure: (proxy) => {
            proxy.on("proxyRes", (proxyRes) => {
              proxyRes.headers["Access-Control-Allow-Origin"] = "*";
              proxyRes.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, DELETE, OPTIONS";
              proxyRes.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization";
            });
          },
        },
        "/directus": {
          target: "https://api.strandlyeu.com",
          changeOrigin: true,
          secure: true,
          rewrite: (path) => path.replace(/^\/directus/, ""),
          configure: (proxy) => {
            proxy.on("proxyRes", (proxyRes) => {
              proxyRes.headers["Access-Control-Allow-Origin"] = "*";
              proxyRes.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, DELETE, OPTIONS";
              proxyRes.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization";
            });
          },
        },
      },
    },

    plugins: [react()],

    optimizeDeps: {
      include: ["@clerk/clerk-react"],
    },

    resolve: {
      alias: { "@": path.resolve(__dirname, "./src") },
    },

    build: {
      outDir: "dist",
      assetsDir: "assets",
      sourcemap: isDevelopment,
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
  };
});
