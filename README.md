# SportX Chile — Frontend

Tienda en línea de artículos deportivos (DSY1104 Desarrollo Fullstack II, DuocUC), conectada a la API REST del backend.

Backend: https://github.com/theking-cc/sportx-chile-backend

## Tecnologías

React 19 · Vite 7 · React Router 7 · Bootstrap 5 · Jasmine/Karma · Playwright.

## Requisitos

- Node.js 22.12 o superior
- El backend corriendo (por defecto en http://localhost:8080)

## Ejecutar

```sh
npm install
npm run dev
```

Abre http://localhost:5173. Vite redirige `/api` al backend:

| Variable | Uso |
|---|---|
| `SPORTX_API_TARGET` | Dirección del backend para el proxy de Vite (por defecto `http://localhost:8080`) |
| `VITE_API_URL` | URL completa de la API si no se usa el proxy (por defecto `/api/v1`) |
| `VITE_GOOGLE_CLIENT_ID` | Opcional, en `.env.local`. Muestra el botón de inicio con Google |

Si el backend no responde, la tienda muestra datos locales de demostración y lo indica en pantalla.

## Integración con el backend

Todas las llamadas están en `src/services/api.js` (fetch a `/api/v1`). El token JWT del login se envía en el encabezado `Authorization: Bearer <token>`.

## Roles

- **Cliente:** catálogo, carrito, pago con Webpay, sus pedidos y su perfil.
- **Vendedor:** solo ve Productos y Pedidos (lista y detalle), sin opciones de edición.
- **Administrador:** panel completo de productos, usuarios, pedidos y consultas.

## Pruebas y build

```sh
npm test        # Jasmine/Karma (necesita Chrome)
npm run build   # build de producción en dist/
```
