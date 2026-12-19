# Миграция проекта на Vite (MPA + `.env` + `httpClient.js`)

Пошаговая инструкция по переводу `suitcase-shop-front` на **Vite** (Multi-Page Application с несколькими entry points), выносу базового URL API в `.env` и созданию единого HTTP-клиента `src/js/api/httpClient.js` с интерцептором `authFetch`.

## Текущее состояние проекта

- **7 HTML-страниц:** `src/index.html` и 6 страниц в `src/html/` (`about`, `admin`, `cart`, `catalog`, `contact`, `product`).
- **Стили:** SCSS компилируется через `sass` в `src/css/main.css`.
- **Partials:** `header.html` и `footer.html` подгружаются через `fetch('/partials/...')` в `src/js/ui/layoutLoader.js`.
- **Захардкоженный API URL (`http://localhost:5000/api/...`):** используется в 5 файлах:
  - `src/js/state/authManager.js`
  - `src/js/api/adminCatalogApi.js`
  - `src/js/api/orderApi.js`
  - `src/js/api/productsService.js`
  - `src/js/state/reviewsManager.js`

---

## Шаг 1. Установка Vite и обновление `package.json`

1. Установите `vite` (пакет `sass` уже есть в `devDependencies`, Vite подхватит его автоматически):

   ```powershell
   npm install -D vite
   ```

   При желании после проверки можно удалить старые dev-инструменты, которые заменит Vite:

   ```powershell
   npm uninstall concurrently cpx2 live-server
   ```

2. В `package.json`:
   - поменяйте `"type": "commonjs"` на `"type": "module"` (чтобы использовать ESM-синтаксис в `vite.config.js`);
   - обновите `scripts`:

   ```json
   {
     "type": "module",
     "scripts": {
       "dev": "vite",
       "build": "vite build",
       "preview": "vite preview",
       "lint:js": "eslint src/",
       "lint:scss": "stylelint \"src/scss/**/*.scss\"",
       "lint": "npm run lint:js && npm run lint:scss",
       "lint:fix": "npm run lint:js -- --fix && npm run lint:scss -- --fix"
     }
   }
   ```

---

## Шаг 2. Переменные окружения (`.env`)

1. В корне проекта создайте `.env`:

   ```env
   VITE_API_URL=http://localhost:5000/api
   ```

2. Создайте `.env.example` (его коммитим в Git как шаблон):

   ```env
   VITE_API_URL=http://localhost:5000/api
   ```

3. Добавьте `.env` и локальные переопределения в `.gitignore`:

   ```gitignore
   node_modules
   package-lock.json
   dist/
   .vercel
   .env
   .env.local
   .env.*.local
   ```

> **Важно:** Vite передаёт в клиентский код только переменные с префиксом `VITE_`. Они доступны через `import.meta.env.VITE_API_URL`.

---

## Шаг 3. Конфигурация MPA в `vite.config.js`

Создайте `vite.config.js` в корне проекта:

```js
import { defineConfig } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: path.resolve(__dirname, 'src'),
  envDir: __dirname,
  publicDir: path.resolve(__dirname, 'src/public'),
  build: {
    outDir: path.resolve(__dirname, 'dist'),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, 'src/index.html'),
        about: path.resolve(__dirname, 'src/html/about.html'),
        admin: path.resolve(__dirname, 'src/html/admin.html'),
        cart: path.resolve(__dirname, 'src/html/cart.html'),
        catalog: path.resolve(__dirname, 'src/html/catalog.html'),
        contact: path.resolve(__dirname, 'src/html/contact.html'),
        product: path.resolve(__dirname, 'src/html/product.html'),
      },
    },
  },
  server: {
    port: 5173,
    open: true,
  },
});
```

> **Важно:** когда задан `root: 'src'`, Vite по умолчанию ищет `.env` внутри `src/`, а не в корне. Строка `envDir: __dirname` решает эту проблему.

> Убедитесь, что на бэкенде в CORS разрешён origin `http://localhost:5173` (с `credentials: true`).

---

## Шаг 4. Обновление HTML, SCSS, `partials` и `assets`

### 4.1. Подключение SCSS напрямую

