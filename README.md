# Luminarum · Sanación energética

Extensión de [luminarum.co](https://luminarum.co/) para registrar casos de personas y acompañarlos en comunidad con sanación energética. Usa la misma identidad visual que el sitio principal: paleta morada, tipografías Cinzel + Montserrat, runas y círculo mágico.

## Apartados (cajas en la página principal)

| # | Apartado | Ruta | Acceso |
|---|----------|------|--------|
| I | El proceso de sanación: video explicativo, pasos y sonidos de apoyo | `/proceso` | Público |
| II | Cargar un caso, con autorización obligatoria | `/casos/nuevo` | Con sesión |
| III | Casos de la comunidad: 5 a la vez, al azar o los más recientes, para guardar y seguir | `/comunidad` | Con sesión |
| IV | Mis casos: los cargados (editar/eliminar) y los que sigo (solo lectura) | `/mis-casos` | Con sesión |
| V | Testimonios: el usuario los envía y el administrador los aprueba | `/testimonios` | Con sesión |
| — | Administración: moderar testimonios, gestionar videos y roles | `/admin` | Solo administradores |

Los testimonios aprobados aparecen en la página principal.

## Privacidad y anonimización

- **El nombre completo se guarda cifrado** (AES-256-GCM) y solo lo ve quien cargó el caso. Ni siquiera los administradores lo ven.
- La comunidad ve **iniciales, edad, género y país**, y nunca quién cargó el caso. A cada caso se le asigna un código, por ejemplo `LUM-7F3K2Q`.
- Los correos, teléfonos y números de documento (9 dígitos o más) y los enlaces que aparezcan en los textos libres **se ocultan automáticamente** en la vista de la comunidad.
- Cada caso guarda la fecha y la versión del consentimiento aceptado.
- El texto de `/privacidad` es una **base de referencia**: debe revisarlo un asesor legal (Ley 1581 de 2012 en Colombia).

## Puesta en marcha

Requiere **Node.js 22.13 o superior** (usa el SQLite integrado de Node, sin dependencias nativas).

```bash
npm install
cp .env.example .env        # completa SESSION_SECRET y DATA_KEY
npm run create-admin -- tu@correo.com "Tu nombre" unaContraseñaSegura
npm run dev                 # http://localhost:3000
```

Para probar con datos ficticios: `npm run seed-demo`. Crea los usuarios `admin@demo.local`, `ana@demo.local` y `luis@demo.local`, todos con la contraseña `luminarum123`.

### Producción

- Define `NODE_ENV=production`, `SESSION_SECRET` y `DATA_KEY`. El servidor no arranca sin ellos.
- **Respalda `DATA_KEY`**: si se pierde, los nombres cifrados no se pueden recuperar.
- Respalda periódicamente `data/luminarum.db`.
- Sirve el sitio detrás de HTTPS, por ejemplo en un subdominio como `sanacion.luminarum.co`. La cookie de sesión es `secure` en producción.
- Con `ALLOW_REGISTRATION=false` se cierra el registro público.

## Personalizar contenidos

- **Videos**: desde `/admin/videos`, pegando un enlace de YouTube. Hay un video principal y varios de apoyo.
- **Pasos del proceso y textos**: en `src/views/proceso.ejs` y `src/views/home.ejs`.
- **Campos del formulario de casos**: en `src/cases.js` (validación), `src/views/case-form.ejs` (formulario) y `src/db.js` (columnas).
- **Estilos**: en `public/css/styles.css`. Las variables de color están en `:root`.

## Estructura

```
src/
  server.js        Express, seguridad (Helmet, CSP), sesiones
  db.js            Esquema SQLite
  security.js      Cifrado, anonimización, CSRF
  auth.js          Sesión, roles, mensajes
  cases.js         Validación del formulario de casos
  routes/          home, auth, proceso, casos, comunidad, mis-casos, testimonios, admin
  views/           Plantillas EJS
public/            CSS, JS y favicon
scripts/           create-admin, seed-demo
```
