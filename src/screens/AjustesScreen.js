import React, { useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, Share, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius } from "../theme";
import { useStore } from "../store";
import { Boton, Campo, Hoja, Stepper } from "../components/ui";
import * as notificaciones from "../notifications";
import { APP_VERSION } from "../version";

function ListaEditable({ titulo, descripcion, placeholder, items, onCambiar }) {
  const [nuevo, setNuevo] = useState("");

  function agregar() {
    const texto = nuevo.trim();
    if (!texto) return;
    if (!items.includes(texto)) onCambiar([...items, texto]);
    setNuevo("");
  }

  return (
    <View style={{ gap: 8 }}>
      <Text style={estilos.nombre}>{titulo}</Text>
      <Text style={estilos.desc}>{descripcion}</Text>
      <View style={estilos.chips}>
        {items.length === 0 ? (
          <Text style={estilos.desc}>Sin elementos.</Text>
        ) : (
          items.map((item) => (
            <View key={item} style={estilos.chip}>
              <Text style={estilos.chipTexto}>{item}</Text>
              <Pressable onPress={() => onCambiar(items.filter((x) => x !== item))} hitSlop={8}>
                <Ionicons name="close" size={14} color={colors.muted} />
              </Pressable>
            </View>
          ))
        )}
      </View>
      <View style={estilos.agregarFila}>
        <TextInput
          value={nuevo}
          onChangeText={setNuevo}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          style={estilos.agregarInput}
          onSubmitEditing={agregar}
          returnKeyType="done"
        />
        <Boton titulo="Agregar" icono="add" pequeno onPress={agregar} />
      </View>
    </View>
  );
}

function hace(tiempo) {
  if (!tiempo) return "";
  const segundos = Math.max(0, Math.round((Date.now() - tiempo) / 1000));
  if (segundos < 60) return `hace ${segundos} s`;
  const minutos = Math.round(segundos / 60);
  if (minutos < 60) return `hace ${minutos} min`;
  const horas = Math.round(minutos / 60);
  if (horas < 24) return `hace ${horas} h`;
  return `hace ${Math.round(horas / 24)} d`;
}

function textoEstado(sync) {
  const { estado, ultimaSync, error } = sync;
  if (estado === "sincronizando") return "Sincronizando…";
  if (estado === "ok") return `Conectado · última sincronización ${hace(ultimaSync)}`;
  if (estado === "error") {
    return `Sin conexión: ${error}${ultimaSync ? ` · última ${hace(ultimaSync)}` : ""}`;
  }
  return "Escribe la URL y el código, y pulsa «Guardar y conectar».";
}

function colorEstado(sync) {
  if (sync.estado === "ok") return colors.green;
  if (sync.estado === "error") return colors.red;
  if (sync.estado === "sincronizando") return colors.amber;
  return colors.muted;
}

