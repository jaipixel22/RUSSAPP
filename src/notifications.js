import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { diasHasta, hoyISO, parseFecha, sumarDias } from "./utils";

const CANAL = "recordatorios";

export function configurar() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

async function asegurarCanal() {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(CANAL, {
    name: "Recordatorios de mensualidad",
    importance: Notifications.AndroidImportance.DEFAULT,
    sound: null,
  });
}

export async function permisoActual() {
  if (Platform.OS === "web") return false;
  try {
    const permiso = await Notifications.getPermissionsAsync();
    return permiso.granted || permiso.status === "granted";
  } catch (error) {
    return false;
  }
}

export async function pedirPermiso() {
  if (Platform.OS === "web") return false;
  try {
    const actual = await Notifications.getPermissionsAsync();
    if (actual.granted || actual.status === "granted") return true;
    if (actual.canAskAgain === false) return false;
    const pedido = await Notifications.requestPermissionsAsync();
    return pedido.granted || pedido.status === "granted";
  } catch (error) {
    return false;
  }
}

function fechaLocal(fechaISO, hora = 9) {
  const ms = parseFecha(fechaISO);
  if (ms == null) return null;
  const utc = new Date(ms);
  return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate(), hora, 0, 0, 0);
}

function triggerPara(fecha) {
  const tipos = Notifications.SchedulableTriggerInputTypes;
  if (tipos && tipos.DATE) {
    const trigger = { type: tipos.DATE, date: fecha };
    if (Platform.OS === "android") trigger.channelId = CANAL;
    return trigger;
  }
  return fecha;
}

/**
 * Recalcula los recordatorios locales del entrenador:
 * aviso previo, vencimiento y un día después si no renovó.
 */
export async function sincronizar(data, { enabled = true } = {}) {
  if (Platform.OS === "web") return;
  try {
    await asegurarCanal();
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!enabled || !(await permisoActual())) return;

    const hoy = hoyISO();
    const aviso = Math.max(1, Number(data.ajustes?.diasAviso) || 3);
    const tareas = [];

    for (const atleta of (data.atletas || []).filter((a) => a.activo !== false)) {
      if (diasHasta(atleta.vencimiento, hoy) < 0) continue; // Ya vencida: el aviso vive en la app.
      const eventos = [
        [sumarDias(atleta.vencimiento, -aviso), `A ${atleta.nombre} le quedan ${aviso} días de mensualidad.`],
        [atleta.vencimiento, `La mensualidad de ${atleta.nombre} vence hoy.`],
        [sumarDias(atleta.vencimiento, 1), `${atleta.nombre} no renovó su mensualidad.`],
      ];
      for (const [fechaISO, body] of eventos) {
        const fecha = fechaLocal(fechaISO);
        if (!fecha || fecha.getTime() <= Date.now()) continue;
        tareas.push(
          Notifications.scheduleNotificationAsync({
            content: {
              title: "RUSSAPP · Mensualidad",
              body,
              data: { atletaId: atleta.id },
              sound: false,
            },
            trigger: triggerPara(fecha),
          })
        );
      }
    }

    await Promise.all(tareas);
  } catch (error) {
    // En Expo Go o sin permisos las notificaciones son opcionales: la app sigue funcionando.
  }
}
