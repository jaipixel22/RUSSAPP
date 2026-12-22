# RUSSAPP 🏐

App móvil para un entrenador de voleibol: lleva el control de sus atletas, sus mensualidades, quién paga y quién debe, con recordatorios automáticos. Funciona sola en un teléfono o sincronizada entre varios (entrenador y recepción).

Hecha con Expo SDK 58 + React Native y datos locales en el teléfono; el servidor de sincronización es opcional y sin dependencias.

## Qué hace

### Atletas
- Altas, edición y baja con nombre, teléfono (WhatsApp), fecha de nacimiento, categoría, sede, mensualidad y vencimiento.
- **Fecha de nacimiento con calendario táctil** (nada de escribir a mano): año → mes → día, con botón *Hoy* y opción de borrarla. La app calcula y muestra la edad.
- **Categorías U-9 a U-19 automáticas**: al elegir la fecha de nacimiento la categoría se elige sola según la edad (por ejemplo, 13 años → U-15). Si se escribe una categoría a mano, se respeta.
- **Dos sedes** (por defecto *Juan Pablo II* y *Palmar Nuevo*): la lista de atletas tiene un apartado por sede con su conteo, y el detalle muestra la sede como insignia.
- **Búsqueda y filtros** por nombre, sede y estado de pago.

### Mensualidades (concepto simple)
- Cada atleta tiene **«pagado hasta»** y **«próximo pago»**: la app dice en palabras simples hasta qué fecha está al día o cuántos días debe.
- Al registrar un pago se ve **hasta qué fecha queda al día antes de guardar**. Se puede cobrar 1 mes o varios.
- Al agregar una atleta **no se asume que ya pagó**: se elige explícitamente *Debe* o *Al día* (y si debe, desde cuándo).
- Historial de pagos por atleta y por mes, con total cobrado.

### Avisos y comunicación
- Resumen de quiénes están por vencer o deben, con cobro rápido desde Inicio.
- **Notificaciones locales** para el entrenador: días antes, el día del vencimiento y un día después si no renovó (configurables en Ajustes).
- **WhatsApp**: mensaje prellenado para recordarle el pago a la atleta.

### Ajustes
- Categorías y sedes editables (se sincronizan entre teléfonos).
- Días de aviso y mensualidad sugerida.
- **Moneda fija: pesos colombianos (COP)**, mostrados como `$ 50.000`.
- **Respaldo de datos**: exportar todo como texto e importarlo en otro teléfono (sin borrar lo existente).
- Sincronización entre teléfonos y borrado de datos.

## Instalar el APK

El APK de la última versión está en **Releases**:

https://github.com/jaipixel22/RUSSAPP/releases/tag/apk-latest

Descárgalo, pásalo al teléfono y permite la instalación desde origen desconocido. Está firmado con la clave fija de RUSSAPP, así que las actualizaciones se instalan encima sin desinstalar ni perder datos.

## Desarrollo

Requiere **Node 22 o superior** (Expo SDK 58 no soporta versiones anteriores).

```bash
npm install
npm start
```

Abre el proyecto con Expo Go en el teléfono (misma red Wi-Fi) o genera un APK como se explica abajo.

```bash
npm test   # 32 pruebas: fechas, dinero, vencimientos, fusión de datos y servidor
```

## Sincronización entre teléfonos (entrenador y recepción)

La app funciona sola, pero puede compartir los datos entre varios teléfonos: el entrenador anota un pago y recepción lo ve en segundos, y al revés.

**En cada teléfono**: Ajustes → *Sincronización entre teléfonos* → URL del servidor + código de equipo (el mismo en todos) → *Guardar y conectar*. El botón *Compartir* manda la configuración por WhatsApp al otro teléfono.

- Sincroniza cada 10 segundos y a los ~1,5 s de un cambio.
- Cada teléfono guarda una copia completa: si el servidor se reinicia vacío, el siguiente teléfono lo repuebla con todo el historial.
- El **código de equipo es la contraseña**: usa uno largo y no lo publiques. Conviene tener la hora en automático en los teléfonos.

### El servidor (`server/`)

Node puro, sin dependencias:

```bash
node server/server.js          # http://localhost:8787
```

Variables opcionales: `PORT` (por defecto `8787`) y `DATA_DIR` (por defecto `server/data`).

