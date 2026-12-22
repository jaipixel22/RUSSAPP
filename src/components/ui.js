import React from "react";
import { Ionicons } from "@expo/vector-icons";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, radius, tonos } from "../theme";
import { iniciales } from "../utils";

export function Boton({ titulo, onPress, variante = "primario", icono, estilo, disabled, pequeno }) {
  const paletas = {
    primario: { fondo: colors.primary, texto: colors.onPrimary, borde: "transparent" },
    suave: { fondo: colors.primarySoft, texto: colors.primaryDeep, borde: "transparent" },
    claro: { fondo: colors.surface, texto: colors.text, borde: colors.border },
    verde: { fondo: colors.greenSoft, texto: colors.green, borde: "transparent" },
    peligro: { fondo: colors.redSoft, texto: colors.red, borde: "transparent" },
  };
  const paleta = paletas[variante] || paletas.primario;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        estilos.boton,
        pequeno && estilos.botonPequeno,
        { backgroundColor: paleta.fondo, borderColor: paleta.borde },
        variante === "claro" && { borderWidth: 1 },
        pressed && { opacity: 0.75 },
        disabled && { opacity: 0.45 },
        estilo,
      ]}
    >
      {icono ? <Ionicons name={icono} size={pequeno ? 15 : 17} color={paleta.texto} /> : null}
      <Text numberOfLines={1} style={[estilos.botonTexto, pequeno && { fontSize: 12.5 }, { color: paleta.texto }]}>
        {titulo}
      </Text>
    </Pressable>
  );
}

export function Insignia({ texto, tono = "neutro", estilo }) {
  const paleta = tonos[tono] || tonos.neutro;
  return (
    <View style={[estilos.insignia, { backgroundColor: paleta.bg }, estilo]}>
      <Text style={[estilos.insigniaTexto, { color: paleta.fg }]}>{texto}</Text>
    </View>
  );
}

const PALETAS_AVATAR = [
  { bg: colors.primarySoft, fg: colors.primaryDeep },
  { bg: colors.blueSoft, fg: colors.blue },
  { bg: colors.greenSoft, fg: colors.green },
  { bg: colors.amberSoft, fg: colors.amber },
  { bg: colors.violetSoft, fg: colors.violet },
];

export function Avatar({ nombre, tamano = 46, estilo }) {
  const suma = [...String(nombre || "")].reduce((total, letra) => total + letra.charCodeAt(0), 0);
  const paleta = PALETAS_AVATAR[suma % PALETAS_AVATAR.length];
  return (
    <View
      style={[
        { width: tamano, height: tamano, borderRadius: tamano / 2, backgroundColor: paleta.bg, alignItems: "center", justifyContent: "center" },
        estilo,
      ]}
    >
      <Text style={{ color: paleta.fg, fontSize: tamano * 0.36, fontWeight: "800" }}>{iniciales(nombre)}</Text>
    </View>
  );
}

export function Campo({ etiqueta, multilinea, estilo, ...props }) {
  return (
    <View style={{ marginBottom: 14 }}>
      {etiqueta ? <Text style={estilos.etiqueta}>{etiqueta}</Text> : null}
      <TextInput
        placeholderTextColor={colors.muted}
        style={[estilos.input, multilinea && estilos.inputMultilinea, estilo]}
        multiline={multilinea}
        {...props}
      />
    </View>
  );
}

