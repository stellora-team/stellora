# React + TypeScript + Vite

## Backend API

The login, registration, and logout forms use the Stellora API at
`https://stellora-api.duckdns.org`. After login, the home page loads the
dashboard, categories, and habits from the API; creating, completing, and
deleting habits are also sent to the backend. Tasks, focus sessions, and mood
entries remain browser-local because the current API does not provide routes
for them. The memory journal uses authenticated CRUD requests under
`/api/memories`; its request body contains `title`, `content`, and date-only
`occurredOn`. The memory location field is kept on the client and is not sent
to the API. To use another deployment, set
`VITE_API_BASE_URL` in the frontend environment before starting or building
Vite. The value is the API base URL, without an endpoint path.

The API documentation is available at
`https://stellora-api.duckdns.org/swagger/index.html`. The API root `/` may
return `404`; use the Swagger page or API routes such as `/api/auth/login`.
Credentials requested to open the documentation are separate from a Stellora
user account. Swagger's **Authorize** control is for trying protected
endpoints from the documentation page; the app sends its login token
automatically.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```
