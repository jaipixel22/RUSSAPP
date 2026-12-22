// Configura la firma del APK con la clave fija de RUSSAPP.
// Se ejecuta en CI después de `expo prebuild`, con la clave ya decodificada
// en android/app/russapp.keystore y las contraseñas en variables de entorno.
const fs = require("fs");
const path = require("path");

const gradlePath = path.join(__dirname, "..", "android", "app", "build.gradle");

if (!fs.existsSync(gradlePath)) {
  console.error("No existe android/app/build.gradle. Ejecuta expo prebuild primero.");
  process.exit(1);
}

const requeridas = ["RUSSAPP_STORE_PASSWORD", "RUSSAPP_KEY_ALIAS", "RUSSAPP_KEY_PASSWORD"];
const faltantes = requeridas.filter((nombre) => !process.env[nombre]);
if (faltantes.length > 0) {
  console.error(`Faltan variables de entorno: ${faltantes.join(", ")}`);
  process.exit(1);
}

let gradle = fs.readFileSync(gradlePath, "utf8");

if (gradle.includes("russappRelease")) {
  console.log("La firma de RUSSAPP ya estaba configurada.");
  process.exit(0);
}

const bloque = `
        russappRelease {
            storeFile file(System.getenv("RUSSAPP_STORE_FILE") ?: "russapp.keystore")
            storePassword System.getenv("RUSSAPP_STORE_PASSWORD")
            keyAlias System.getenv("RUSSAPP_KEY_ALIAS")
            keyPassword System.getenv("RUSSAPP_KEY_PASSWORD")
            storeType "PKCS12"
        }`;

if (!/signingConfigs\s*\{/.test(gradle)) {
  console.error("No se encontró el bloque signingConfigs en build.gradle.");
  process.exit(1);
}
gradle = gradle.replace(/signingConfigs\s*\{/, (match) => `${match}${bloque}`);

const antes = gradle;
gradle = gradle.replace(/(release\s*\{[^}]*?signingConfig\s+)signingConfigs\.debug/, "$1signingConfigs.russappRelease");
if (gradle === antes) {
  console.error("No se pudo cambiar la firma del build release.");
  process.exit(1);
}

fs.writeFileSync(gradlePath, gradle);
console.log("Firma de RUSSAPP configurada para el build release.");
