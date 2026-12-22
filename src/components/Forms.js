import React, { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius } from "../theme";
import { useStore } from "../store";
import {
  calcularEdad,
  diasHasta,
  estadoMensualidad,
  formatFecha,
  formatMoney,
  hoyISO,
  nuevoVencimiento,
  parseFecha,
  sumarDias,
  sumarMeses,
} from "../utils";
import { Avatar, Boton, Campo, Chips, Hoja, Stepper } from "./ui";

function Atajo({ label, onPress }) {
  return (
    <Pressable onPress={onPress} style={estilos.atajo}>
      <Text style={estilos.atajoTexto}>{label}</Text>
    </Pressable>
  );
}

function ErrorTexto({ mensaje }) {
  if (!mensaje) return null;
  return (
    <View style={estilos.error}>
      <Text style={estilos.errorTexto}>{mensaje}</Text>
    </View>
  );
}

export function AtletaForm({ visible, atleta, onClose }) {
  const { data, acciones } = useStore();
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [categoria, setCategoria] = useState("");
  const [sede, setSede] = useState("");
  const [nacimiento, setNacimiento] = useState("");
  const [mensualidad, setMensualidad] = useState("");
  const [vencimiento, setVencimiento] = useState(hoyISO());
  const [notas, setNotas] = useState("");
  const [error, setError] = useState("");

  const categorias = data.ajustes.categorias || [];
  const sedes = data.ajustes.sedes || [];

  useEffect(() => {
    if (!visible) return;
    if (atleta) {
      setNombre(atleta.nombre || "");
      setTelefono(atleta.telefono || "");
      setCategoria(atleta.categoria || "");
      setSede(atleta.sede || "");
      setNacimiento(atleta.nacimiento || "");
      setMensualidad(String(atleta.mensualidad ?? ""));
      setVencimiento(atleta.vencimiento || hoyISO());
      setNotas(atleta.notas || "");
    } else {
      setNombre("");
      setTelefono("");
      setCategoria("");
      setSede(sedes[0] || "");
      setNacimiento("");
      setMensualidad(String(data.ajustes.montoSugerido ?? ""));
      setVencimiento(sumarDias(hoyISO(), 30));
      setNotas("");
    }
    setError("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, atleta?.id]);

  const dias = diasHasta(vencimiento);
  const textoDias = dias === 0 ? "vence hoy" : dias > 0 ? `en ${dias} días` : `venció hace ${Math.abs(dias)} días`;
  const edad = nacimiento ? calcularEdad(nacimiento) : null;

  function guardar() {
    const monto = Number(String(mensualidad).replace(",", "."));
    if (!nombre.trim()) return setError("Escribe el nombre del atleta.");
    if (!Number.isFinite(monto) || monto < 0) return setError("La mensualidad debe ser un número válido.");
    if (!parseFecha(vencimiento)) return setError("Elige una fecha de vencimiento válida.");
    if (nacimiento.trim() && !parseFecha(nacimiento)) return setError("La fecha de nacimiento debe ser AAAA-MM-DD.");
    if (nacimiento.trim() && nacimiento > hoyISO()) return setError("La fecha de nacimiento no puede ser futura.");
    const datos = {
      nombre: nombre.trim(),
      telefono: telefono.trim(),
      categoria: categoria.trim(),
      sede: sede.trim(),
      nacimiento: nacimiento.trim(),
      mensualidad: monto,
      vencimiento,
      notas: notas.trim(),
    };
    if (atleta) acciones.editarAtleta(atleta.id, datos);
    else acciones.agregarAtleta(datos);
    onClose();
  }

  return (
    <Hoja visible={visible} onClose={onClose} titulo={atleta ? "Editar atleta" : "Nueva atleta"}>
      <Campo
        etiqueta="Nombre"
        placeholder="Ej. María Pérez"
        value={nombre}
        onChangeText={setNombre}
        autoCapitalize="words"
        autoFocus={!atleta}
      />
      <Campo
        etiqueta="Teléfono (WhatsApp)"
        placeholder="Ej. +57 300 123 4567"
        value={telefono}
        onChangeText={setTelefono}
        keyboardType="phone-pad"
      />
      <Campo
        etiqueta="Fecha de nacimiento (opcional)"
        placeholder="AAAA-MM-DD · ej. 2010-05-14"
        value={nacimiento}
        onChangeText={setNacimiento}
        keyboardType="numbers-and-punctuation"
        maxLength={10}
      />
      {edad != null ? (
        <Text style={[estilos.ayuda, { marginTop: -8, marginBottom: 14 }]}>
          {edad} {edad === 1 ? "año" : "años"} · nace el {formatFecha(nacimiento)}
        </Text>
      ) : null}
      <Campo etiqueta="Categoría / equipo" placeholder="Ej. Sub-17" value={categoria} onChangeText={setCategoria} />
      {categorias.length > 0 ? (
        <Chips opciones={categorias} valor={categoria} onElegir={setCategoria} estilo={{ marginTop: -6, marginBottom: 14 }} />
      ) : null}
      <Text style={estilos.etiqueta}>Sede</Text>
      {sedes.length > 0 ? (
        <View style={{ marginBottom: 14 }}>
          <Chips opciones={sedes} valor={sede} onElegir={setSede} />
        </View>
      ) : (
        <Text style={[estilos.ayuda, { marginBottom: 14 }]}>Agrega sedes en Ajustes.</Text>
      )}
      <Campo
        etiqueta="Mensualidad (COP)"
        placeholder="50000"
        value={mensualidad}
        onChangeText={setMensualidad}
        keyboardType="numeric"
      />

      <Text style={estilos.etiqueta}>Próximo vencimiento</Text>
      <View style={estilos.fechaCard}>
        <View style={estilos.fechaInfo}>
          <Ionicons name="calendar-outline" size={18} color={colors.primary} />
          <Text style={estilos.fechaValor}>{formatFecha(vencimiento)}</Text>
          <Text style={estilos.fechaDias}>{textoDias}</Text>
        </View>
        <View style={estilos.fechaFila}>
          {[-7, -1, 1, 7].map((n) => (
            <Pressable key={n} onPress={() => setVencimiento((actual) => sumarDias(actual, n))} style={estilos.fechaBoton}>
              <Text style={estilos.fechaBotonTexto}>{n > 0 ? `+${n} d` : `${n} d`}</Text>
            </Pressable>
          ))}
        </View>
        <View style={estilos.atajos}>
          <Atajo label="+15 días" onPress={() => setVencimiento(sumarDias(hoyISO(), 15))} />
          <Atajo label="+30 días" onPress={() => setVencimiento(sumarDias(hoyISO(), 30))} />
          <Atajo label="+2 meses" onPress={() => setVencimiento(sumarMeses(hoyISO(), 2))} />
        </View>
      </View>

      <Campo
        etiqueta="Notas (opcional)"
        placeholder="Ej. entrena martes y jueves"
        value={notas}
        onChangeText={setNotas}
        multilinea
      />

      <ErrorTexto mensaje={error} />

      <Boton titulo={atleta ? "Guardar cambios" : "Agregar atleta"} icono="checkmark" onPress={guardar} />
    </Hoja>
  );
}

export function PagoForm({ visible, atletaId, onClose }) {
  const { data, acciones } = useStore();
  const hoy = hoyISO();
  const [seleccion, setSeleccion] = useState(null);
  const [meses, setMeses] = useState(1);
  const [monto, setMonto] = useState("");
  const [nota, setNota] = useState("");
  const [error, setError] = useState("");
  const [eligiendo, setEligiendo] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setSeleccion(atletaId || null);
    setMeses(1);
    setNota("");
    setError("");
    setEligiendo(!atletaId);
  }, [visible, atletaId]);

  const atletas = useMemo(
    () =>
      data.atletas
        .filter((a) => a.activo !== false)
        .slice()
        .sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), "es")),
    [data.atletas]
  );
  const atleta = atletas.find((a) => a.id === seleccion) || null;

  useEffect(() => {
    if (atleta) setMonto(String((Number(atleta.mensualidad) || 0) * meses));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seleccion, meses, atleta?.mensualidad]);

  const estado = atleta ? estadoMensualidad(atleta.vencimiento, data.ajustes.diasAviso, hoy) : null;
  const proximo = atleta ? nuevoVencimiento(atleta.vencimiento, hoy, meses) : null;
  const valorNumero = Number(String(monto).replace(",", ".")) || 0;

  function guardar() {
    const valor = Number(String(monto).replace(",", "."));
    if (!atleta) return setError("Elige quién realiza el pago.");
    if (!Number.isFinite(valor) || valor <= 0) return setError("Escribe un monto válido.");
    acciones.registrarPago({ atletaId: atleta.id, monto: valor, meses, nota });
    onClose();
  }

  return (
    <Hoja visible={visible} onClose={onClose} titulo="Registrar pago">
      {!atleta || eligiendo ? (
        <>
          <Text style={estilos.selectorTitulo}>¿Quién paga?</Text>
          {atletas.length === 0 ? (
            <Text style={estilos.selectorVacio}>Primero agrega una atleta para registrar pagos.</Text>
          ) : (
            atletas.map((a) => {
              const estadoA = estadoMensualidad(a.vencimiento, data.ajustes.diasAviso, hoy);
              return (
                <Pressable
                  key={a.id}
                  onPress={() => {
                    setSeleccion(a.id);
                    setEligiendo(false);
                  }}
                  style={[estilos.opcion, seleccion === a.id && estilos.opcionActiva]}
                >
                  <Avatar nombre={a.nombre} tamano={36} />
                  <View style={{ flex: 1 }}>
                    <Text style={estilos.opcionNombre}>{a.nombre}</Text>
                    <Text style={estilos.opcionSub}>
                      {estadoA.label} · vence {formatFecha(a.vencimiento)}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={17} color={colors.muted} />
                </Pressable>
              );
            })
          )}
        </>
      ) : (
        <>
          <View style={estilos.perfil}>
            <Avatar nombre={atleta.nombre} tamano={42} />
            <View style={{ flex: 1 }}>
              <Text style={estilos.opcionNombre}>{atleta.nombre}</Text>
              <Text style={estilos.opcionSub}>
                {estado.label} · vence {formatFecha(atleta.vencimiento)}
              </Text>
            </View>
            <Pressable onPress={() => setEligiendo(true)} hitSlop={6}>
              <Text style={estilos.cambiar}>Cambiar</Text>
            </Pressable>
          </View>

          <View style={estilos.mesesCard}>
            <View style={{ flex: 1 }}>
              <Text style={estilos.etiqueta}>Meses a cubrir</Text>
              <Stepper valor={meses} onCambiar={setMeses} min={1} max={12} />
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={estilos.etiqueta}>Nuevo vencimiento</Text>
              <Text style={estilos.proximoValor}>{formatFecha(proximo)}</Text>
            </View>
          </View>

          <Campo
            etiqueta="Monto recibido (COP)"
            placeholder="0"
            value={monto}
            onChangeText={setMonto}
            keyboardType="numeric"
          />
          <Campo etiqueta="Nota (opcional)" placeholder="Ej. efectivo, pago móvil..." value={nota} onChangeText={setNota} />

          <ErrorTexto mensaje={error} />

          <Boton titulo={`Registrar pago · ${formatMoney(valorNumero)}`} icono="cash-outline" onPress={guardar} />
        </>
      )}
    </Hoja>
  );
}

