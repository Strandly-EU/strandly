import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  define: {
    // Clerk key: Use environment variable, or test key for dev mode, or production key for production builds
    'import.meta.env.VITE_CLERK_PUBLISHABLE_KEY': JSON.stringify(
      process.env.VITE_CLERK_PUBLISHABLE_KEY || 
      (mode === 'development' 
        ? 'pk_test_bmF0aW9uYWwtc2VydmFsLTU4LmNsZXJrLmFjY291bnRzLmRldiQ' // Test key for local dev from .env.local
        : 'pk_live_Y2xlcmsuc3RyYW5kbHlldS5jb20k' // Production key for builds
      )
    ),
    'import.meta.env.VITE_DIRECTUS_URL': JSON.stringify('/api'),
    'import.meta.env.VITE_DIRECTUS_TOKEN': JSON.stringify('hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN'),
    'import.meta.env.VITE_DIRECTUS_STATIC_TOKEN': JSON.stringify('hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN'),
    'import.meta.env.VITE_GOOGLE_MAPS_API_KEY': JSON.stringify('AIzaSyAKma4mB16ubJ0xlmcqfVLr_JLZE44PIu4'),
    'import.meta.env.VITE_GOOGLE_CLIENT_ID': JSON.stringify('94959153788-cgdv5nn37rvaa3qickfn6uq1ts9is4ht.apps.googleusercontent.com'),
  },
  server: {
    host: "::",
    port: 8083,
    hmr: {
      port: 8083,
    },
    // Allow Render preview host to access the dev server
    allowedHosts: [
      'strandly-app.onrender.com',
      'app.strandlyeu.com',
      'paginal-semipsychologically-ciara.ngrok-free.dev'
    ],
    proxy: {
      '/api': {
        target: 'https://api.strandlyeu.com',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
        configure: (proxy, _options) => {
          proxy.on('proxyRes', (proxyRes, _req, _res) => {
            // Add CORS headers
            proxyRes.headers['Access-Control-Allow-Origin'] = '*';
            proxyRes.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS';
            proxyRes.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization';
          });
          proxy.on('error', (err, _req, _res) => {
            console.log('Proxy error:', err);
          });
        },
      },
      // Proxy for Directus API to handle CORS issues
      '/directus': {
        target: 'https://api.strandlyeu.com',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/directus/, ''),
        configure: (proxy, _options) => {
          proxy.on('proxyRes', (proxyRes, _req, _res) => {
            // Add CORS headers
            proxyRes.headers['Access-Control-Allow-Origin'] = '*';
            proxyRes.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS';
            proxyRes.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization';
          });
          proxy.on('error', (err, _req, _res) => {
            console.log('Directus proxy error:', err);
          });
        },
      }
    }
  },
  plugins: [react()],
  optimizeDeps: {
    include: ['@clerk/clerk-react'],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: true,
    minify: 'terser',
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          router: ['react-router-dom'],
          ui: ['@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu'],
        }
      }
    }
  },
}));
