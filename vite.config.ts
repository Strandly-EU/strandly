import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(() => ({
  define: {
    'import.meta.env.VITE_DIRECTUS_URL': JSON.stringify('https://strandly.onrender.com'),
    'import.meta.env.VITE_DIRECTUS_TOKEN': JSON.stringify('hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN'),
    'import.meta.env.VITE_DIRECTUS_STATIC_TOKEN': JSON.stringify('hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN'),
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
        target: 'https://strandly.onrender.com',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
        configure: (proxy, _options) => {
          proxy.on('error', (err, _req, _res) => {
            console.log('Proxy error:', err);
          });
        },
      },
      // Proxy for Directus API to handle CORS issues
      '/directus': {
        target: 'https://strandly.onrender.com',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/directus/, ''),
        configure: (proxy, _options) => {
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
