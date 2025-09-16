## Strandly PWA

React + Vite + TypeScript + TailwindCSS + shadcn/ui

### Getting Started

Requirements: Node 18+ (recommend nvm)

```sh
cd pwa
npm install
npm run dev
```

Dev server runs on http://localhost:8081

### Scripts

- `npm run dev` – start dev server
- `npm run build` – production build
- `npm run preview` – preview build

### Environment

Set these in `pwa/.env.local` if needed:

```
VITE_DIRECTUS_TOKEN=...
```

### Notes

- Directus API configured in `src/lib/directus.ts`
- React Router pages in `src/pages`
- UI components in `src/components`

Lovable-specific files and references have been removed.