export function AjustesScreen() {
  const { data, acciones, sync } = useStore();
  const [monto, setMonto] = useState(String(data.ajustes.montoSugerido ?? ""));
  const [permiso, setPermiso] = useState(null);
  const [urlSync, setUrlSync] = useState(sync.config?.url || "");
  const [codigoSync, setCodigoSync] = useState(sync.config?.codigo || "");
  const [respaldo, setRespaldo] = useState({ visible: false, modo: "exportar", texto: "" });

  useEffect(() => {
    notificaciones.permisoActual().then(setPermiso);
  }, []);

  async function cambiarNotificaciones(valor) {
    if (!valor) {
      acciones.guardarAjustes({ notificaciones: false });
      return;
    }
    const concedido = await notificaciones.pedirPermiso();
    setPermiso(concedido);
    if (!concedido) {
      Alert.alert(
        "Permiso de notificaciones",
        "RUSSAPP necesita permiso para avisarte de los vencimientos. Puedes activarlo en los ajustes del teléfono."
      );
      return;
    }
    acciones.guardarAjustes({ notificaciones: true });
  }

  function guardarMonto() {
    const valor = Number(String(monto).replace(",", "."));
    if (Number.isFinite(valor) && valor >= 0) {
      acciones.guardarAjustes({ montoSugerido: valor });
    } else {
      setMonto(String(data.ajustes.montoSugerido ?? ""));
    }
  }

  function confirmarBorrado() {
    Alert.alert(
      "Borrar todos los datos",
      "Se eliminarán todos los atletas y pagos. Esta acción no se puede deshacer.",
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Borrar todo", style: "destructive", onPress: () => acciones.borrarDatos() },
      ]
    );
  }

  function conectar() {
    const url = String(urlSync).trim().replace(/\/+$/, "");
    const codigo = String(codigoSync).trim();
    if (!/^https?:\/\/.+/i.test(url)) {
      Alert.alert("URL inválida", "Escribe la dirección del servidor, por ejemplo https://russapp-sync.onrender.com");
      return;
    }
    if (!/^[A-Za-z0-9][A-Za-z0-9_-]{5,63}$/.test(codigo)) {
      Alert.alert(
        "Código inválido",
        "Usa al menos 6 letras, números, - o _. Debe ser el mismo código en los dos teléfonos."
      );
      return;
    }
    setUrlSync(url);
    setCodigoSync(codigo);
    sync.guardarConfig({ url, codigo, activo: true });
  }

  async function compartir() {
    const config = sync.config || {};
    if (!config.url || !config.codigo) {
      Alert.alert("Sin configuración", "Primero escribe la URL y el código, y pulsa «Guardar y conectar».");
      return;
    }
    try {
      await Share.share({
        message:
          `RUSSAPP · conexión del equipo\n` +
          `Servidor: ${config.url}\n` +
          `Código: ${config.codigo}\n\n` +
          `En el otro teléfono: abre RUSSAPP → Ajustes → Sincronización entre teléfonos y pega estos datos.`,
      });
    } catch (error) {
      // El usuario canceló el compartir.
    }
  }

  function abrirExportar() {
    const paquete = {
      app: "RUSSAPP",
      version: APP_VERSION,
      exportadoEn: new Date().toISOString(),
      datos: data,
    };
    setRespaldo({ visible: true, modo: "exportar", texto: JSON.stringify(paquete, null, 2) });
  }

  function abrirImportar() {
    setRespaldo({ visible: true, modo: "importar", texto: "" });
  }

  async function compartirRespaldo() {
    try {
      await Share.share({ message: respaldo.texto });
    } catch (error) {
      // El usuario canceló el compartir.
    }
  }

  function restaurarRespaldo() {
    let paquete;
    try {
      paquete = JSON.parse(respaldo.texto);
    } catch (error) {
      Alert.alert("Respaldo inválido", "El texto pegado no es un respaldo de RUSSAPP. Cópialo completo e intenta de nuevo.");
      return;
    }
    const datos = paquete && paquete.datos ? paquete.datos : paquete;
    if (!datos || !Array.isArray(datos.atletas) || !Array.isArray(datos.pagos)) {
      Alert.alert("Respaldo inválido", "Ese texto no contiene atletas ni pagos de RUSSAPP.");
      return;
    }
    Alert.alert(
      "Restaurar respaldo",
      `Se agregarán ${datos.atletas.length} atletas y ${datos.pagos.length} pagos a este teléfono. Lo que ya tienes no se borra.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Restaurar",
          onPress: () => {
            acciones.importarRespaldo(datos);
            setRespaldo((actual) => ({ ...actual, visible: false }));
            Alert.alert("Listo", "Respaldo restaurado. Si tienes sincronización activa, también llegará al otro teléfono.");
          },
        },
      ]
    );
  }

  return (
    <ScrollView
      style={estilos.pantalla}
      contentContainerStyle={estilos.contenido}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={estilos.titulo}>Ajustes</Text>

      <View style={estilos.card}>
        <Text style={estilos.cardTitulo}>Recordatorios</Text>
        <View style={estilos.fila}>
          <View style={{ flex: 1 }}>
            <Text style={estilos.nombre}>Notificaciones</Text>
            <Text style={estilos.desc}>Avisos de vencimiento en el teléfono</Text>
          </View>
          <Switch
            value={data.ajustes.notificaciones !== false}
            onValueChange={cambiarNotificaciones}
            trackColor={{ false: "#CBD5E1", true: colors.primary }}
            thumbColor="#FFFFFF"
          />
        </View>
        <View style={estilos.divisor} />
        <View style={estilos.fila}>
          <View style={{ flex: 1 }}>
            <Text style={estilos.nombre}>Avisar antes</Text>
            <Text style={estilos.desc}>Días de anticipación antes del vencimiento</Text>
          </View>
          <Stepper
            valor={Number(data.ajustes.diasAviso) || 3}
            min={1}
            max={7}
            onCambiar={(valor) => acciones.guardarAjustes({ diasAviso: valor })}
            formatear={(valor) => `${valor} d`}
          />
        </View>
        {permiso === false ? (
          <Text style={estilos.avisoPermiso}>El permiso de notificaciones está apagado en el sistema.</Text>
        ) : null}
      </View>

      <View style={estilos.card}>
        <Text style={estilos.cardTitulo}>Valores por defecto</Text>
        <View style={estilos.fila}>
          <View style={{ flex: 1 }}>
            <Text style={estilos.nombre}>Mensualidad sugerida</Text>
            <Text style={estilos.desc}>Se usa al crear una atleta nueva</Text>
          </View>
          <View style={estilos.montoBox}>
            <Text style={estilos.montoPrefijo}>$</Text>
            <TextInput
              value={monto}
              onChangeText={setMonto}
              keyboardType="numeric"
              style={estilos.montoInput}
              onEndEditing={guardarMonto}
            />
          </View>
        </View>
        <View style={estilos.divisor} />
        <View style={estilos.fila}>
          <View style={{ flex: 1 }}>
            <Text style={estilos.nombre}>Moneda</Text>
            <Text style={estilos.desc}>Pesos colombianos, sin centavos</Text>
          </View>
          <Text style={estilos.moneda}>COP</Text>
        </View>
      </View>

      <View style={estilos.card}>
        <Text style={estilos.cardTitulo}>Categorías y sedes</Text>
        <ListaEditable
          titulo="Categorías"
          descripcion="Aparecen como atajos al crear o editar un atleta."
          placeholder="Ej. Sub-13"
          items={data.ajustes.categorias || []}
          onCambiar={(categorias) => acciones.guardarAjustes({ categorias })}
        />
        <View style={estilos.divisor} />
        <ListaEditable
          titulo="Sedes"
          descripcion="Cada sede es un apartado en la pantalla de Atletas."
          placeholder="Ej. Sede Centro"
          items={data.ajustes.sedes || []}
          onCambiar={(sedes) => acciones.guardarAjustes({ sedes })}
        />
      </View>

      <View style={estilos.card}>
        <Text style={estilos.cardTitulo}>Sincronización entre teléfonos</Text>
        <Text style={estilos.desc}>
          Conecta el teléfono del entrenador y el de recepción con la misma URL y el mismo código. Los cambios
          aparecen en segundos en ambos.
        </Text>
        <Campo
          etiqueta="URL del servidor"
          value={urlSync}
          onChangeText={setUrlSync}
          placeholder="https://russapp-sync.onrender.com"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
        />
        <Campo
          etiqueta="Código del equipo"
          value={codigoSync}
          onChangeText={setCodigoSync}
          placeholder="ej. russ-voleibol-2026"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Boton titulo="Guardar y conectar" icono="link-outline" onPress={conectar} />
        <View style={estilos.fila}>
          <Boton
            titulo="Sincronizar ahora"
            variante="suave"
            icono="sync-outline"
            pequeno
            onPress={() => sync.sincronizarAhora({ url: urlSync, codigo: codigoSync, activo: true })}
            estilo={{ flex: 1 }}
          />
          <Boton titulo="Compartir" variante="claro" icono="share-outline" pequeno onPress={compartir} estilo={{ flex: 1 }} />
        </View>
        <View style={estilos.fila}>
          <View style={{ flex: 1 }}>
            <Text style={estilos.nombre}>Sincronización activa</Text>
            <Text style={estilos.desc}>Pausa la conexión sin borrar la configuración</Text>
          </View>
          <Switch
            value={sync.config?.activo !== false}
            onValueChange={(valor) => sync.guardarConfig({ activo: valor })}
            trackColor={{ false: "#CBD5E1", true: colors.primary }}
            thumbColor="#FFFFFF"
          />
        </View>
        <View style={estilos.estadoFila}>
          <View style={[estilos.punto, { backgroundColor: colorEstado(sync.estado) }]} />
          <Text style={estilos.estadoTexto}>{textoEstado(sync.estado)}</Text>
        </View>
      </View>

      <View style={estilos.card}>
        <Text style={estilos.cardTitulo}>Datos</Text>
        <Text style={estilos.desc}>
          {data.atletas.length} atletas · {data.pagos.length} pagos registrados
        </Text>
        <Text style={estilos.desc}>
          Se guarda en este teléfono; con la sincronización activa, también en los teléfonos del equipo.
        </Text>
        <View style={estilos.fila}>
          <Boton
            titulo="Exportar respaldo"
            variante="suave"
            icono="share-outline"
            pequeno
            onPress={abrirExportar}
            estilo={{ flex: 1 }}
          />
          <Boton
            titulo="Importar respaldo"
            variante="claro"
            icono="download-outline"
            pequeno
            onPress={abrirImportar}
            estilo={{ flex: 1 }}
          />
        </View>
        <Boton
          titulo="Borrar todos los datos"
          variante="peligro"
          icono="trash-outline"
          onPress={confirmarBorrado}
          estilo={{ marginTop: 6 }}
        />
      </View>

      <View style={estilos.card}>
        <Text style={estilos.cardTitulo}>Acerca de</Text>
        <Text style={estilos.nombre}>RUSSAPP · versión {APP_VERSION}</Text>
        <Text style={estilos.desc}>Gestión de atletas, sedes y mensualidades para entrenadores de voleibol.</Text>
      </View>

      <Hoja
        visible={respaldo.visible}
        onClose={() => setRespaldo((actual) => ({ ...actual, visible: false }))}
        titulo={respaldo.modo === "exportar" ? "Exportar respaldo" : "Importar respaldo"}
        footer={
          respaldo.modo === "exportar" ? (
            <Boton titulo="Compartir respaldo" icono="share-outline" onPress={compartirRespaldo} />
          ) : (
            <Boton titulo="Restaurar respaldo" icono="download-outline" onPress={restaurarRespaldo} />
          )
        }
      >
        <Text style={estilos.desc}>
          {respaldo.modo === "exportar"
            ? "Copia este texto o compártelo (WhatsApp, correo, notas) para guardarlo. Sirve para recuperar los datos si cambias de teléfono."
            : "Pega aquí el texto completo de un respaldo de RUSSAPP. Se agrega a lo que ya tienes: no se borra nada."}
        </Text>
        <Campo
          multilinea
          value={respaldo.texto}
          onChangeText={(texto) => setRespaldo((actual) => ({ ...actual, texto }))}
          editable={respaldo.modo === "importar"}
          placeholder='{"app":"RUSSAPP", ...}'
          autoCapitalize="none"
          autoCorrect={false}
          estilo={{ minHeight: 150, fontSize: 12 }}
        />
      </Hoja>
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1 },
  contenido: { padding: 16, paddingBottom: 28, gap: 12 },
  titulo: { fontSize: 24, fontWeight: "900", color: colors.text, letterSpacing: -0.5 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 10,
  },
  cardTitulo: { fontSize: 15, fontWeight: "900", color: colors.text },
  fila: { flexDirection: "row", alignItems: "center", gap: 10 },
  nombre: { fontSize: 13.5, fontWeight: "800", color: colors.text },
  desc: { fontSize: 12, color: colors.muted, marginTop: 1, lineHeight: 17 },
  divisor: { height: 1, backgroundColor: colors.border },
  avisoPermiso: { fontSize: 11.5, color: colors.amber, fontWeight: "700" },
  estadoFila: { flexDirection: "row", alignItems: "center", gap: 7 },
  punto: { width: 9, height: 9, borderRadius: 5 },
  estadoTexto: { flex: 1, fontSize: 12, color: colors.muted, fontWeight: "700", lineHeight: 17 },
  montoBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    paddingHorizontal: 10,
    minWidth: 92,
  },
  montoPrefijo: { fontSize: 14, fontWeight: "800", color: colors.muted, marginRight: 4 },
  montoInput: { flex: 1, fontSize: 15, fontWeight: "800", color: colors.text, paddingVertical: 8 },
  moneda: { fontSize: 13, fontWeight: "900", color: colors.primaryDeep },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
  },
  chipTexto: { fontSize: 12.5, fontWeight: "700", color: colors.text },
  agregarFila: { flexDirection: "row", alignItems: "center", gap: 8 },
  agregarInput: {
    flex: 1,
    minHeight: 40,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    color: colors.text,
    paddingHorizontal: 12,
    fontSize: 13.5,
  },
});
