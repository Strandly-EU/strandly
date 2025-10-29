# Strandly PWA

A premium Afro hair styling platform connecting clients with professional stylists across Europe. Built with modern web technologies to provide an exceptional user experience for both clients and stylists.

## 🎯 Project Overview

Strandly is a comprehensive platform that enables:
- **Client Management**: Profile creation, appointment booking, and stylist discovery
- **Stylist Dashboard**: Portfolio management, appointment scheduling, and client communication
- **Real-time Features**: Live booking updates, notifications, and calendar integration
- **Multi-platform Support**: Responsive design for mobile, tablet, and desktop

## 🛠️ Tech Stack

- **Frontend**: React 18 + Vite + TypeScript
- **Styling**: TailwindCSS + shadcn/ui components
- **Authentication**: Clerk
- **Backend**: Directus CMS + Express.js API
- **Database**: PostgreSQL
- **Testing**: Vitest + Playwright
- **Deployment**: Sliplane (recommended) + Render + Vercel + Netlify

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ (recommended: use nvm)
- npm or yarn
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd strandly
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   Create a `.env.local` file in the root directory:
   ```env
   VITE_DIRECTUS_TOKEN=your_directus_token
   VITE_CLERK_PUBLISHABLE_KEY=your_clerk_key
   VITE_DIRECTUS_URL=your_directus_url
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

   The application will be available at `http://localhost:8083`

## 📋 Available Scripts

### Development
- `npm run dev` – Start development server
- `npm run start:dev` – Start both frontend and API server concurrently
- `npm run build` – Create production build
- `npm run preview` – Preview production build

### Testing
- `npm run test` – Run tests in watch mode
- `npm run test:run` – Run tests once
- `npm run test:ui` – Open test UI
- `npm run test:coverage` – Run tests with coverage report

### Database & Migration
- `npm run migration:run` – Run database migrations
- `npm run migration:dry-run` – Preview migration changes
- `npm run migration:backup` – Backup before migration
- `npm run migration:rollback` – Rollback last migration

### Security & Quality
- `npm run security:test` – Run security tests
- `npm run security:audit` – Audit dependencies
- `npm run lint` – Run ESLint

### Data Management
- `npm run data:test` – Test data integrity
- `npm run data:backup` – Backup data
- `npm run data:restore` – Restore data

## 🧪 How to Test

### Unit & Integration Tests
```bash
# Run all tests
npm run test:run

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode
npm run test
```

### End-to-End Tests
```bash
# Run Playwright tests
npx playwright test

# Run specific test file
npx playwright test tests/signup-e2e.spec.ts

# Run tests with UI
npx playwright test --ui
```

### Test Structure
- **Unit Tests**: `src/__tests__/` (using Vitest)
- **E2E Tests**: `tests/` (using Playwright)
- **Integration Tests**: `tests/sync-integration.test.js`

### Test Coverage
The project maintains comprehensive test coverage including:
- Component unit tests
- API integration tests
- User flow E2E tests
- Security and performance tests

## 🏗️ Project Structure

```
src/
├── components/          # Reusable UI components
├── contexts/           # React contexts (auth, theme, etc.)
├── hooks/              # Custom React hooks
├── lib/                # Utility functions and configurations
├── pages/              # Route components
├── types/              # TypeScript type definitions
└── utils/              # Helper functions
```

## 🔧 Configuration

### Vite Configuration
- Development server runs on port 8083
- Hot module replacement enabled
- Proxy configuration for API calls
- Optimized build with code splitting

### TailwindCSS
- Custom design system with warm color palette
- Mobile-first responsive design
- Custom components using shadcn/ui

### TypeScript
- Strict type checking enabled
- Path aliases configured (`@/` for src)
- Comprehensive type definitions

## 🚀 Deployment

### Quick Deploy to Sliplane (Recommended)
```bash
# 1. Prepare deployment package
npm run sliplane:prepare

# 2. Go to https://sliplane.io
# 3. Sign in with GitHub
# 4. Create new project: "strandly-pwa"
# 5. Upload: strandly-pwa-deployment.tar.gz
# 6. Configure environment variables
# 7. Deploy!
```

### Other Deployment Options
```bash
# Production build
npm run build

# Deploy to Netlify
npm run deploy:secure

# Deploy to Vercel
vercel --prod
```

### Environment Variables
Ensure all required environment variables are set in production:
- `VITE_DIRECTUS_TOKEN` - Directus API token
- `VITE_CLERK_PUBLISHABLE_KEY` - Clerk publishable key (production: `pk_live_...`)
- `VITE_DIRECTUS_URL` - Directus API URL
- `VITE_GOOGLE_MAPS_API_KEY` - Google Maps API key
- `CLERK_WEBHOOK_SECRET` - Clerk webhook signing secret (if using webhooks)
- `CLERK_SECRET_KEY` - Clerk secret key (for server-side calls, if needed)

### Clerk Production Migration
**🔄 Migrating to Production Clerk?** See the comprehensive guide:
- [CLERK_PRODUCTION_MIGRATION.md](./CLERK_PRODUCTION_MIGRATION.md) - Complete migration guide
- [CLERK_MIGRATION_CHECKLIST.md](./CLERK_MIGRATION_CHECKLIST.md) - Quick checklist

### Clerk Webhooks Setup
**🔔 Setting up webhooks for authentication sync?** See the webhook guides:
- [WEBHOOK_SETUP_SUMMARY.md](./WEBHOOK_SETUP_SUMMARY.md) - Quick start guide ⭐
- [CLERK_WEBHOOK_SETUP.md](./CLERK_WEBHOOK_SETUP.md) - Complete setup guide
- [WEBHOOK_DEPLOYMENT_OPTIONS.md](./WEBHOOK_DEPLOYMENT_OPTIONS.md) - Platform comparison
- [WEBHOOK_IMPLEMENTATION_CHECKLIST.md](./WEBHOOK_IMPLEMENTATION_CHECKLIST.md) - Step-by-step checklist

### Deployment Guide
For detailed deployment instructions, see [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)

## 📱 Features

### Client Features
- User registration and authentication
- Stylist discovery and filtering
- Appointment booking and management
- Profile customization
- Real-time notifications

### Stylist Features
- Professional profile creation
- Portfolio management
- Appointment scheduling
- Client communication
- Analytics dashboard

### Admin Features
- User management
- Content management
- Analytics and reporting
- System configuration

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is proprietary software. All rights reserved.

## 🆘 Support

For support and questions, please contact the development team or create an issue in the repository.

---

**Built with ❤️ for the Afro hair community**