const estilos = StyleSheet.create({
  etiqueta: { fontSize: 12, fontWeight: "800", color: colors.text, marginBottom: 6 },
  ayuda: { fontSize: 11.5, color: colors.muted, fontWeight: "600" },
  fechaCard: { backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: 12, gap: 10, marginBottom: 14 },
  fechaInfo: { flexDirection: "row", alignItems: "center", gap: 8 },
  fechaValor: { fontSize: 14, fontWeight: "800", color: colors.text },
  fechaDias: { fontSize: 11.5, fontWeight: "700", color: colors.primary, flex: 1, textAlign: "right" },
  fechaFila: { flexDirection: "row", gap: 8 },
  fechaBoton: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.sm,
    paddingVertical: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  fechaBotonTexto: { fontSize: 12.5, fontWeight: "800", color: colors.text },
  atajos: { flexDirection: "row", gap: 8 },
  atajo: { flex: 1, alignItems: "center", paddingVertical: 7, borderRadius: radius.sm, backgroundColor: colors.primarySoft },
  atajoTexto: { fontSize: 12, fontWeight: "800", color: colors.primaryDeep },
  error: { backgroundColor: colors.redSoft, borderRadius: radius.md, padding: 10, marginBottom: 12 },
  errorTexto: { color: colors.red, fontSize: 12.5, fontWeight: "700" },
  selectorTitulo: { fontSize: 12, fontWeight: "800", color: colors.muted, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 10 },
  selectorVacio: { fontSize: 13, color: colors.muted, marginBottom: 8 },
  opcion: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 10,
    borderRadius: radius.md,
    marginBottom: 8,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  opcionActiva: { borderColor: colors.primary },
  opcionNombre: { fontSize: 13.5, fontWeight: "800", color: colors.text },
  opcionSub: { fontSize: 11.5, color: colors.muted, marginTop: 1 },
  perfil: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: 10,
    marginBottom: 12,
  },
  cambiar: { fontSize: 12, fontWeight: "800", color: colors.primary },
  mesesCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: 12,
    marginBottom: 14,
  },
  proximoValor: { fontSize: 14, fontWeight: "800", color: colors.primaryDeep },
});
