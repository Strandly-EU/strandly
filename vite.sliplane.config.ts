console.log('VITE_DIRECTUS_TOKEN during build:', process.env.VITE_DIRECTUS_TOKEN);
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// Sliplane-specific Vite configuration
// Optimized for static hosting with Sliplane
export default defineConfig(() => ({
  define: {
    // Production Clerk key (production publishable key)
    'import.meta.env.VITE_CLERK_PUBLISHABLE_KEY': JSON.stringify(process.env.VITE_CLERK_PUBLISHABLE_KEY || 'pk_live_Y2xlcmsuc3RyYW5kbHlldS5jb20k'),
    
    // Directus configuration
    'import.meta.env.VITE_DIRECTUS_URL': JSON.stringify(process.env.VITE_DIRECTUS_URL || 'https://api.strandlyeu.com'),
    'import.meta.env.VITE_DIRECTUS_TOKEN': JSON.stringify(process.env.VITE_DIRECTUS_TOKEN || ''),
    'import.meta.env.VITE_DIRECTUS_STATIC_TOKEN': JSON.stringify(process.env.VITE_DIRECTUS_STATIC_TOKEN || process.env.VITE_DIRECTUS_TOKEN || ''),
    
    // Google Maps API - MUST be set in Sliplane environment variables
    'import.meta.env.VITE_GOOGLE_MAPS_API_KEY': JSON.stringify(process.env.VITE_GOOGLE_MAPS_API_KEY || ''),
    
    // Google Calendar (optional)
    'import.meta.env.VITE_GOOGLE_CLIENT_ID': JSON.stringify(process.env.VITE_GOOGLE_CLIENT_ID || ''),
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


