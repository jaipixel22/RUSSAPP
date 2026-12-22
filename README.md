# RUSSAPP 🏐

App de gestión para entrenadores de voleibol: controla a tus atletas, sus mensualidades y quién paga o debe, con recordatorios automáticos.

## Qué hace

- **Atletas**: altas, edición y baja con nombre, teléfono (WhatsApp), fecha de nacimiento elegida en calendario (con edad calculada), categoría/equipo (U-9 a U-19: se elige sola según la fecha de nacimiento), sede, mensualidad y vencimiento. Al crear una atleta se elige si debe o ya pagó: la app no asume que pagó.
- **Formularios cómodos**: el botón de guardar queda fijo abajo y el teclado no tapa los campos; la hoja se adapta al tamaño de la pantalla.
- **Sedes**: apartados separados por sede (por defecto *Juan Pablo II* y *Palmar Nuevo*) con filtro y conteo por sede en la lista de atletas.
- **Mensualidades**: cada atleta tiene una fecha de vencimiento y la app muestra en palabras simples cuántos días le quedan o cuántos debe.
- **Pagos**: se elige la atleta, se cobra 1 mes (o varios) y la app muestra **hasta qué fecha queda al día** antes de guardar. Si ya venció, cuenta desde hoy; si sigue vigente, se suma a lo que tenía. Historial por atleta y por mes.
- **Moneda**: pesos colombianos (COP), mostrados como `$ 50.000`.
- **Avisos**: resumen de quiénes están por vencer o deben, con cobro rápido.
- **Notificaciones**: recordatorios locales para el entrenador (días antes, el día del vencimiento y un día después).
- **WhatsApp**: mensaje prellenado para recordarle el pago a la atleta.
- **Ajustes**: categorías y sedes editables, días de aviso, mensualidad sugerida, respaldo de datos (exportar/importar), sincronización entre teléfonos y borrado de datos.

Funciona sin conexión: los datos se guardan en el teléfono. Si quieres, puedes conectar dos o más teléfonos (entrenador y recepción) a un pequeño servidor de sincronización para que todos vean los mismos atletas, pagos y deudas en segundos.

## Desarrollo

Requiere Node 22 o superior (Expo SDK 58 no soporta versiones anteriores).

```bash
npm install
npm start
```

Abre el proyecto con Expo Go en el teléfono. La app funciona sin internet después de la primera carga.

Pruebas de la lógica (fechas, vencimientos, resumen, sincronización y servidor):

```bash
npm test
```

## Sincronización entre teléfonos

La app puede funcionar sola (cada teléfono con sus datos) o sincronizada entre varios teléfonos: el del entrenador anota un pago y el de recepción lo ve en segundos, y viceversa.

**En la app**: Ajustes → *Sincronización entre teléfonos*. Escribe la URL del servidor y un código de equipo (el mismo en todos los teléfonos). El botón *Compartir* manda esos datos al otro teléfono por WhatsApp.

**El servidor** está en `server/` y no tiene dependencias:

```bash
node server/server.js          # http://localhost:8787
```

Variables opcionales: `PORT` (por defecto `8787`) y `DATA_DIR` (por defecto `server/data`).

### Desplegarlo para usarlo desde cualquier lugar

La app guarda una copia completa en cada teléfono, así que el servidor es solo el punto de encuentro: si se reinicia vacío, el próximo teléfono que sincronice lo repuebla con todo el historial.

Con [Render](https://render.com) (plan gratuito) alcanza con conectar este repositorio y usar el `render.yaml` incluido, o crear un *Web Service* con:

- Start command: `node server/server.js`
- Health check: `/api/health`

Funciona igual en Railway, Fly.io o cualquier máquina con Node.

### Cómo se fusionan los datos

- Cada registro tiene `updatedAt`; gana el cambio más reciente y los empates se resuelven de forma determinista, para que los teléfonos converjan siempre.
- Las eliminaciones viajan como *tombstones* (`deleted: true`), así un teléfono desconectado no resucita atletas borradas.
- El código de equipo es compartido y actúa como contraseña: usa uno largo y no lo publiques. Conviene que los teléfonos tengan la hora en automático.

## Generar un APK

### Opción recomendada: EAS Build (en la nube)

```bash
npm install -g eas-cli
eas login
eas build:configure
eas build -p android --profile preview
```

El perfil `preview` de `eas.json` genera un **APK instalable**. Al terminar, EAS muestra un enlace de descarga.

Para un AAB de Play Store:

```bash
eas build -p android --profile production
```

### Opción local (requiere JDK 17 y Android SDK)

```bash
npx expo prebuild --platform android
cd android
./gradlew assembleDebug
```

El APK queda en `android/app/build/outputs/apk/debug/app-debug.apk`.

### APK automático con GitHub Actions

Cada cambio en `main` compila un APK con `.github/workflows/build-apk.yml`. La descarga está en la sección **Releases**:

```text
https://github.com/jaipixel22/RUSSAPP/releases/tag/apk-latest
```

El APK está firmado con la clave fija de RUSSAPP (guardada en los secrets del repositorio), así las actualizaciones se instalan encima de la versión anterior sin borrar los datos. Para publicar en Play Store hace falta un AAB firmado.

## Notificaciones

- Se programan notificaciones locales (sin servidores) al abrir o cambiar datos en la app.
- El teléfono debe dar permiso de notificaciones (se pide desde **Ajustes → Recordatorios**).
- En Expo Go los recordatorios pueden comportarse distinto que en un APK instalado.
- Un día después del vencimiento llega un aviso extra si la mensualidad no se renovó.

## Datos

- Los atletas y pagos se guardan en almacenamiento local del teléfono (y se replican en los demás teléfonos conectados al mismo servidor).
- **Respaldo**: en *Ajustes → Datos* puedes exportar todo como texto (para guardarlo o compartirlo) e importarlo en otro teléfono. Al importar no se borra nada: se agrega a lo que ya existe.
- El número de WhatsApp debe incluir el código de país (ej. `+57 300 1234567`).
- Al registrar un pago: si la mensualidad sigue vigente se extiende desde el vencimiento; si ya venció se extiende desde la fecha del pago (la pantalla de pago lo dice antes de cobrar).

## Estructura

```text
App.js                      navegación, pestañas y modales
src/store.js                estado global, persistencia y sincronización
src/notifications.js        recordatorios locales (expo-notifications)
src/utils.js                fechas, dinero y estados de mensualidad (probado con node --test)
src/components/             UI reutilizable, formularios y barra de pestañas
src/screens/                Inicio, Atletas, Detalle, Pagos y Ajustes
shared/syncCore.js          fusión de datos compartida entre la app y el servidor
server/                     servidor de sincronización (Node puro, sin dependencias)
tests/                      pruebas de la lógica pura y del servidor
```

## Stack

- Expo SDK 58 + React Native
- AsyncStorage para los datos
- expo-notifications para los recordatorios
- Servidor de sincronización opcional: Node puro, sin dependencias