Замените `<link rel="stylesheet" href=".../css/main.css">` на исходный SCSS — Vite скомпилирует его сам и добавит HMR:

- в `src/index.html`:
  ```html
  <link rel="stylesheet" href="./scss/main.scss">
  ```
- во всех 6 файлах `src/html/*.html` (`about`, `admin`, `cart`, `catalog`, `contact`, `product`):
  ```html
  <link rel="stylesheet" href="../scss/main.scss">
  ```

Пути `url("../assets/...")` в `src/scss/components/_buttons.scss` и `src/scss/layouts/footer.scss` уже указаны относительно `src/scss/main.scss` -> `src/assets/...`, поэтому при сборке Vite подхватит их корректно.

### 4.2. Статика `src/assets/`

В проекте пути к картинкам/иконкам используются тремя способами:
- в JS-данных как строки (`'assets/images/...'`, например в `src/js/data/*.js`);
- как абсолютные пути `'/assets/icons/...'` (в `src/partials/header.html`, `src/html/about.html`, `src/js/state/authManager.js`);
- как относительные пути `'../assets/...'` (в `src/html/*.html` и SCSS).

Чтобы динамические строковые пути из JS не пропали после `vite build`, выберите **один** вариант:

- **Вариант А (проще для текущего кода — без массовой правки путей):** оставить `src/assets/` на месте, установить `npm install -D vite-plugin-static-copy` и добавить в `vite.config.js`:

  ```js
  import { viteStaticCopy } from 'vite-plugin-static-copy';

  // внутри defineConfig({ ... })
  plugins: [
    viteStaticCopy({
      targets: [
        { src: 'assets/**/*', dest: 'assets' },
      ],
    }),
  ],
  ```

  Здесь `src` указан относительно `root` (т.е. `src/assets/**/*`), а `dest` — относительно `outDir` (т.е. `dist/assets`).

- **Вариант Б (канонический для Vite):** перенести `src/assets` -> `src/public/assets` и использовать везде абсолютные пути `/assets/...` (включая SCSS и `src/js/data/*.js`).

### 4.3. Partials (`header.html` и `footer.html`)

Сейчас `src/js/ui/layoutLoader.js` делает `fetch('/partials/header.html')`. В production-сборке `vite build` папка `src/partials/` не копируется в `dist/`, и запросы вернут 404.

Самое чистое решение — импортировать их как строки через Vite `?raw` (без лишних сетевых запросов):

```js
// src/js/ui/layoutLoader.js
import headerTemplate from '../../partials/header.html?raw';
import footerTemplate from '../../partials/footer.html?raw';

export async function loadLayout({
  headerSelector = '#site-header',
  footerSelector = '#site-footer',
} = {}) {
  const headerTarget = document.querySelector(headerSelector);
  const footerTarget = document.querySelector(footerSelector);

  if (headerTarget) headerTarget.innerHTML = headerTemplate;
  if (footerTarget) footerTarget.innerHTML = footerTemplate;
}
```

*(Альтернатива — перенести `src/partials/` в `src/public/partials/`, тогда `fetch('/partials/...')` продолжит работать и в `dist/`.)*

### 4.4. Проверка ссылок между страницами

Ссылки вида `/html/catalog.html`, `/html/about.html`, `/html/cart.html`, `/html/admin.html`, `/html/contact.html` и `/html/product.html?...` полностью совпадают со структурой `rollupOptions.input` (`src/index.html` -> `dist/index.html`, `src/html/*.html` -> `dist/html/*.html`). Править их не требуется.

### 4.5. Очистка скомпилированного CSS (по желанию)

После проверки сборки папку `src/css/` (`main.css`, `main.css.map`) можно удалить из репозитория и убрать `src/css/**` из `eslint.config.mjs`.

---

## Шаг 5. Создание `src/js/api/httpClient.js`

