# Polirubro Rocio - Catalogo online + Admin

App React + Vite + TypeScript para catalogo online sin carrito. La landing muestra productos y deriva consultas a WhatsApp. El panel admin usa Supabase Auth y guarda productos, categorias, movimientos y datos del negocio en Supabase.

## Variables de entorno

Crear un archivo `.env` en la raiz del proyecto:

```bash
VITE_SUPABASE_URL=https://jwbyhnecsqndewzcajue.supabase.co
VITE_SUPABASE_ANON_KEY=TU_ANON_O_PUBLISHABLE_KEY
```

Importante:

- `VITE_SUPABASE_URL` debe ser solo la URL base del proyecto.
- Correcto: `https://jwbyhnecsqndewzcajue.supabase.co`
- Incorrecto: `https://jwbyhnecsqndewzcajue.supabase.co/rest/v1`
- Incorrecto: `https://jwbyhnecsqndewzcajue.supabase.co/auth/v1`
- No usar `service_role` en frontend.
- El anon/publishable key esta en `Supabase > Project Settings > API`.

Despues de cambiar `.env`, reiniciar el servidor de Vite.

## Crear Supabase

1. Entrar a Supabase y abrir el proyecto.
2. Ir a `SQL Editor`.
3. Ejecutar completo [supabase/schema.sql](./supabase/schema.sql).
   - Ese script crea/configura el bucket publico de Storage `product-images`.
   - Si al subir imagenes aparece `Bucket not found`, volver a ejecutar el bloque de Storage del schema o crear manualmente un bucket llamado exactamente `product-images`.
4. Ir a `Authentication > Users`.
5. Crear el usuario admin con email y contrasena.
6. Marcar ese usuario como admin en `SQL Editor`:

```sql
update public.profiles
set role = 'admin'
where email = 'polirubroginiro@gmail.com';
```

7. Entrar al panel desde `/login`.

Las politicas RLS permiten:

- Lectura publica de categorias.
- Lectura publica de productos visibles.
- Lectura publica de configuracion del negocio.
- Gestion completa de productos, categorias, configuracion y movimientos solo para usuarios autenticados con rol `admin`.
- La landing no muestra accesos al panel admin. El login existe solo en `/login`.

## Instalacion local

```bash
yarn install
yarn dev
```

Tambien puede usarse npm:

```bash
npm install
npm run dev
```

Abrir:

```bash
http://localhost:5173
```

Panel admin:

```bash
http://localhost:5173/login
```

## Build

```bash
yarn build
```

o:

```bash
npm run build
```

## Deploy en Vercel

1. Subir el proyecto a GitHub.
2. Importar el repo en Vercel.
3. Cargar variables de entorno:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Build command: `yarn build` o `npm run build`.
5. Output directory: `dist`.
6. Deploy.

El archivo [vercel.json](./vercel.json) mantiene funcionando React Router al recargar rutas como `/login` y `/admin`.