### Desplegarlo para usarlo desde cualquier lugar

Con [Render](https://render.com) (plan gratuito): **New → Blueprint**, conecta este repositorio y aplica el `render.yaml` incluido. Queda un servicio `russapp-sync` con su URL pública (por ejemplo `https://russapp-sync.onrender.com`), que es la que se pega en los teléfonos.

- El plan gratis **duerme el servidor tras ~15 min sin uso**: el primer contacto del día puede tardar hasta ~50 segundos en despertarlo; después va normal. La app reintenta cada 10 s, así que no se pierde ningún cambio.
- Para que esté siempre despierto hay que usar un plan pago o cualquier máquina 24/7 con Node.
- Funciona igual en Railway, Fly.io o cualquier máquina con Node.

### Cómo se fusionan los datos

- Cada registro tiene `updatedAt`; gana el cambio más reciente y los empates se resuelven de forma determinista, para que los teléfonos siempre converjan.
- Las eliminaciones viajan como *tombstones* (`deleted: true`), así un teléfono desconectado no resucita atletas borradas.

## Generar un APK

### APK automático con GitHub Actions (el que usa el proyecto)

Cada push a `main` compila el APK con `.github/workflows/build-apk.yml`: corre las pruebas, genera el proyecto Android, firma con la clave del repo y publica el APK en el release `apk-latest`.

La firma usa estos secretos del repositorio: `RUSSAPP_KEYSTORE_BASE64`, `RUSSAPP_STORE_PASSWORD`, `RUSSAPP_KEY_ALIAS` y `RUSSAPP_KEY_PASSWORD`. Si falta el keystore, el APK se firma con la clave de depuración y las actualizaciones no se instalarán encima. La clave de firma está respaldada aparte: sin ella no se pueden publicar actualizaciones.

### EAS Build (en la nube)

```bash
npm install -g eas-cli
eas login
eas build:configure
eas build -p android --profile preview   # APK instalable
eas build -p android --profile production # AAB para Play Store
```

### Local (requiere JDK 17 y Android SDK)

```bash
npx expo prebuild --platform android
cd android
./gradlew assembleRelease
# APK en android/app/build/outputs/apk/release/
```

## Notificaciones

- Son notificaciones locales (sin servidores), reprogramadas al abrir o cambiar datos en la app.
- El teléfono debe dar permiso de notificaciones (se pide desde **Ajustes → Recordatorios**).
- En Expo Go pueden comportarse distinto que en el APK instalado.
- Un día después del vencimiento llega un aviso extra si la mensualidad no se renovó.

## Datos

- Atletas, pagos y configuración se guardan en el almacenamiento local del teléfono (AsyncStorage) y se replican entre los teléfonos conectados al mismo servidor.
- **Respaldo**: en *Ajustes → Datos* se exporta todo como texto y se importa en otro teléfono. Al importar no se borra nada: se agrega a lo que ya existe.
- El número de WhatsApp debe incluir el código de país (ej. `+57 300 1234567`).
- Si la mensualidad sigue vigente, un pago se extiende desde el vencimiento; si ya venció, desde la fecha del pago. La pantalla de pago lo muestra antes de cobrar.

## Estructura

```text
App.js                      navegación, pestañas y modales
src/store.js                estado global, persistencia y sincronización
src/notifications.js        recordatorios locales (expo-notifications)
src/utils.js                fechas, dinero en COP, edad, categoría y estados (probado)
src/theme.js                paleta de colores del logo
src/components/             UI reutilizable, formularios, calendario y barra de pestañas
src/screens/                Inicio, Atletas, Detalle, Pagos y Ajustes
shared/syncCore.js          fusión de datos compartida entre la app y el servidor
server/                     servidor de sincronización (Node puro, sin dependencias)
scripts/configurar-firma.js configura la firma del APK en el build
tests/                      pruebas de la lógica pura y del servidor
assets/                     ícono, ícono adaptativo y splash (del logo real)
```

## Stack

- Expo SDK 58 + React Native
- AsyncStorage para los datos
- expo-notifications para los recordatorios
- Servidor de sincronización opcional: Node puro, sin dependencias
- 32 pruebas con `node --test`

## Versión

1.5.0 (en `package.json`, `app.json` y `src/version.js`).
