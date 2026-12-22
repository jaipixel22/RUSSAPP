# RUSSAPP 🏐

App de gestión para entrenadores de voleibol: controla a tus atletas, sus mensualidades y quién paga o debe, con recordatorios automáticos.

## Qué hace

- **Atletas**: altas, edición y baja con nombre, teléfono (WhatsApp), categoría/equipo, mensualidad, vencimiento y notas.
- **Mensualidades**: cada atleta tiene una fecha de vencimiento; la app calcula cuántos días le quedan y si está al día, por vencer o en deuda.
- **Pagos**: registra pagos de uno o varios meses y extiende el vencimiento automáticamente. Historial por atleta y por mes.
- **Avisos**: resumen de quiénes están por vencer o deben, con cobro rápido.
- **Notificaciones**: recordatorios locales para el entrenador (días antes, el día del vencimiento y un día después).
- **WhatsApp**: mensaje prellenado para recordarle el pago a la atleta.
- **Ajustes**: días de aviso, mensualidad sugerida y borrado de datos.

Todo funciona sin conexión y sin backend: los datos se guardan únicamente en el teléfono.

## Desarrollo

Requiere Node 22 o superior (Expo SDK 58 no soporta versiones anteriores).

```bash
npm install
npm start
```

Abre el proyecto con Expo Go en el teléfono. La app funciona sin internet después de la primera carga.

Pruebas de la lógica (fechas, vencimientos, resumen):

```bash
npm test
```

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

El APK está firmado con la clave de depuración de Android: sirve para instalar y probar en un teléfono, no para publicar en Play Store.

## Notificaciones

- Se programan notificaciones locales (sin servidores) al abrir o cambiar datos en la app.
- El teléfono debe dar permiso de notificaciones (se pide desde **Ajustes → Recordatorios**).
- En Expo Go los recordatorios pueden comportarse distinto que en un APK instalado.
- Un día después del vencimiento llega un aviso extra si la mensualidad no se renovó.

## Datos

- Los atletas y pagos se guardan en almacenamiento local del teléfono.
- El número de WhatsApp debe incluir el código de país (ej. `+58 412 1234567`).
- Al registrar un pago: si la mensualidad sigue vigente se extiende desde el vencimiento; si ya venció se extiende desde la fecha del pago.

## Estructura

```text
App.js                      navegación, pestañas y modales
src/store.js                estado global y persistencia (AsyncStorage)
src/notifications.js        recordatorios locales (expo-notifications)
src/utils.js                fechas, dinero y estados de mensualidad (probado con node --test)
src/components/             UI reutilizable, formularios y barra de pestañas
src/screens/                Inicio, Atletas, Detalle, Pagos y Ajustes
tests/                      pruebas de la lógica pura
```

## Stack

- Expo SDK 58 + React Native
- AsyncStorage para los datos
- expo-notifications para los recordatorios
- Sin backend, sin cuentas y sin internet