Чтобы не было циклической зависимости между `httpClient.js` и `src/js/state/authManager.js` (который управляет модалкой и DOM-шапкой), выносим в `httpClient.js`:
- базовый URL из `import.meta.env.VITE_API_URL`;
- работу с токенами в `localStorage` / `sessionStorage`;
- `refreshAccessToken()` (с single-flight `refreshPromise`);
- интерцептор `authFetch` (с поддержкой относительных эндпоинтов, `FormData`, автоматического `Bearer`-заголовка и повтора запроса после `401`);
- коллбэк `setUnauthorizedHandler(handler)` для уведомления UI о протухшей сессии;
- общий `parseJsonResponse(response)` вместо дублирования `handleResponse` в разных API-файлах.

Создайте `src/js/api/httpClient.js`:

```js
const RAW_API_URL = import.meta.env.VITE_API_URL || '';
export const API_BASE_URL = RAW_API_URL.replace(/\/+$/, '');

if (!API_BASE_URL) {
  console.warn('VITE_API_URL is not defined. Check your .env file.');
}

export const TOKEN_KEY = 'auth_token';
export const REFRESH_TOKEN_KEY = 'auth_refresh_token';
export const USER_KEY = 'auth_user';

let refreshPromise = null;
let onUnauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  onUnauthorizedHandler = typeof handler === 'function' ? handler : null;
}

export function resolveApiUrl(endpoint) {
  if (/^https?:\/\//i.test(endpoint)) {
    return endpoint;
  }

  const normalizedPath = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

export function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
}

export function getRefreshToken() {
  return (
    localStorage.getItem(REFRESH_TOKEN_KEY) ||
    sessionStorage.getItem(REFRESH_TOKEN_KEY)
  );
}

function getTokenStorage() {
  if (localStorage.getItem(TOKEN_KEY) || localStorage.getItem(REFRESH_TOKEN_KEY)) {
    return localStorage;
  }
  if (sessionStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(REFRESH_TOKEN_KEY)) {
    return sessionStorage;
  }
  return null;
}

export function updateStoredTokens({ accessToken, token, refreshToken }) {
  const storage = getTokenStorage() || sessionStorage;
  const nextAccessToken = accessToken || token;

  if (nextAccessToken) {
    storage.setItem(TOKEN_KEY, nextAccessToken);
  }
  if (refreshToken) {
    storage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  }
}

export function clearAuthStorage() {
  [localStorage, sessionStorage].forEach((storage) => {
    storage.removeItem(TOKEN_KEY);
    storage.removeItem(REFRESH_TOKEN_KEY);
    storage.removeItem(USER_KEY);
  });
}

export async function parseJsonResponse(response) {
  const rawText = await response.text();
  let json = null;

  if (rawText) {
    try {
      json = JSON.parse(rawText);
    } catch {
      json = null;
    }
  }

  if (!response.ok) {
    const message =
      json?.message || json?.error || `HTTP error ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.payload = json;
    throw error;
  }

  return json ?? {};
}

