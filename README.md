# SCCI Membership: web app (SCCI-Frontend)

React + Vite single-page app for the SCCI membership API (`SCCI-Backend`).

```
npm ci            # install (not while a Vite dev server of this folder is running)
npm run dev       # dev server; /api is proxied to http://localhost:5000 (DEMO_API_TARGET changes it)
npm run lint      # oxlint
npm run build     # lint, then vite build into dist/ (set VITE_API_BASE_URL for production)
npm run test:e2e  # browser tests on a throwaway database: see TESTING.md
```

Testing: [TESTING.md](TESTING.md). Deployment and branches: `SCCI-Backend/DEPLOYMENT.md`. Release 1: `SCCI-Backend/RELEASE_R1_NOTES.md`.

---

# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
