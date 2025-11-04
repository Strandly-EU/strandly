import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Load environment variables based on the current mode
  const env = loadEnv(mode, process.cwd(), '');
  console.log('VITE_DIRECTUS_TOKEN during build:', env.VITE_DIRECTUS_TOKEN);

  // Determine which Clerk key to use
  // Production keys (pk_live_...) only work on production domains (strandlyeu.com)
  // For localhost/development, we need a test key (pk_test_...)
  const isDevelopment = mode === 'development' || process.env.NODE_ENV === 'development';
  const explicitKey = env.VITE_CLERK_PUBLISHABLE_KEY;
  
  // Validate key format and environment compatibility
  const validateKey = (key: string, isDev: boolean) => {
    if (key.startsWith('pk_live_') && isDev) {
      console.error('');
      console.error('❌ ERROR: Production Clerk key detected in development mode!');
      console.error('⚠️  Production keys (pk_live_...) only work on strandlyeu.com domains.');
      console.error('⚠️  They cannot be used on localhost or 127.0.0.1.');
      console.error('');
      console.error('💡 SOLUTION:');
      console.error('   1. Go to https://dashboard.clerk.com');
      console.error('   2. Select your DEVELOPMENT application (not Production)');
      console.error('   3. Navigate to API Keys');
      console.error('   4. Copy the Publishable Key (starts with pk_test_...)');
      console.error('   5. Create or update .env.local:');
      console.error('      VITE_CLERK_PUBLISHABLE_KEY=pk_test_YOUR_KEY_HERE');
      console.error('   6. Restart your dev server');
      console.error('');
    } else if (key.startsWith('pk_test_') && !isDev) {
      console.warn('⚠️ WARNING: Using test Clerk key in production mode.');
      console.warn('⚠️ Use production key (pk_live_...) for production builds.');
    }
  };
  
  let clerkKey: string;
  if (explicitKey) {
    clerkKey = explicitKey;
    if (isDevelopment) validateKey(explicitKey, isDevelopment);
  } else if (!isDevelopment) {
    // Production mode - prioritize environment variable, then fallback to hardcoded
    clerkKey = env.VITE_CLERK_PUBLISHABLE_KEY || 'pk_live_Y2xlcmsuc3RyYW5kbHlldS5jb20k';
    // No validation warning in production for test keys
  } else {
    // Development mode without explicit key - this case should ideally be caught by the error message above
    clerkKey = ''; 
    if (isDevelopment) {
      console.error('');
      console.error('❌ ERROR: VITE_CLERK_PUBLISHABLE_KEY is not set!');
      console.error('⚠️  Please set VITE_CLERK_PUBLISHABLE_KEY in your .env.local file.');
      console.error('');
      console.error('💡 SOLUTION:');
      console.error('   1. Go to https://dashboard.clerk.com');
      console.error('   2. Select your DEVELOPMENT application (not Production)');
      console.error('   3. Navigate to API Keys');
      console.error('   4. Copy the Publishable Key (starts with pk_test_...)');
      console.error('   5. Create or update .env.local:');
      console.error('      VITE_CLERK_PUBLISHABLE_KEY=pk_test_YOUR_KEY_HERE');
      console.error('   6. Restart your dev server');
      console.error('');
    }
  }


  return {
  define: {
    // Clerk key: Use test key for localhost, production key for production
    'import.meta.env.VITE_CLERK_PUBLISHABLE_KEY': JSON.stringify(clerkKey),
    'import.meta.env.VITE_DIRECTUS_URL': JSON.stringify(isDevelopment ? '/api' : 'https://api.strandlyeu.com'),
    'import.meta.env.VITE_DIRECTUS_TOKEN': JSON.stringify(env.VITE_DIRECTUS_TOKEN),
    'import.meta.env.VITE_DIRECTUS_STATIC_TOKEN': JSON.stringify(env.VITE_DIRECTUS_STATIC_TOKEN),
    'import.meta.env.VITE_GOOGLE_MAPS_API_KEY': JSON.stringify(env.VITE_GOOGLE_MAPS_API_KEY),
    'import.meta.env.VITE_GOOGLE_CLIENT_ID': JSON.stringify(env.VITE_GOOGLE_CLIENT_ID),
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
          proxy.on('error', (_err, _req, _res) => {
            // console.log('Proxy error:', err);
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
          proxy.on('error', (_err, _req, _res) => {
            // console.log('Directus proxy error:', err);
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
    sourcemap: isDevelopment,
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
  };
});
