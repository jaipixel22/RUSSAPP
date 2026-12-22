import React, { useMemo } from "react";
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, radius } from "../theme";
import { useStore } from "../store";
import { Avatar, Boton, Insignia, SeccionTitulo } from "../components/ui";
import { calcularEdad, estadoMensualidad, formatFecha, formatMoney, hoyISO, normalizarTelefono } from "../utils";

function MiniCard({ label, valor }) {
  return (
    <View style={estilos.miniCard}>
      <Text style={estilos.miniLabel}>{label}</Text>
      <Text style={estilos.miniValor}>{valor}</Text>
    </View>
  );
}

export function AtletaDetalleScreen({ atleta, onVolver, onEditar, onPagar, onEliminar }) {
  const { data } = useStore();
  const insets = useSafeAreaInsets();
  const hoy = hoyISO();
  const estado = estadoMensualidad(atleta.vencimiento, data.ajustes.diasAviso, hoy);
  const edad = atleta.nacimiento ? calcularEdad(atleta.nacimiento, hoy) : null;

  const pagos = useMemo(
    () =>
      data.pagos
        .filter((pago) => pago.atletaId === atleta.id)
        .slice()
        .sort(
          (a, b) =>
            String(b.fecha).localeCompare(String(a.fecha)) ||
            String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
        ),
    [data.pagos, atleta.id]
  );
  const totalPagado = pagos.reduce((total, pago) => total + (Number(pago.monto) || 0), 0);

  function recordarPorWhatsApp() {
    const telefono = normalizarTelefono(atleta.telefono);
    if (!telefono) {
      Alert.alert("Sin teléfono", "Agrega un teléfono al atleta para enviar el recordatorio.");
      return;
    }
    const mensaje = `Hola ${String(atleta.nombre).split(" ")[0]} 👋 Te recuerdo tu mensualidad de ${formatMoney(
      atleta.mensualidad
    )}. Vence el ${formatFecha(atleta.vencimiento)}. ¡Gracias!`;
    Linking.openURL(`https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`).catch(() =>
      Alert.alert("WhatsApp no disponible", "No se pudo abrir WhatsApp en este dispositivo.")
    );
  }

  function confirmarEliminar() {
    Alert.alert(
      "Eliminar atleta",
      `Se eliminará a ${atleta.nombre} y su historial de pagos. Esta acción no se puede deshacer.`,
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Eliminar", style: "destructive", onPress: onEliminar },
      ]
    );
  }

  return (
    <ScrollView
      style={estilos.pantalla}
      contentContainerStyle={[estilos.contenido, { paddingBottom: 28 + insets.bottom }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={estilos.header}>
        <Pressable onPress={onVolver} style={estilos.volver} hitSlop={8}>
          <Ionicons name="chevron-back" size={20} color={colors.text} />
          <Text style={estilos.volverTexto}>Atletas</Text>
        </Pressable>
        <Pressable onPress={onEditar} hitSlop={8}>
          <Ionicons name="create-outline" size={20} color={colors.text} />
        </Pressable>
      </View>

      <View style={estilos.perfilCard}>
        <Avatar nombre={atleta.nombre} tamano={64} />
        <Text style={estilos.nombreGrande}>{atleta.nombre}</Text>
        <View style={estilos.insignias}>
          {atleta.sede ? <Insignia texto={atleta.sede} tono="violeta" /> : null}
          {atleta.categoria ? <Insignia texto={atleta.categoria} tono="azul" /> : null}
          <Insignia texto={estado.label} tono={estado.tono} />
        </View>
        {atleta.telefono ? (
          <View style={estilos.tel}>
            <Ionicons name="call-outline" size={13} color={colors.muted} />
            <Text style={estilos.telTexto}>{atleta.telefono}</Text>
          </View>
        ) : null}
        {atleta.nacimiento ? (
          <View style={estilos.tel}>
            <Ionicons name="calendar-outline" size={13} color={colors.muted} />
            <Text style={estilos.telTexto}>
              {formatFecha(atleta.nacimiento)}
              {edad != null ? ` · ${edad} ${edad === 1 ? "año" : "años"}` : ""}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={[estilos.diasCard, estado.key === "vencido" && { backgroundColor: colors.redSoft, borderColor: "transparent" }]}>
        <View>
          <Text style={[estilos.diasNumero, estado.key === "vencido" && { color: colors.red }]}>
            {estado.dias === 0 ? "Hoy" : Math.abs(estado.dias)}
          </Text>
          <Text style={estilos.diasLabel}>
            {estado.dias === 0 ? "vence la mensualidad" : estado.dias < 0 ? "días vencida" : Math.abs(estado.dias) === 1 ? "día restante" : "días restantes"}
          </Text>
        </View>
        <View style={{ flex: 1, alignItems: "flex-end", gap: 3 }}>
          <Text style={estilos.diasFecha}>Próximo vencimiento</Text>
          <Text style={estilos.diasFechaValor}>{formatFecha(atleta.vencimiento)}</Text>
          <Text style={estilos.diasAyuda}>Al registrar el pago se extiende un mes.</Text>
        </View>
      </View>

      <View style={estilos.miniGrid}>
        <MiniCard label="Mensualidad" valor={formatMoney(atleta.mensualidad)} />
        <MiniCard label="Pagado en total" valor={formatMoney(totalPagado)} />
      </View>

      <Boton titulo="Registrar pago" icono="cash-outline" onPress={onPagar} />
      <View style={estilos.filaBotones}>
        <Boton titulo="WhatsApp" icono="logo-whatsapp" variante="verde" onPress={recordarPorWhatsApp} estilo={{ flex: 1 }} />
        <Boton titulo="Editar" icono="create-outline" variante="claro" onPress={onEditar} estilo={{ flex: 1 }} />
      </View>

      {atleta.notas ? (
        <View style={estilos.notas}>
          <Text style={estilos.notasTitulo}>Notas</Text>
          <Text style={estilos.notasTexto}>{atleta.notas}</Text>
        </View>
      ) : null}

      <SeccionTitulo titulo={`Historial de pagos (${pagos.length})`} />
      {pagos.length === 0 ? (
        <View style={estilos.sinPagos}>
          <Text style={estilos.muted}>Todavía no hay pagos registrados.</Text>
        </View>
      ) : (
        pagos.map((pago) => (
          <View key={pago.id} style={estilos.pago}>
            <View style={estilos.pagoIcono}>
              <Ionicons name="checkmark" size={14} color={colors.green} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={estilos.pagoFecha}>{formatFecha(pago.fecha)}</Text>
              {pago.nota ? <Text style={estilos.pagoNota}>{pago.nota}</Text> : null}
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={estilos.pagoMonto}>{formatMoney(pago.monto)}</Text>
              {Number(pago.meses) > 1 ? <Text style={estilos.pagoMeses}>{pago.meses} meses</Text> : null}
            </View>
          </View>
        ))
      )}

      <Pressable onPress={confirmarEliminar} style={estilos.eliminar}>
        <Text style={estilos.eliminarTexto}>Eliminar atleta</Text>
      </Pressable>
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1 },
  contenido: { padding: 16, paddingBottom: 28, gap: 12 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 4 },
  volver: { flexDirection: "row", alignItems: "center", gap: 2 },
  volverTexto: { fontSize: 14, fontWeight: "700", color: colors.text },
  perfilCard: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    gap: 8,
  },
  nombreGrande: { fontSize: 21, fontWeight: "900", color: colors.text, textAlign: "center" },
  insignias: { flexDirection: "row", gap: 6, flexWrap: "wrap", justifyContent: "center" },
  tel: { flexDirection: "row", alignItems: "center", gap: 5 },
  telTexto: { fontSize: 12.5, color: colors.muted, fontWeight: "600" },
  diasCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  diasNumero: { fontSize: 40, fontWeight: "900", color: colors.primary, lineHeight: 44 },
  diasLabel: { fontSize: 12, fontWeight: "700", color: colors.muted },
  diasFecha: { fontSize: 10.5, textTransform: "uppercase", letterSpacing: 0.5, color: colors.muted, fontWeight: "700" },
  diasFechaValor: { fontSize: 14, fontWeight: "800", color: colors.text },
  diasAyuda: { fontSize: 10.5, color: colors.muted, textAlign: "right" },
  miniGrid: { flexDirection: "row", gap: 10 },
  miniCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    gap: 2,
  },
  miniLabel: { fontSize: 10.5, fontWeight: "700", color: colors.muted, textTransform: "uppercase", letterSpacing: 0.4 },
  miniValor: { fontSize: 17, fontWeight: "900", color: colors.text },
  filaBotones: { flexDirection: "row", gap: 10 },
  notas: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 4,
  },
  notasTitulo: { fontSize: 12, fontWeight: "800", color: colors.text },
  notasTexto: { fontSize: 13, color: colors.muted, lineHeight: 19 },
  sinPagos: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    alignItems: "center",
  },
  muted: { fontSize: 12.5, color: colors.muted },
  pago: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  pagoIcono: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.greenSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  pagoFecha: { fontSize: 13, fontWeight: "700", color: colors.text },
  pagoNota: { fontSize: 11.5, color: colors.muted, marginTop: 1 },
  pagoMonto: { fontSize: 13.5, fontWeight: "800", color: colors.text },
  pagoMeses: { fontSize: 10.5, color: colors.muted },
  eliminar: { alignItems: "center", paddingVertical: 14, marginTop: 6 },
  eliminarTexto: { fontSize: 13, fontWeight: "700", color: colors.red },
});
