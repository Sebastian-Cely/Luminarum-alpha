# Luminarum · Acompañamiento Energético

Extensión de [luminarum.co](https://luminarum.co/) para compartir casos de personas y acompañarlos energéticamente en comunidad: *«Un espacio mágico donde direccionamos conscientemente la energía y la transformamos en intención»*. Usa la misma identidad visual que el sitio principal (paleta morada, Cinzel + Montserrat), el logo oficial en `public/img/` y runas del Futhark antiguo como iconografía (fuente Noto Sans Runic).

## Apartados (cajas en la página principal)

| # | Apartado | Ruta | Acceso |
|---|----------|------|--------|
| I | Proceso energético: video explicativo, procedimiento en 5 pasos, tiempo de acompañamiento y sonido para entrar en estado Alfa | `/proceso` | Público |
| II | Cargar un caso, con autorización obligatoria | `/casos/nuevo` | Con sesión |
| III | Casos de la comunidad («¿Qué caso vas a acompañar hoy?»): 5 a la vez, al azar o los más recientes, para guardar y acompañar | `/comunidad` | Con sesión |
| IV | Mis casos: los cargados (editar/eliminar) y los casos en seguimiento (solo lectura, con contador de días) | `/mis-casos` | Con sesión |
| V | Testimonios: el usuario los envía y el administrador los aprueba | `/testimonios` | Con sesión |
| — | Administración: casos con datos completos (ver, editar, eliminar), testimonios, videos y roles | `/admin` | Solo administradores |

Los testimonios aprobados aparecen en la página principal.

## Privacidad y anonimización

- El formulario pide **Nombres** (obligatorio) y **Apellidos** (opcional). Se guardan **cifrados** (AES-256-GCM) y solo los ven quien cargó el caso y los administradores.
- La comunidad ve un **nombre de referencia** (primer nombre + primer apellido: «María Antonia» + «Rodríguez Pérez» → «María Rodríguez»; respeta partículas como «de la Cruz»), edad, género, país y la información del caso, y nunca quién lo cargó. La regla está en `referenceName()` de `src/anonymize.js` (y su copia para la vista previa en `public/js/app.js`).
- A cada caso se le asigna un **código de referencia**, por ejemplo `LUM-7F3K2Q`, que se muestra a la derecha de cada tarjeta. Sirve para identificar el caso sin usar el nombre (en los mensajes del sistema y al hablar de él con el equipo).
- **Seguimiento:** al guardar un caso se registra la fecha en la base de datos; «Casos en seguimiento» muestra el día de acompañamiento (mínimo 3, recomendado 7, sin máximo). Persiste aunque el usuario cierre sesión.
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
| Visitante (sin cuenta) | — | Página principal, testimonios aprobados, **Proceso energético**, **Tratamiento de datos** y el formulario de registro (**Crea una aquí**). |
| Administrador | `admin@demo.local` | Todo lo anterior y el panel **Admin**: ver, editar y eliminar cualquier caso con sus datos completos, aprobar o rechazar testimonios, gestionar los videos del proceso y cambiar los roles de los usuarios. |
| Usuaria con casos | `ana@demo.local` | Tiene 4 casos cargados, acompaña un caso de Luis (día 9) y tiene un testimonio ya aprobado. Sirve para revisar **Mis casos** (editar y eliminar, con el nombre completo visible), **Cargar caso** y **Comunidad**. |
| Usuario con testimonio pendiente | `luis@demo.local` | Tiene 3 casos cargados y un testimonio pendiente de aprobación. Acompaña 2 casos de Ana (días 2 y 5) para ver el contador. Sirve para ver los casos de otras personas con nombre de referencia, guardar casos y enviar testimonios. |

**Sugerencia de recorrido:** entra como Luis, guarda un caso de Ana desde **Comunidad** (botón «Guardar este caso») y confirma que aparece en **Mis casos → Casos en seguimiento**, con el nombre de referencia y el contador de días. Luego sal, entra como administrador y aprueba el testimonio de Luis en **Admin** para verlo en la página principal.

Al empezar, **Proceso energético** no tiene videos: el administrador puede agregar el video explicativo y el sonido para entrar en estado Alfa en **Admin → Videos** pegando un enlace de YouTube. Los videos se cargan solo al hacer clic, para no afectar la velocidad de la página.

### Cómo se publica

Cada push a `main` ejecuta [el flujo de GitHub Actions](.github/workflows/ci.yml): prueba el servidor con Node 22 y 24, genera la demo con `npm run build:pages` y la publica en GitHub Pages.

La demo se arma con [scripts/build-pages.js](scripts/build-pages.js): precompila las plantillas de `src/views`, reutiliza la validación y la anonimización del servidor (`src/cases.js`, `src/anonymize.js`) y los datos de [scripts/demo-data.js](scripts/demo-data.js). [demo/demo.js](demo/demo.js) reproduce en el navegador las rutas de `src/routes`; si cambias una ruta del servidor, actualiza también su equivalente en ese archivo.

Para probarla en tu computador: `npm run build:pages` y abre `dist/` con cualquier servidor estático, por ejemplo `npx serve dist`.

### Modo demo en el servidor real (`DEMO_MODE`)

Para que el cliente valide en un servidor real (en tu computador o en un servidor de pruebas), activa el modo demo. Muestra lo mismo que la demo en línea: la barra «Prototipo de demostración» con **Reiniciar demo** y los botones de **Cuentas de prueba** en **Ingresar**.

```bash
npm install
cp .env.example .env        # y cambia DEMO_MODE=false por DEMO_MODE=true
npm run seed-demo           # crea (o vuelve a crear) las cuentas, casos, seguimientos y testimonios de prueba
npm run dev                 # abre http://localhost:3000
```

- `npm run seed-demo` y **Reiniciar demo** borran y vuelven a crear **solo** las cuentas `@demo.local` y sus datos. Las demás cuentas y los videos no se tocan. Se pueden ejecutar varias veces sin duplicar nada.
- Con `DEMO_MODE=false` (o sin la variable) no aparece nada de esto, aunque las cuentas de prueba existan en la base de datos.
- El servidor **no arranca** si `DEMO_MODE=true` y `NODE_ENV=production`, y `npm run seed-demo` se niega a correr en producción.
- La barra y los botones son las mismas plantillas (`src/views/partials/demo-bar.ejs` y `demo-accounts.ejs`) en el servidor y en la demo en línea.

### Producción

- Define `NODE_ENV=production`, `SESSION_SECRET` y `DATA_KEY`. El servidor no arranca sin ellos.
- **Respalda `DATA_KEY`**: si se pierde, los nombres cifrados no se pueden recuperar.
- Respalda periódicamente `data/luminarum.db`.
- Sirve el sitio detrás de HTTPS, por ejemplo en un subdominio como `acompanamiento.luminarum.co`. La cookie de sesión es `secure` en producción.
- Con `ALLOW_REGISTRATION=false` se cierra el registro público.
- Para la versión 1, deja `DEMO_MODE=false` y no ejecutes `npm run seed-demo`.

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
  anonymize.js     Nombre de referencia y ocultamiento de datos (compartido con la demo)
  case-store.js    Guardar y leer casos (cifra nombres y apellidos)
  demo-mode.js     Modo demo (DEMO_MODE) y reinicio de los datos de prueba
  auth.js          Sesión, roles, mensajes
  cases.js         Validación del formulario de casos y días de acompañamiento (compartido con la demo)
  routes/          home, auth, proceso, casos, comunidad, mis-casos, testimonios, admin
  views/           Plantillas EJS
public/            CSS, JS, logo y favicon (img/)
scripts/           create-admin, seed-demo, demo-data, build-pages
demo/              Demo estática para GitHub Pages
```
