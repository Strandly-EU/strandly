import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// Sliplane-specific Vite configuration
// Optimized for static hosting with Sliplane
export default defineConfig(() => ({
  define: {
    'import.meta.env.VITE_DIRECTUS_URL': JSON.stringify(process.env.VITE_DIRECTUS_URL || 'https://strandly.onrender.com'),
    'import.meta.env.VITE_DIRECTUS_TOKEN': JSON.stringify(process.env.VITE_DIRECTUS_TOKEN || 'hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN'),
    'import.meta.env.VITE_DIRECTUS_STATIC_TOKEN': JSON.stringify(process.env.VITE_DIRECTUS_STATIC_TOKEN || 'hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN'),
    'import.meta.env.VITE_GOOGLE_MAPS_API_KEY': JSON.stringify(process.env.VITE_GOOGLE_MAPS_API_KEY || 'AIzaSyAKma4mB16ubJ0xlmcqfVLr_JLZE44PIu4'),
    'import.meta.env.VITE_GOOGLE_CLIENT_ID': JSON.stringify(process.env.VITE_GOOGLE_CLIENT_ID || 'your_google_client_id_here'),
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
    sourcemap: false, // Disable sourcemaps for production
    minify: 'terser',
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          router: ['react-router-dom'],
          ui: ['@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu'],
          clerk: ['@clerk/clerk-react'],
          directus: ['@directus/sdk'],
        }
      }
    },
    // Optimize for Sliplane static hosting
    target: 'es2015',
    cssCodeSplit: true,
    chunkSizeWarningLimit: 1000,
  },
  // Sliplane-specific server configuration
  server: {
    host: "::",
    port: 3000,
    hmr: {
      port: 3000,
    },
  },
}));


