import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors, radius } from "../theme";
import { formatMoney } from "../utils";

export function CobroCard({ cobrado, esperado }) {
  const progreso = esperado > 0 ? Math.min(1, cobrado / esperado) : 0;
  const porcentaje = Math.round(progreso * 100);
  return (
    <View style={estilos.card}>
      <View style={estilos.fila}>
        <View style={{ flex: 1 }}>
          <Text style={estilos.label}>Cobrado este mes</Text>
          <Text style={estilos.valor}>{formatMoney(cobrado)}</Text>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Text style={estilos.label}>Esperado</Text>
          <Text style={estilos.esperado}>{formatMoney(esperado)}</Text>
        </View>
      </View>
      <View style={estilos.barra}>
        <View style={[estilos.barraLlena, { width: `${porcentaje}%` }]} />
      </View>
      <Text style={estilos.pie}>{porcentaje}% de las mensualidades de este mes</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  card: { backgroundColor: colors.navy, borderRadius: radius.lg, padding: 16, gap: 10 },
  fila: { flexDirection: "row", alignItems: "flex-end", gap: 10 },
  label: {
    color: "rgba(248, 250, 252, 0.65)",
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  valor: { color: "#FFFFFF", fontSize: 26, fontWeight: "900", marginTop: 2 },
  esperado: { color: "rgba(248, 250, 252, 0.85)", fontSize: 15, fontWeight: "800" },
  barra: { height: 8, borderRadius: 4, backgroundColor: "rgba(255, 255, 255, 0.15)", overflow: "hidden" },
  barraLlena: { height: 8, borderRadius: 4, backgroundColor: colors.primary },
  pie: { color: "rgba(248, 250, 252, 0.65)", fontSize: 11.5 },
});
