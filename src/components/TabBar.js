import React from "react";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, radius } from "../theme";

const ITEMS = [
  { key: "inicio", label: "Inicio", icono: "home-outline", activo: "home" },
  { key: "atletas", label: "Atletas", icono: "people-outline", activo: "people" },
  { key: "pagos", label: "Pagos", icono: "wallet-outline", activo: "wallet" },
  { key: "ajustes", label: "Ajustes", icono: "settings-outline", activo: "settings" },
];

export function TabBar({ tab, onChange, pendientes = 0 }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[estilos.barra, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {ITEMS.map((item) => {
        const activo = tab === item.key;
        return (
          <Pressable key={item.key} onPress={() => onChange(item.key)} style={estilos.item}>
            <View style={[estilos.icono, activo && estilos.iconoActivo]}>
              <Ionicons name={activo ? item.activo : item.icono} size={20} color={activo ? colors.primary : colors.muted} />
              {item.key === "pagos" && pendientes > 0 ? (
                <View style={estilos.punto}>
                  <Text style={estilos.puntoTexto}>{pendientes > 9 ? "9+" : pendientes}</Text>
                </View>
              ) : null}
            </View>
            <Text style={[estilos.label, activo && estilos.labelActivo]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  barra: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 8,
    paddingHorizontal: 6,
  },
  item: { flex: 1, alignItems: "center", gap: 3 },
  icono: {
    width: 46,
    height: 27,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  iconoActivo: { backgroundColor: colors.primarySoft },
  label: { fontSize: 10.5, fontWeight: "700", color: colors.muted },
  labelActivo: { color: colors.primary, fontWeight: "800" },
  punto: {
    position: "absolute",
    top: -4,
    right: 3,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 3,
    backgroundColor: colors.red,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.surface,
  },
  puntoTexto: { color: "#FFFFFF", fontSize: 8.5, fontWeight: "900" },
});