export async function refreshAccessToken() {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    const refreshToken = getRefreshToken();

    try {
      const response = await fetch(resolveApiUrl('/auth/refresh'), {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json; charset=UTF-8',
        },
        body: JSON.stringify(refreshToken ? { refreshToken } : {}),
      });

      if (response.status === 401 || response.status === 403) {
        return { token: null, unauthorized: true };
      }

      if (!response.ok) {
        return { token: null, unauthorized: false };
      }

      const json = await parseJsonResponse(response);
      const payload = json?.data ?? json ?? {};
      const nextAccessToken = payload.accessToken || payload.token || null;
      const nextRefreshToken = payload.refreshToken || null;

      if (!nextAccessToken) {
        return { token: null, unauthorized: false };
      }

      updateStoredTokens({
        accessToken: nextAccessToken,
        refreshToken: nextRefreshToken,
      });

      return { token: nextAccessToken, unauthorized: false };
    } catch {
      return { token: null, unauthorized: false };
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

function buildHeaders(rawHeaders, token, body) {
  const headers = new Headers(rawHeaders || {});

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  // Не задаём Content-Type вручную для FormData — браузер сам добавит boundary
  if (body instanceof FormData) {
    headers.delete('Content-Type');
  }

  return headers;
}

export async function apiFetch(endpoint, options = {}) {
  const url = resolveApiUrl(endpoint);
  const headers = buildHeaders(options.headers, null, options.body);

  return fetch(url, {
    ...options,
    credentials: options.credentials ?? 'include',
    headers,
  });
}

export async function authFetch(
  endpoint,
  options = {},
  { retryOnAuth = true } = {}
) {
  const url = resolveApiUrl(endpoint);
  const token = getAuthToken();

  const response = await fetch(url, {
    ...options,
    credentials: options.credentials ?? 'include',
    headers: buildHeaders(options.headers, token, options.body),
  });

  if (response.status !== 401 || !retryOnAuth) {
    return response;
  }

  const refreshed = await refreshAccessToken();

  if (!refreshed.token) {
    if (refreshed.unauthorized) {
      clearAuthStorage();
      await onUnauthorizedHandler?.();
    }
    return response;
  }

  return fetch(url, {
    ...options,
    credentials: options.credentials ?? 'include',
    headers: buildHeaders(options.headers, refreshed.token, options.body),
  });
}

export async function requestJson(
  endpoint,
  options = {},
  { auth = false, retryOnAuth = true } = {}
) {
  const response = auth
    ? await authFetch(endpoint, options, { retryOnAuth })
    : await apiFetch(endpoint, options);

  const json = await parseJsonResponse(response);
  return json?.data ?? json;
}
```

---

## Шаг 6. Перевод существующих файлов на `httpClient.js`

### 6.1. `src/js/state/authManager.js`

1. Удалите константы `API_AUTH_URL`, `TOKEN_KEY`, `REFRESH_TOKEN_KEY`, `USER_KEY`, а также реализации `refreshPromise`, `getTokenStorage`, `updateStoredTokens`, `refreshAccessToken` и `authFetch`.
2. Импортируйте и реэкспортируйте нужные функции (чтобы не ломать импорты в `src/js/pages/cart.js`):

   ```js
   import {
     TOKEN_KEY,
     REFRESH_TOKEN_KEY,
     USER_KEY,
     getAuthToken,
     getRefreshToken,
     clearAuthStorage,
     apiFetch,
     parseJsonResponse,
     setUnauthorizedHandler,
     refreshAccessToken,
     authFetch,
   } from '../api/httpClient.js';

   export { getAuthToken, getRefreshToken, refreshAccessToken, authFetch };
   ```

3. Внутри `initAuth()` зарегистрируйте обработчик выхода при невалидном refresh-токене:

   ```js
   setUnauthorizedHandler(() => {
     updateHeaderAuthUI(null);
   });
   ```

4. Замените прямые `fetch` и ручную очистку storage:
   - в `logoutUser()`:
     ```js
     await apiFetch('/auth/logout', {
       method: 'POST',
       headers: token ? { Authorization: `Bearer ${token}` } : {},
     });
     // ...
     clearAuthStorage();
     ```
   - в `saveSession()`: используйте `clearAuthStorage()`;
   - в `postJson(endpoint, body)`: используйте `apiFetch` и `parseJsonResponse`:
     ```js
     async function postJson(endpoint, body) {
       const response = await apiFetch(endpoint, {
         method: 'POST',
         headers: {
           'Content-Type': 'application/json; charset=UTF-8',
         },
         body: JSON.stringify(body),
       });

       return parseJsonResponse(response);
     }
     ```
   - вызовы: `postJson('/auth/register', ...)` и `postJson('/auth/login', ...)`.

### 6.2. `src/js/api/productsService.js`

1. Импортируйте `apiFetch` и `parseJsonResponse` из `./httpClient.js`.
2. Удалите `const API_URL = 'http://localhost:5000/api/suitcases';`.
3. В `fetchModelsFromApi(signal)`:

   ```js
   async function fetchModelsFromApi(signal) {
     const response = await apiFetch('/suitcases', signal ? { signal } : undefined);
     const dataJson = await parseJsonResponse(response);
     return Array.isArray(dataJson?.data) ? dataJson.data : [];
   }
   ```

### 6.3. `src/js/api/adminCatalogApi.js`

1. Замените импорт из `../state/authManager.js` на:

   ```js
   import { authFetch, parseJsonResponse } from './httpClient.js';
   ```

2. Удалите `const API_URL = 'http://localhost:5000/api/suitcases';`, дублирующий `getAuthHeaders` (заголовок `Authorization` теперь всегда ставит `authFetch`) и локальный `handleResponse`.
3. Замените URL на относительные пути (`'/suitcases'`, `'/suitcases/' + modelId`, `'/suitcases/' + model.id + '/variants'` и т.д.) и разбирайте ответ через `parseJsonResponse`:

   ```js
   const json = await parseJsonResponse(response);
   const data = json?.data ?? json;
   invalidateCatalogCache();
   return data;
   ```

   *(Либо сразу используйте `requestJson(endpoint, options, { auth: true })`.)*

### 6.4. `src/js/api/orderApi.js`

Замените содержимое на вызовы `requestJson` (удалив `API_URL` и локальный `handleResponse`):

```js
import { requestJson } from './httpClient.js';

export async function createOrder(newOrderData) {
  return requestJson(
    '/orders',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newOrderData),
    },
    { auth: true }
  );
}

