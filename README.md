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

## Demo en línea (revisión de contenido)

**👉 https://sebastian-cely.github.io/Luminarum-alpha/**

Es un prototipo para validar la experiencia de usuario y las funcionalidades. Usa las mismas pantallas, textos, estilos y reglas que la plataforma real, pero funciona completo en el navegador:

- Los datos son **ficticios** y se guardan **solo en el navegador de quien la usa** (no hay servidor ni base de datos compartida). Dos personas no ven los cambios de la otra.
- La barra superior tiene el botón **Reiniciar demo** para volver a los datos iniciales.
- En **Ingresar** aparecen botones para entrar con un clic con cada cuenta de prueba.

### Credenciales de prueba

Todas las cuentas usan la contraseña **`luminarum123`**.

| Perfil | Correo | Qué revisar |
|--------|--------|-------------|
| Visitante (sin cuenta) | — | Página principal, testimonios aprobados, **El proceso de sanación**, **Tratamiento de datos** y el formulario de registro (**Crea una aquí**). |
| Administrador | `admin@demo.local` | Todo lo anterior y el panel **Admin**: aprobar o rechazar testimonios, gestionar los videos del proceso y cambiar los roles de los usuarios. |
| Usuaria con casos | `ana@demo.local` | Tiene 4 casos cargados y un testimonio ya aprobado. Sirve para revisar **Mis casos** (editar y eliminar, con el nombre completo visible), **Cargar caso** y **Comunidad**. |
| Usuario con testimonio pendiente | `luis@demo.local` | Tiene 3 casos cargados y un testimonio pendiente de aprobación. Sirve para ver cómo se ven los casos de otras personas (solo iniciales), seguir casos y enviar testimonios. |

**Sugerencia de recorrido:** entra como Luis, guarda un caso de Ana desde **Comunidad** (botón «Guardar en mi perfil») y confirma que aparece en **Mis casos → En seguimiento**, sin el nombre completo. Luego sal, entra como administrador y aprueba el testimonio de Luis en **Admin** para verlo en la página principal.

Al empezar, **El proceso de sanación** no tiene videos: el administrador puede agregar uno en **Admin → Videos** pegando un enlace de YouTube.

### Cómo se publica

Cada push a `main` ejecuta [el flujo de GitHub Actions](.github/workflows/ci.yml): prueba el servidor con Node 22 y 24, genera la demo con `npm run build:pages` y la publica en GitHub Pages.

La demo se arma con [scripts/build-pages.js](scripts/build-pages.js): precompila las plantillas de `src/views`, reutiliza la validación y la anonimización del servidor (`src/cases.js`, `src/anonymize.js`) y los datos de [scripts/demo-data.js](scripts/demo-data.js). [demo/demo.js](demo/demo.js) reproduce en el navegador las rutas de `src/routes`; si cambias una ruta del servidor, actualiza también su equivalente en ese archivo.

Para probarla en tu computador: `npm run build:pages` y abre `dist/` con cualquier servidor estático, por ejemplo `npx serve dist`.

### Las mismas cuentas en tu computador (servidor real)

```bash
npm install
cp .env.example .env
npm run seed-demo           # crea los usuarios, casos y testimonios de prueba
npm run dev                 # abre http://localhost:3000 e inicia sesión en /ingresar
```

> En el servidor real estas cuentas existen **solo** si ejecutas `npm run seed-demo`, que se niega a correr con `NODE_ENV=production`. Para volver a empezar, borra la carpeta `data/` y ejecútalo de nuevo.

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
  security.js      Cifrado y CSRF
  anonymize.js     Iniciales y ocultamiento de datos (compartido con la demo)
  auth.js          Sesión, roles, mensajes
  cases.js         Validación del formulario de casos
  routes/          home, auth, proceso, casos, comunidad, mis-casos, testimonios, admin
  views/           Plantillas EJS
public/            CSS, JS y favicon
scripts/           create-admin, seed-demo, demo-data, build-pages
demo/              Demo estática para GitHub Pages
```