export function Chips({ opciones, valor, onElegir, estilo }) {
  return (
    <View style={[estilos.chips, estilo]}>
      {opciones.map((opcion) => {
        const activo = opcion === valor;
        return (
          <Pressable key={opcion} onPress={() => onElegir(opcion)} style={[estilos.chip, activo && estilos.chipActivo]}>
            <Text style={[estilos.chipTexto, activo && estilos.chipTextoActivo]}>{opcion}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Stepper({ valor, onCambiar, min = 0, max = 99, paso = 1, formatear }) {
  return (
    <View style={estilos.stepper}>
      <Pressable
        onPress={() => onCambiar(Math.max(min, valor - paso))}
        disabled={valor <= min}
        style={[estilos.stepperBoton, valor <= min && { opacity: 0.35 }]}
      >
        <Ionicons name="remove" size={18} color={colors.text} />
      </Pressable>
      <Text style={estilos.stepperValor}>{formatear ? formatear(valor) : String(valor)}</Text>
      <Pressable
        onPress={() => onCambiar(Math.min(max, valor + paso))}
        disabled={valor >= max}
        style={[estilos.stepperBoton, valor >= max && { opacity: 0.35 }]}
      >
        <Ionicons name="add" size={18} color={colors.text} />
      </Pressable>
    </View>
  );
}

export function Hoja({ visible, onClose, titulo, children, footer }) {
  const insets = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();
  const anchoGrande = width >= 700;
  const maxAlto = Math.max(260, Math.round(height * 0.92) - insets.top);
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={estilos.fondoModal}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={[estilos.hojaWrap, anchoGrande && { alignItems: "center" }]}
        >
          <View
            style={[
              estilos.hoja,
              anchoGrande && estilos.hojaGrande,
              { maxHeight: maxAlto, paddingBottom: 12 + insets.bottom },
            ]}
          >
            <View style={estilos.hojaHandle} />
            <View style={estilos.hojaHeader}>
              <Text style={estilos.hojaTitulo}>{titulo}</Text>
              <Pressable onPress={onClose} hitSlop={10}>
                <Ionicons name="close" size={22} color={colors.muted} />
              </Pressable>
            </View>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              showsVerticalScrollIndicator={false}
              style={estilos.hojaScroll}
              contentContainerStyle={estilos.hojaContenido}
            >
              {children}
            </ScrollView>
            {footer ? <View style={estilos.hojaFooter}>{footer}</View> : null}
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

export function Vacio({ icono = "sparkles-outline", titulo, texto, children }) {
  return (
    <View style={estilos.vacio}>
      <View style={estilos.vacioIcono}>
        <Ionicons name={icono} size={26} color={colors.primary} />
      </View>
      <Text style={estilos.vacioTitulo}>{titulo}</Text>
      {texto ? <Text style={estilos.vacioTexto}>{texto}</Text> : null}
      {children}
    </View>
  );
}

export function SeccionTitulo({ titulo, accion, onAccion, estilo }) {
  return (
    <View style={[estilos.seccionTitulo, estilo]}>
      <Text style={estilos.seccionTituloTexto}>{titulo}</Text>
      {accion ? (
        <Pressable onPress={onAccion} hitSlop={6}>
          <Text style={estilos.seccionAccion}>{accion}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  boton: {
    minHeight: 46,
    borderRadius: radius.md,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 7,
    borderWidth: 0,
  },
  botonPequeno: { minHeight: 34, paddingHorizontal: 12, borderRadius: radius.sm },
  botonTexto: { fontSize: 14, fontWeight: "800" },
  insignia: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: radius.pill, alignSelf: "flex-start" },
  insigniaTexto: { fontSize: 11, fontWeight: "800" },
  etiqueta: { fontSize: 12, fontWeight: "800", color: colors.text, marginBottom: 6 },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    color: colors.text,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  inputMultilinea: { minHeight: 84, textAlignVertical: "top", paddingTop: 12 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: "transparent",
  },
  chipActivo: { backgroundColor: colors.navy },
  chipTexto: { fontSize: 12.5, fontWeight: "700", color: colors.muted },
  chipTextoActivo: { color: colors.onNavy },
  stepper: { flexDirection: "row", alignItems: "center", gap: 10 },
  stepperBoton: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.surfaceAlt, alignItems: "center", justifyContent: "center" },
  stepperValor: { fontSize: 16, fontWeight: "800", color: colors.text, minWidth: 52, textAlign: "center" },
  fondoModal: { flex: 1, backgroundColor: "rgba(15, 23, 42, 0.45)", justifyContent: "flex-end" },
  hojaWrap: { width: "100%" },
  hoja: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: 16,
    paddingTop: 8,
    flexShrink: 1,
  },
  hojaGrande: {
    width: "100%",
    maxWidth: 640,
    borderRadius: radius.xl,
    marginBottom: 14,
    paddingHorizontal: 20,
  },
  hojaScroll: { flexShrink: 1 },
  hojaContenido: { paddingBottom: 6 },
  hojaFooter: {
    paddingTop: 10,
    marginTop: 2,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 8,
  },
  hojaHandle: { alignSelf: "center", width: 42, height: 4, borderRadius: 4, backgroundColor: colors.border, marginBottom: 12 },
  hojaHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  hojaTitulo: { fontSize: 19, fontWeight: "900", color: colors.text },
  vacio: { alignItems: "center", paddingVertical: 26, paddingHorizontal: 20, gap: 8 },
  vacioIcono: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  vacioTitulo: { fontSize: 15.5, fontWeight: "800", color: colors.text, textAlign: "center" },
  vacioTexto: { fontSize: 13, color: colors.muted, textAlign: "center", lineHeight: 19 },
  seccionTitulo: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 8 },
  seccionTituloTexto: { fontSize: 16.5, fontWeight: "900", color: colors.text, letterSpacing: -0.2 },
  seccionAccion: { fontSize: 12.5, fontWeight: "800", color: colors.primary },
});