export async function fetchMyOrders() {
  return requestJson('/orders/my', {}, { auth: true });
}

export async function fetchOrderById(orderId) {
  return requestJson(`/orders/${orderId}`, {}, { auth: true });
}

export async function updateOrder(orderId, updateData) {
  return requestJson(
    `/orders/${orderId}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updateData),
    },
    { auth: true }
  );
}

export async function cancelOrder(orderId) {
  return requestJson(`/orders/${orderId}/cancel`, { method: 'PATCH' }, { auth: true });
}
```

### 6.5. `src/js/state/reviewsManager.js`

1. Замените импорт `authFetch` и `API_BASE_URL`:

   ```js
   import { apiFetch, authFetch, parseJsonResponse } from '../api/httpClient.js';
   ```

2. Обновите функции:

   ```js
   export async function fetchSuitcaseReviews(suitcaseId) {
     const response = await apiFetch(
       `/reviews/suitcase/${encodeURIComponent(suitcaseId)}`
     );
     const json = await parseJsonResponse(response);
     return json.data || { stats: { averageRating: 0, totalReviews: 0 }, reviews: [] };
   }

   export async function createSuitcaseReview(payload) {
     const response = await authFetch('/reviews', {
       method: 'POST',
       headers: { 'Content-Type': 'application/json' },
       body: JSON.stringify(payload),
     });
     const json = await parseJsonResponse(response);
     return json.data;
   }

   export async function createReviewReply(parentReviewId, payload) {
     const response = await authFetch(
       `/reviews/${encodeURIComponent(parentReviewId)}/replies`,
       {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify(payload),
       }
     );
     const json = await parseJsonResponse(response);
     return json.data;
   }
   ```

> **Примечание:** в `src/js/pages/contact.js` используется внешний тестовый endpoint `https://jsonplaceholder.typicode.com/posts` — его переносить на `VITE_API_URL` не нужно (только если появится реальный `/api/contact` на бэкенде).

---

## Шаг 7. Проверка после миграции

1. Убедитесь, что в `src/` больше нет захардкоженного `localhost:5000`:

   ```powershell
   Get-ChildItem -Path src -Recurse -Include *.js,*.html | Select-String "localhost:5000"
   ```

2. Запустите dev-сервер:

   ```powershell
   npm run dev
   ```

   Проверьте все 7 страниц:
   - `/`
   - `/html/catalog.html`
   - `/html/product.html`
   - `/html/cart.html`
   - `/html/about.html`
   - `/html/contact.html`
   - `/html/admin.html`

3. В DevTools -> **Network** проверьте:
   - запросы идут на `http://localhost:5000/api/...` из `.env`;
   - на защищённых запросах присутствует заголовок `Authorization: Bearer ...` и `credentials: include`;
   - при `401` выполняется один запрос `POST /api/auth/refresh` (даже если упали несколько запросов параллельно), после чего исходный запрос повторяется;
   - при `401`/`403` от `/refresh` чистятся токены и шапка переключается на гостевое состояние.

4. Проверьте production-сборку и линтеры:

   ```powershell
   npm run build
   npm run preview
   npm run lint
   ```

   Убедитесь, что в `dist/` созданы `index.html`, `dist/html/*.html` и `dist/assets/...`, и на превью загружаются все картинки, стили, шрифты и `header`/`footer`.
