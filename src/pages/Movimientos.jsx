import { useEffect, useMemo, useState } from "react";
import { supabase } from "../services/supabase";
import MovimientoForm from "../components/MovimientoForm";

const ZONA_HORARIA = "America/Lima";
const DESFASE_LIMA = "-05:00";

function Icon({ name, className = "h-5 w-5" }) {
  const props = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2.1,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    className,
    "aria-hidden": true,
  };

  const icons = {
    movement: (
      <>
        <path d="M4 17 10 11l4 4 6-8" />
        <path d="M15 7h5v5" />
      </>
    ),
    income: (
      <>
        <path d="M12 19V5" />
        <path d="m6 11 6-6 6 6" />
      </>
    ),
    expense: (
      <>
        <path d="M12 5v14" />
        <path d="m18 13-6 6-6-6" />
      </>
    ),
    transfer: (
      <>
        <path d="M4 7h14" />
        <path d="m14 3 4 4-4 4" />
        <path d="M20 17H6" />
        <path d="m10 13-4 4 4 4" />
      </>
    ),
    wallet: (
      <>
        <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18a2 2 0 0 1 2 2v12H6.5A2.5 2.5 0 0 1 4 16.5Z" />
        <path d="M4 9h16" />
        <path d="M16 13h4" />
      </>
    ),
    list: (
      <>
        <path d="M8 6h12" />
        <path d="M8 12h12" />
        <path d="M8 18h12" />
        <path d="M4 6h.01" />
        <path d="M4 12h.01" />
        <path d="M4 18h.01" />
      </>
    ),
    filter: <path d="M4 5h16l-6.5 7.2V18l-3 1.5v-7.3Z" />,
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    edit: (
      <>
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
      </>
    ),
    trash: (
      <>
        <path d="M3 6h18" />
        <path d="M8 6V4h8v2" />
        <path d="M19 6 18 21H6L5 6" />
        <path d="M10 11v5" />
        <path d="M14 11v5" />
      </>
    ),
    close: (
      <>
        <path d="m6 6 12 12" />
        <path d="m18 6-12 12" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4" />
        <path d="M8 3v4" />
        <path d="M3 10h18" />
      </>
    ),
  };

  return <svg {...props}>{icons[name]}</svg>;
}

const statThemes = {
  income: {
    border: "border-emerald-500/40",
    icon: "border-emerald-400/35 bg-emerald-500/16 text-emerald-300",
    value: "text-emerald-300",
    detail: "text-emerald-400/85",
  },
  expense: {
    border: "border-red-500/40",
    icon: "border-red-400/35 bg-red-500/16 text-red-300",
    value: "text-red-300",
    detail: "text-red-400/85",
  },
  balance: {
    border: "border-violet-500/40",
    icon: "border-violet-400/35 bg-violet-500/16 text-violet-300",
    value: "text-violet-300",
    detail: "text-violet-400/85",
  },
  count: {
    border: "border-blue-500/40",
    icon: "border-blue-400/35 bg-blue-500/16 text-blue-300",
    value: "text-blue-300",
    detail: "text-blue-400/85",
  },
};

function StatCard({ type, title, value, detail, icon }) {
  const theme = statThemes[type];

  return (
    <article
      className={`min-h-[128px] rounded-[30px] border-2 bg-[#080c14]/68 px-7 py-5 backdrop-blur-xl transition duration-300 hover:-translate-y-1 ${theme.border}`}
    >
      <div className="flex items-start gap-4">
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 ${theme.icon}`}
        >
          <Icon name={icon} className="h-[18px] w-[18px]" />
        </div>
        <div className="min-w-0 flex-1 pt-0.5">
          <p className="text-[15px] font-semibold text-slate-200">{title}</p>
          <p
            className={`mt-2 truncate text-[20px] font-black leading-none tracking-[-0.03em] ${theme.value}`}
          >
            {value}
          </p>
          <p className={`mt-3 text-[13px] leading-5 ${theme.detail}`}>
            {detail}
          </p>
        </div>
      </div>
    </article>
  );
}

function obtenerRelacion(relacion) {
  if (Array.isArray(relacion)) return relacion[0] || null;
  return relacion || null;
}

function normalizarMoneda(moneda) {
  return String(moneda || "PEN").trim().toUpperCase() === "USD"
    ? "USD"
    : "PEN";
}

function simboloMoneda(moneda) {
  return normalizarMoneda(moneda) === "USD" ? "$" : "S/";
}

function esTransferencia(movimiento) {
  if (movimiento?.transferencia_id) return true;

  return String(movimiento?.descripcion || "")
    .trim()
    .toLowerCase()
    .startsWith("transferencia");
}

function extraerNotaTransferencia(descripcion) {
  return String(descripcion || "")
    .replace(/^Transferencia\s+(enviada|recibida)\s*/i, "")
    .replace(/^·\s*/, "")
    .replace(/^Cambio\s+1\s+USD\s*=\s*S\/\s*[\d.,]+\s*/i, "")
    .replace(/^·\s*/, "")
    .trim();
}

function obtenerPartesLima(fecha = new Date()) {
  const partes = new Intl.DateTimeFormat("en-GB", {
    timeZone: ZONA_HORARIA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(fecha);

  const resultado = {};
  partes.forEach((parte) => {
    if (parte.type !== "literal") resultado[parte.type] = parte.value;
  });
  return resultado;
}

function obtenerFechaActualLima() {
  const partes = obtenerPartesLima();
  return `${partes.year}-${partes.month}-${partes.day}`;
}

function obtenerHoraActualLima() {
  const partes = obtenerPartesLima();
  return `${partes.hour}:${partes.minute}:${partes.second}`;
}

function convertirMovimientoAFechaLocal(movimiento) {
  if (!movimiento?.fecha) return null;

  const fecha = String(movimiento.fecha).slice(0, 10);
  const coincidencia = String(movimiento.hora || "00:00:00").match(
    /^(\d{1,2}):(\d{2})(?::(\d{2}))?/
  );
  const hora = String(Number(coincidencia?.[1] || 0)).padStart(2, "0");
  const minutos = String(Number(coincidencia?.[2] || 0)).padStart(2, "0");
  const segundos = String(Number(coincidencia?.[3] || 0)).padStart(2, "0");
  const fechaUtc = new Date(`${fecha}T${hora}:${minutos}:${segundos}Z`);

  return Number.isNaN(fechaUtc.getTime()) ? null : fechaUtc;
}

function fechaMovimientoParaInput(movimiento) {
  const fechaLocal = convertirMovimientoAFechaLocal(movimiento);
  if (!fechaLocal) return obtenerFechaActualLima();
  const partes = obtenerPartesLima(fechaLocal);
  return `${partes.year}-${partes.month}-${partes.day}`;
}

function horaMovimientoLocal(movimiento) {
  const fechaLocal = convertirMovimientoAFechaLocal(movimiento);
  if (!fechaLocal) return obtenerHoraActualLima();
  const partes = obtenerPartesLima(fechaLocal);
  return `${partes.hour}:${partes.minute}:${partes.second}`;
}

function convertirFechaHoraLimaAUtc(fechaLima, horaLima) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(fechaLima || ""))) return null;

  const coincidencia = String(horaLima || "00:00:00").match(
    /^(\d{1,2}):(\d{2})(?::(\d{2}))?/
  );
  const hora = String(Number(coincidencia?.[1] || 0)).padStart(2, "0");
  const minutos = String(Number(coincidencia?.[2] || 0)).padStart(2, "0");
  const segundos = String(Number(coincidencia?.[3] || 0)).padStart(2, "0");
  const instante = new Date(
    `${fechaLima}T${hora}:${minutos}:${segundos}${DESFASE_LIMA}`
  );

  if (Number.isNaN(instante.getTime())) return null;
  const iso = instante.toISOString();
  return { fecha: iso.slice(0, 10), hora: iso.slice(11, 19) };
}

function formatearMonto(valor) {
  return Number(valor || 0).toLocaleString("es-PE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatearDinero(valor, moneda = "PEN") {
  return `${simboloMoneda(moneda)} ${formatearMonto(valor)}`;
}

function formatearFechaMovimiento(movimiento) {
  const fechaLocal = convertirMovimientoAFechaLocal(movimiento);
  if (!fechaLocal) return "Sin fecha";

  return new Intl.DateTimeFormat("es-PE", {
    timeZone: ZONA_HORARIA,
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(fechaLocal);
}

function formatearHoraMovimiento(movimiento) {
  const fechaLocal = convertirMovimientoAFechaLocal(movimiento);
  if (!fechaLocal) return "";

  return new Intl.DateTimeFormat("es-PE", {
    timeZone: ZONA_HORARIA,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    hourCycle: "h23",
  }).format(fechaLocal);
}

function getRpcErrorMessage(error) {
  const detalle = [error?.message, error?.details, error?.hint, error?.code]
    .filter(Boolean)
    .join(" ")
    .toUpperCase();

  if (detalle.includes("SALDO_INSUFICIENTE")) {
    return "La cuenta de origen no tiene saldo suficiente";
  }
  if (detalle.includes("CUENTAS_IGUALES")) {
    return "La cuenta de origen y destino deben ser diferentes";
  }
  if (detalle.includes("TIPO_CAMBIO_REQUERIDO")) {
    return "Ingresa el tipo de cambio para convertir entre soles y dólares";
  }
  if (detalle.includes("TIPO_CAMBIO_INVALIDO")) {
    return "Ingresa un tipo de cambio válido mayor que cero";
  }
  if (detalle.includes("CUENTA_NO_DISPONIBLE")) {
    return "Una de las cuentas no está disponible";
  }
  if (detalle.includes("MOVIMIENTO_NO_ENCONTRADO")) {
    return "El movimiento ya no está disponible";
  }
  if (detalle.includes("MOVIMIENTO_ES_TRANSFERENCIA")) {
    return "Esta operación debe gestionarse como una transferencia completa";
  }
  if (detalle.includes("TIPO_MOVIMIENTO_INVALIDO")) {
    return "Selecciona un tipo de movimiento válido";
  }
  if (detalle.includes("CATEGORIA_REQUERIDA")) {
    return "Selecciona una categoría para el gasto";
  }
  if (detalle.includes("CATEGORIA_NO_DISPONIBLE")) {
    return "La categoría seleccionada ya no está disponible";
  }
  if (detalle.includes("TRANSFERENCIA_NO_ENCONTRADA")) {
    return "La transferencia ya no está disponible";
  }
  if (detalle.includes("TRANSFERENCIA_INCOMPLETA")) {
    return "La transferencia está incompleta y no puede modificarse";
  }
  if (detalle.includes("FECHA_INVALIDA")) {
    return "Selecciona una fecha válida";
  }
  if (detalle.includes("USUARIO_NO_AUTENTICADO")) {
    return "Tu sesión terminó. Vuelve a iniciar sesión";
  }
  return "Ocurrió un error. Inténtalo nuevamente";
}

function Movimientos() {
  const [movimientos, setMovimientos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [cuentas, setCuentas] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [filtroTipo, setFiltroTipo] = useState("TODOS");
  const [filtroCategoria, setFiltroCategoria] = useState("");
  const [filtroCuenta, setFiltroCuenta] = useState("");

  const [editando, setEditando] = useState(null);
  const [tipoEdit, setTipoEdit] = useState("GASTO");
  const [monto, setMonto] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [categoriaEdit, setCategoriaEdit] = useState("");
  const [cuentaEdit, setCuentaEdit] = useState("");
  const [fechaEdit, setFechaEdit] = useState(obtenerFechaActualLima());
  const [horaLocalEdit, setHoraLocalEdit] = useState(obtenerHoraActualLima());

  const [transferenciaEditando, setTransferenciaEditando] = useState(null);
  const [transferenciaEdicion, setTransferenciaEdicion] = useState({
    origen: "",
    destino: "",
    monto: "",
    descripcion: "",
    fecha: obtenerFechaActualLima(),
    horaLocal: obtenerHoraActualLima(),
  });
  const [tipoCambioEdit, setTipoCambioEdit] = useState("");
  const [cargandoTransferencia, setCargandoTransferencia] = useState(false);
  const [guardandoTransferencia, setGuardandoTransferencia] = useState(false);
  const [eliminandoTransferenciaId, setEliminandoTransferenciaId] =
    useState(null);

  const [mensaje, setMensaje] = useState("");
  const [tipoMensaje, setTipoMensaje] = useState("success");
  const [guardandoEdicion, setGuardandoEdicion] = useState(false);
  const [eliminandoId, setEliminandoId] = useState(null);

  const fechaMaxima = obtenerFechaActualLima();

  useEffect(() => {
    cargarDatos();
  }, []);

  function mostrarMensaje(texto, tipo = "success") {
    setMensaje(texto);
    setTipoMensaje(tipo);
    window.setTimeout(() => setMensaje(""), 3500);
  }

  async function cargarDatos() {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const [resultadoMovimientos, resultadoCategorias, resultadoCuentas] =
      await Promise.all([
        supabase
          .from("movimientos")
          .select(`
            id,
            tipo,
            monto,
            descripcion,
            fecha,
            hora,
            transferencia_id,
            tipo_cambio,
            categoria_id,
            cuenta_id,
            categorias(nombre,color),
            cuentas(nombre,moneda)
          `)
          .eq("usuario_id", user.id)
          .order("fecha", { ascending: false })
          .order("hora", { ascending: false }),
        supabase
          .from("categorias")
          .select("*")
          .or(`usuario_id.is.null,usuario_id.eq.${user.id}`)
          .order("nombre"),
        supabase
          .from("cuentas")
          .select("*")
          .eq("usuario_id", user.id)
          .order("nombre"),
      ]);

    if (resultadoMovimientos.error) {
      console.log(resultadoMovimientos.error);
      mostrarMensaje("No se pudieron cargar los movimientos", "error");
      return;
    }

    if (resultadoCategorias.error) console.log(resultadoCategorias.error);
    if (resultadoCuentas.error) console.log(resultadoCuentas.error);

    setMovimientos(resultadoMovimientos.data || []);
    setCategorias(resultadoCategorias.data || []);
    setCuentas(resultadoCuentas.data || []);
  }

  const movimientosFiltrados = useMemo(() => {
    let lista = [...movimientos];

    if (busqueda.trim()) {
      const texto = busqueda.trim().toLowerCase();
      lista = lista.filter((mov) => {
        const categoria = obtenerRelacion(mov.categorias);
        const cuenta = obtenerRelacion(mov.cuentas);
        return (
          mov.descripcion?.toLowerCase().includes(texto) ||
          categoria?.nombre?.toLowerCase().includes(texto) ||
          cuenta?.nombre?.toLowerCase().includes(texto) ||
          (esTransferencia(mov) && "transferencia".includes(texto))
        );
      });
    }

    if (filtroTipo === "TRANSFERENCIA") {
      lista = lista.filter(esTransferencia);
    } else if (filtroTipo !== "TODOS") {
      lista = lista.filter(
        (mov) => !esTransferencia(mov) && mov.tipo === filtroTipo
      );
    }

    if (filtroCategoria) {
      lista = lista.filter(
        (mov) => String(mov.categoria_id) === String(filtroCategoria)
      );
    }
    if (filtroCuenta) {
      lista = lista.filter(
        (mov) => String(mov.cuenta_id) === String(filtroCuenta)
      );
    }
    return lista;
  }, [movimientos, busqueda, filtroTipo, filtroCategoria, filtroCuenta]);

  const movimientosRealesFiltrados = useMemo(
    () => movimientosFiltrados.filter((mov) => !esTransferencia(mov)),
    [movimientosFiltrados]
  );

  const cantidadTransferencias = useMemo(() => {
    const referencias = new Set();
    movimientosFiltrados.forEach((mov) => {
      if (esTransferencia(mov)) {
        referencias.add(mov.transferencia_id || `antigua-${mov.id}`);
      }
    });
    return referencias.size;
  }, [movimientosFiltrados]);

  const movimientosHistorial = useMemo(() => {
    const paresTransferencia = new Map();

    movimientos.forEach((movimiento) => {
      if (!movimiento.transferencia_id) return;

      const referencia = movimiento.transferencia_id;
      const par = paresTransferencia.get(referencia) || {
        salida: null,
        entrada: null,
      };

      if (movimiento.tipo === "GASTO") par.salida = movimiento;
      if (movimiento.tipo === "INGRESO") par.entrada = movimiento;
      paresTransferencia.set(referencia, par);
    });

    const transferenciasAgregadas = new Set();
    const resultado = [];

    movimientosFiltrados.forEach((movimiento) => {
      if (!movimiento.transferencia_id) {
        resultado.push(movimiento);
        return;
      }

      const referencia = movimiento.transferencia_id;
      if (transferenciasAgregadas.has(referencia)) return;

      transferenciasAgregadas.add(referencia);
      const par = paresTransferencia.get(referencia) || {};
      const principal = par.salida || par.entrada || movimiento;

      resultado.push({
        ...principal,
        id: `transferencia-${referencia}`,
        transferencia_id: referencia,
        transferenciaAgrupada: true,
        salidaTransferencia: par.salida || null,
        entradaTransferencia: par.entrada || null,
      });
    });

    return resultado;
  }, [movimientos, movimientosFiltrados]);

  const resumen = useMemo(() => {
    let ingresos = 0;
    let gastos = 0;
    movimientosRealesFiltrados.forEach((mov) => {
      const valor = Number(mov.monto || 0);
      if (mov.tipo === "INGRESO") ingresos += valor;
      if (mov.tipo === "GASTO") gastos += valor;
    });
    return {
      ingresos,
      gastos,
      balance: ingresos - gastos,
      cantidad: movimientosRealesFiltrados.length,
    };
  }, [movimientosRealesFiltrados]);

  const mayorGasto = useMemo(
    () =>
      movimientosRealesFiltrados
        .filter((mov) => mov.tipo === "GASTO")
        .sort((a, b) => Number(b.monto) - Number(a.monto))[0] || null,
    [movimientosRealesFiltrados]
  );

  const ultimoIngreso = useMemo(
    () =>
      movimientosRealesFiltrados.find((mov) => mov.tipo === "INGRESO") ||
      null,
    [movimientosRealesFiltrados]
  );

  const cuentaOrigenTransferencia = useMemo(
    () =>
      cuentas.find(
        (cuenta) => cuenta.id === transferenciaEdicion.origen
      ) || null,
    [cuentas, transferenciaEdicion.origen]
  );

  const cuentaDestinoTransferencia = useMemo(
    () =>
      cuentas.find(
        (cuenta) => cuenta.id === transferenciaEdicion.destino
      ) || null,
    [cuentas, transferenciaEdicion.destino]
  );

  const requiereConversion = Boolean(
    cuentaOrigenTransferencia &&
      cuentaDestinoTransferencia &&
      normalizarMoneda(cuentaOrigenTransferencia.moneda) !==
        normalizarMoneda(cuentaDestinoTransferencia.moneda)
  );

  const montoConvertido = useMemo(() => {
    if (!requiereConversion) return null;
    const cantidad = Number(transferenciaEdicion.monto);
    const cambio = Number(tipoCambioEdit);
    if (cantidad <= 0 || cambio <= 0) return null;

    const origen = normalizarMoneda(cuentaOrigenTransferencia?.moneda);
    return origen === "USD"
      ? Number((cantidad * cambio).toFixed(2))
      : Number((cantidad / cambio).toFixed(2));
  }, [
    requiereConversion,
    transferenciaEdicion.monto,
    tipoCambioEdit,
    cuentaOrigenTransferencia,
  ]);

  function editarMovimiento(mov) {
    setEditando(mov);
    setTipoEdit(mov.tipo);
    setMonto(String(mov.monto ?? ""));
    setDescripcion(mov.descripcion || "");
    setCategoriaEdit(mov.categoria_id || "");
    setCuentaEdit(mov.cuenta_id || "");
    setFechaEdit(fechaMovimientoParaInput(mov));
    setHoraLocalEdit(horaMovimientoLocal(mov));
  }

  function cerrarEdicion() {
    setEditando(null);
    setTipoEdit("GASTO");
    setMonto("");
    setDescripcion("");
    setCategoriaEdit("");
    setCuentaEdit("");
    setFechaEdit(obtenerFechaActualLima());
    setHoraLocalEdit(obtenerHoraActualLima());
  }

  async function guardarEdicion(event) {
    event.preventDefault();
    if (!editando || guardandoEdicion) return;

    const valorMonto = Number(monto);
    if (!Number.isFinite(valorMonto) || valorMonto <= 0) {
      mostrarMensaje("Monto inválido", "error");
      return;
    }
    if (!cuentaEdit) {
      mostrarMensaje("Selecciona una cuenta", "error");
      return;
    }
    if (tipoEdit === "GASTO" && !categoriaEdit) {
      mostrarMensaje("Selecciona una categoría", "error");
      return;
    }
    if (!fechaEdit || fechaEdit > fechaMaxima) {
      mostrarMensaje("Selecciona una fecha válida", "error");
      return;
    }

    const fechaHoraUtc = convertirFechaHoraLimaAUtc(fechaEdit, horaLocalEdit);
    if (!fechaHoraUtc) {
      mostrarMensaje("La fecha seleccionada no es válida", "error");
      return;
    }

    setGuardandoEdicion(true);
    try {
      const { error } = await supabase.rpc("editar_movimiento", {
        p_movimiento_id: String(editando.id),
        p_tipo: tipoEdit,
        p_monto: Number(valorMonto.toFixed(2)),
        p_descripcion: descripcion.trim(),
        p_categoria_id: categoriaEdit ? String(categoriaEdit) : null,
        p_cuenta_id: String(cuentaEdit),
        p_fecha: fechaHoraUtc.fecha,
        p_hora: fechaHoraUtc.hora,
      });

      if (error) {
        console.log(error);
        mostrarMensaje(getRpcErrorMessage(error), "error");
        return;
      }

      cerrarEdicion();
      mostrarMensaje("Movimiento actualizado correctamente");
      await cargarDatos();
    } finally {
      setGuardandoEdicion(false);
    }
  }

  async function eliminarMovimiento(movimiento) {
    if (!movimiento || eliminandoId) return;
    if (!window.confirm("¿Eliminar este movimiento?")) return;

    setEliminandoId(movimiento.id);
    try {
      const { error } = await supabase.rpc("eliminar_movimiento", {
        p_movimiento_id: String(movimiento.id),
      });

      if (error) {
        console.log(error);
        mostrarMensaje(getRpcErrorMessage(error), "error");
        return;
      }

      mostrarMensaje("Movimiento eliminado correctamente");
      await cargarDatos();
    } finally {
      setEliminandoId(null);
    }
  }

  async function abrirEdicionTransferencia(movimiento) {
    if (!movimiento?.transferencia_id) {
      mostrarMensaje(
        "Esta transferencia antigua no tiene una referencia vinculada",
        "error"
      );
      return;
    }
    if (cargandoTransferencia) return;

    setCargandoTransferencia(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("movimientos")
        .select(
          "id,tipo,monto,descripcion,cuenta_id,fecha,hora,transferencia_id,tipo_cambio"
        )
        .eq("usuario_id", user.id)
        .eq("transferencia_id", movimiento.transferencia_id);

      if (error) {
        mostrarMensaje("No se pudo cargar la transferencia", "error");
        return;
      }

      const salida = data?.find((item) => item.tipo === "GASTO");
      const entrada = data?.find((item) => item.tipo === "INGRESO");
      if (!salida || !entrada || data.length !== 2) {
        mostrarMensaje(
          "La transferencia está incompleta y no puede editarse",
          "error"
        );
        return;
      }

      setTransferenciaEditando({
        transferencia_id: movimiento.transferencia_id,
        salida,
        entrada,
      });
      setTransferenciaEdicion({
        origen: salida.cuenta_id,
        destino: entrada.cuenta_id,
        monto: String(salida.monto ?? ""),
        descripcion: extraerNotaTransferencia(salida.descripcion),
        fecha: fechaMovimientoParaInput(salida),
        horaLocal: horaMovimientoLocal(salida),
      });
      setTipoCambioEdit(
        salida.tipo_cambio == null ? "" : String(salida.tipo_cambio)
      );
    } finally {
      setCargandoTransferencia(false);
    }
  }

  function cerrarEdicionTransferencia(forzar = false) {
    if (guardandoTransferencia && !forzar) return;
    setTransferenciaEditando(null);
    setTransferenciaEdicion({
      origen: "",
      destino: "",
      monto: "",
      descripcion: "",
      fecha: obtenerFechaActualLima(),
      horaLocal: obtenerHoraActualLima(),
    });
    setTipoCambioEdit("");
  }

  async function guardarEdicionTransferencia(event) {
    event.preventDefault();
    if (!transferenciaEditando || guardandoTransferencia) return;

    const {
      origen,
      destino,
      monto: montoTransferencia,
      descripcion: descripcionTransferencia,
      fecha,
      horaLocal,
    } = transferenciaEdicion;
    const cantidad = Number(montoTransferencia);
    const cambio = Number(tipoCambioEdit);

    if (!origen || !destino || !fecha) {
      mostrarMensaje("Completa todos los datos de transferencia", "error");
      return;
    }
    if (origen === destino) {
      mostrarMensaje(
        "La cuenta de origen y destino deben ser diferentes",
        "error"
      );
      return;
    }
    if (!Number.isFinite(cantidad) || cantidad <= 0) {
      mostrarMensaje("Ingresa un monto válido", "error");
      return;
    }
    if (fecha > fechaMaxima) {
      mostrarMensaje("La fecha no puede ser futura", "error");
      return;
    }
    if (requiereConversion && (!Number.isFinite(cambio) || cambio <= 0)) {
      mostrarMensaje("Ingresa un tipo de cambio válido", "error");
      return;
    }

    const fechaHoraUtc = convertirFechaHoraLimaAUtc(fecha, horaLocal);
    if (!fechaHoraUtc) {
      mostrarMensaje("Selecciona una fecha válida", "error");
      return;
    }

    setGuardandoTransferencia(true);
    try {
      const { error } = await supabase.rpc("editar_transferencia", {
        p_transferencia_id: transferenciaEditando.transferencia_id,
        p_cuenta_origen: origen,
        p_cuenta_destino: destino,
        p_monto: cantidad,
        p_tipo_cambio: requiereConversion ? cambio : null,
        p_fecha: fechaHoraUtc.fecha,
        p_hora: fechaHoraUtc.hora,
        p_descripcion: descripcionTransferencia.trim() || null,
      });

      if (error) {
        console.log(error);
        mostrarMensaje(getRpcErrorMessage(error), "error");
        return;
      }

      cerrarEdicionTransferencia(true);
      mostrarMensaje("Transferencia actualizada correctamente");
      await cargarDatos();
    } finally {
      setGuardandoTransferencia(false);
    }
  }

  async function eliminarTransferencia(movimiento) {
    if (!movimiento?.transferencia_id || eliminandoTransferenciaId) {
      mostrarMensaje(
        "Esta transferencia antigua no tiene una referencia vinculada",
        "error"
      );
      return;
    }

    const confirmar = window.confirm(
      "¿Eliminar esta transferencia completa? Se eliminarán la salida y la entrada, y se corregirán ambos saldos."
    );
    if (!confirmar) return;

    setEliminandoTransferenciaId(movimiento.transferencia_id);
    try {
      const { error } = await supabase.rpc("eliminar_transferencia", {
        p_transferencia_id: movimiento.transferencia_id,
      });

      if (error) {
        console.log(error);
        mostrarMensaje(getRpcErrorMessage(error), "error");
        return;
      }

      mostrarMensaje("Transferencia eliminada correctamente");
      await cargarDatos();
    } finally {
      setEliminandoTransferenciaId(null);
    }
  }

  const inputClass =
    "h-12 w-full rounded-xl border-2 border-white/14 bg-black/35 px-4 text-sm font-medium text-white outline-none transition placeholder:text-slate-500 focus:border-red-500/55 focus:ring-2 focus:ring-red-500/10 disabled:cursor-not-allowed disabled:opacity-60";

  return (
    <div className="w-full min-w-0">
      <header className="mb-11 flex flex-col gap-6 xl:flex-row xl:items-start xl:justify-between">
        <div className="flex items-start gap-4">
          <div className="mt-0.5 flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-red-500/40 bg-red-500/12 text-red-300">
            <Icon name="movement" className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-[38px] font-black tracking-[-0.05em] text-white">
              Movimientos
            </h1>
            <p className="mt-1.5 text-base font-medium text-slate-300">
              Control total de ingresos, gastos y transferencias.
            </p>
          </div>
        </div>

        <div className="flex w-fit items-center gap-2.5 rounded-full border-2 border-white/14 bg-[#080c14]/62 px-4 py-2.5 text-sm font-semibold text-slate-200 backdrop-blur-xl">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_14px_rgba(52,211,153,0.9)]" />
          Registro financiero activo
        </div>
      </header>

      <section className="mb-16 grid grid-cols-1 gap-7 sm:grid-cols-2 2xl:grid-cols-4">
        <StatCard
          type="income"
          title="Ingresos"
          value={`S/ ${formatearMonto(resumen.ingresos)}`}
          detail="Transferencias internas excluidas"
          icon="income"
        />
        <StatCard
          type="expense"
          title="Gastos"
          value={`S/ ${formatearMonto(resumen.gastos)}`}
          detail="Transferencias internas excluidas"
          icon="expense"
        />
        <StatCard
          type="balance"
          title="Balance"
          value={`S/ ${formatearMonto(resumen.balance)}`}
          detail={
            resumen.balance >= 0
              ? "Balance financiero positivo"
              : "Balance financiero negativo"
          }
          icon="wallet"
        />
        <StatCard
          type="count"
          title="Movimientos reales"
          value={resumen.cantidad}
          detail={`${cantidadTransferencias} transferencias excluidas`}
          icon="list"
        />
      </section>

      <section className="grid grid-cols-1 items-start gap-9 2xl:grid-cols-[minmax(0,1fr)_350px]">
        <MovimientoForm onSaved={cargarDatos} />

        <aside className="h-fit rounded-[30px] border-2 border-white/[0.14] bg-[#080c14]/68 px-7 py-8 backdrop-blur-xl 2xl:sticky 2xl:top-8">
          <div className="mb-8 flex items-start gap-3 border-b border-white/[0.09] pb-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-red-500/28 bg-red-500/10 text-red-300">
              <Icon name="wallet" />
            </div>
            <div>
              <h2 className="text-[16px] font-bold text-white">Resumen</h2>
              <p className="mt-1 text-sm text-slate-400">
                Solo ingresos y gastos reales
              </p>
            </div>
          </div>

          <div className="space-y-8">
            <div>
              <p className="text-sm font-semibold text-slate-400">
                Mayor gasto
              </p>
              <p className="mt-2.5 text-[22px] font-black text-white">
                {mayorGasto
                  ? formatearDinero(
                      mayorGasto.monto,
                      obtenerRelacion(mayorGasto.cuentas)?.moneda
                    )
                  : "S/ 0.00"}
              </p>
              <p className="mt-2.5 text-sm text-red-300">
                {mayorGasto?.descripcion || "Sin gastos registrados"}
              </p>
            </div>
            <div className="h-px bg-white/[0.08]" />
            <div>
              <p className="text-sm font-semibold text-slate-400">
                Último ingreso
              </p>
              <p className="mt-2.5 text-[22px] font-black text-emerald-300">
                {ultimoIngreso
                  ? formatearDinero(
                      ultimoIngreso.monto,
                      obtenerRelacion(ultimoIngreso.cuentas)?.moneda
                    )
                  : "S/ 0.00"}
              </p>
              <p className="mt-2.5 text-sm text-emerald-300/90">
                {ultimoIngreso?.descripcion || "Sin ingresos registrados"}
              </p>
            </div>
            <div className="h-px bg-white/[0.08]" />
            <div>
              <p className="text-sm font-semibold text-slate-400">
                Transferencias internas
              </p>
              <p className="mt-2.5 text-[22px] font-black text-blue-300">
                {cantidadTransferencias}
              </p>
              <p className="mt-2.5 text-sm text-slate-400">
                Ahora puedes editarlas o eliminarlas
              </p>
            </div>
          </div>
        </aside>
      </section>

      <section className="mt-12 rounded-[30px] border-2 border-white/[0.14] bg-[#080c14]/64 px-7 py-8 backdrop-blur-xl sm:px-8">
        <div className="mb-7 flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-red-500/28 bg-red-500/10 text-red-300">
            <Icon name="filter" />
          </div>
          <div>
            <h2 className="text-[17px] font-bold text-white">Filtros</h2>
            <p className="mt-1 text-sm text-slate-400">
              Busca y organiza tus movimientos.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2 2xl:grid-cols-4">
          <div>
            <label className="mb-2.5 block text-sm font-semibold text-slate-300">
              Buscar movimiento
            </label>
            <div className="relative">
              <div className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                <Icon name="search" className="h-4 w-4" />
              </div>
              <input
                value={busqueda}
                onChange={(event) => setBusqueda(event.target.value)}
                placeholder="Buscar descripción..."
                className={`${inputClass} pl-12`}
              />
            </div>
          </div>

          <div>
            <label className="mb-2.5 block text-sm font-semibold text-slate-300">
              Tipo
            </label>
            <select
              value={filtroTipo}
              onChange={(event) => setFiltroTipo(event.target.value)}
              className={inputClass}
            >
              <option value="TODOS">Todos</option>
              <option value="INGRESO">Ingresos reales</option>
              <option value="GASTO">Gastos reales</option>
              <option value="TRANSFERENCIA">Transferencias</option>
            </select>
          </div>

          <div>
            <label className="mb-2.5 block text-sm font-semibold text-slate-300">
              Categoría
            </label>
            <select
              value={filtroCategoria}
              onChange={(event) => setFiltroCategoria(event.target.value)}
              className={inputClass}
            >
              <option value="">Todas</option>
              {categorias.map((categoria) => (
                <option key={categoria.id} value={categoria.id}>
                  {categoria.nombre}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2.5 block text-sm font-semibold text-slate-300">
              Cuenta
            </label>
            <select
              value={filtroCuenta}
              onChange={(event) => setFiltroCuenta(event.target.value)}
              className={inputClass}
            >
              <option value="">Todas</option>
              {cuentas.map((cuenta) => (
                <option key={cuenta.id} value={cuenta.id}>
                  {cuenta.nombre}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="mt-12 overflow-hidden rounded-[30px] border-2 border-white/[0.14] bg-[#080c14]/64 backdrop-blur-xl">
        <div className="flex flex-col gap-4 border-b border-white/[0.09] px-7 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-red-500/28 bg-red-500/10 text-red-300">
              <Icon name="clock" />
            </div>
            <div>
              <h2 className="text-[17px] font-bold text-white">
                Historial financiero
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Ingresos, gastos y transferencias registrados.
              </p>
            </div>
          </div>
          <div className="w-fit rounded-full border-2 border-white/14 bg-white/[0.05] px-4 py-2 text-sm font-semibold text-slate-300">
            {movimientosHistorial.length} operaciones
          </div>
        </div>

        {movimientosHistorial.length === 0 ? (
          <div className="px-7 py-20 text-center text-slate-400">
            No hay movimientos encontrados
          </div>
        ) : (
          <div className="divide-y divide-white/[0.08]">
            {movimientosHistorial.map((mov) => {
              const transferencia = esTransferencia(mov);
              const transferenciaAgrupada = Boolean(
                mov.transferenciaAgrupada
              );
              const salidaTransferencia = mov.salidaTransferencia || null;
              const entradaTransferencia = mov.entradaTransferencia || null;
              const esIngreso = mov.tipo === "INGRESO";
              const cuentaOrigen = obtenerRelacion(
                (salidaTransferencia || mov).cuentas
              );
              const cuentaDestino = obtenerRelacion(
                entradaTransferencia?.cuentas
              );
              const cuenta = transferenciaAgrupada
                ? cuentaOrigen
                : obtenerRelacion(mov.cuentas);
              const categoria = obtenerRelacion(mov.categorias);
              const monedaMovimiento = normalizarMoneda(cuenta?.moneda);
              const monedaDestino = normalizarMoneda(cuentaDestino?.moneda);
              const hora = formatearHoraMovimiento(mov);
              const tituloTransferencia = transferenciaAgrupada
                ? `${cuentaOrigen?.nombre || "Cuenta de origen"} → ${
                    cuentaDestino?.nombre || "Cuenta de destino"
                  }`
                : "";
              const notaTransferencia = transferenciaAgrupada
                ? extraerNotaTransferencia(
                    salidaTransferencia?.descripcion ||
                      entradaTransferencia?.descripcion
                  )
                : "";
              const monedasDiferentes =
                transferenciaAgrupada &&
                monedaMovimiento !== monedaDestino;

              const colorIcono = transferencia
                ? "border-blue-500/36 bg-blue-500/10 text-blue-300"
                : esIngreso
                  ? "border-emerald-500/36 bg-emerald-500/10 text-emerald-300"
                  : "border-red-500/36 bg-red-500/10 text-red-300";
              const colorMonto = transferencia
                ? "text-blue-300"
                : esIngreso
                  ? "text-emerald-300"
                  : "text-red-300";
              const colorEtiqueta = transferencia
                ? "border-blue-500/24 bg-blue-500/[0.09] text-blue-300"
                : esIngreso
                  ? "border-emerald-500/24 bg-emerald-500/[0.09] text-emerald-300"
                  : "border-red-500/24 bg-red-500/[0.09] text-red-300";

              return (
                <article
                  key={mov.id}
                  className="px-6 py-5 transition hover:bg-white/[0.035] sm:px-8"
                >
                  <div className="grid grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-4 xl:grid-cols-[48px_minmax(170px,1.4fr)_minmax(130px,0.95fr)_minmax(95px,0.8fr)_150px_150px_110px] xl:gap-5">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl border-2 ${colorIcono}`}
                    >
                      <Icon
                        name={
                          transferencia
                            ? "transfer"
                            : esIngreso
                              ? "income"
                              : "expense"
                        }
                      />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-base font-bold text-white">
                        {tituloTransferencia ||
                          mov.descripcion ||
                          (transferencia
                            ? esIngreso
                              ? "Transferencia recibida"
                              : "Transferencia enviada"
                            : "Sin descripción")}
                      </p>
                      {transferencia && mov.transferencia_id && (
                        <p className="mt-1 truncate text-[10px] font-bold uppercase tracking-wider text-blue-400/70">
                          Ref. {mov.transferencia_id.slice(0, 8)}
                        </p>
                      )}
                      {notaTransferencia && (
                        <p className="mt-1.5 truncate text-sm font-medium text-blue-200/80">
                          {notaTransferencia}
                        </p>
                      )}
                      <p className="mt-1.5 truncate text-sm text-slate-400 xl:hidden">
                        {transferencia
                          ? transferenciaAgrupada
                            ? "Transferencia interna"
                            : "Transferencia"
                          : categoria?.nombre || "Sin categoría"}
                        {!transferenciaAgrupada && (
                          <>
                            {" · "}
                            {cuenta?.nombre || "Sin cuenta"}
                          </>
                        )}
                      </p>
                    </div>

                    <div className="hidden xl:block">
                      <span
                        className={`inline-flex max-w-full truncate rounded-lg border-2 px-2.5 py-1.5 text-xs font-semibold ${colorEtiqueta}`}
                      >
                        {transferencia
                          ? transferenciaAgrupada
                            ? "Transferencia interna"
                            : "Transferencia"
                          : categoria?.nombre || "Sin categoría"}
                      </span>
                    </div>

                    <div className="hidden min-w-0 xl:block">
                      <p className="truncate text-sm font-semibold text-slate-300">
                        {transferenciaAgrupada
                          ? `${cuentaOrigen?.nombre || "Origen"} → ${
                              cuentaDestino?.nombre || "Destino"
                            }`
                          : cuenta?.nombre || "Sin cuenta"}
                      </p>
                      <p className="mt-1 text-[10px] font-black text-slate-500">
                        {transferenciaAgrupada && monedasDiferentes
                          ? `${monedaMovimiento} → ${monedaDestino}`
                          : monedaMovimiento}
                      </p>
                    </div>

                    <div className="hidden xl:block">
                      <p className="text-sm text-slate-400">
                        {formatearFechaMovimiento(mov)}
                      </p>
                      {hora && (
                        <p className="mt-1 text-xs text-slate-600">{hora}</p>
                      )}
                    </div>

                    <div className="text-right">
                      <p
                        className={`whitespace-nowrap text-[17px] font-black ${colorMonto}`}
                      >
                        {transferenciaAgrupada
                          ? formatearDinero(
                              salidaTransferencia?.monto ?? mov.monto,
                              monedaMovimiento
                            )
                          : `${esIngreso ? "+" : "−"}${formatearDinero(
                              mov.monto,
                              monedaMovimiento
                            )}`}
                      </p>
                      {transferenciaAgrupada && monedasDiferentes && (
                        <p className="mt-1 whitespace-nowrap text-xs font-bold text-blue-300/70">
                          Recibe{" "}
                          {formatearDinero(
                            entradaTransferencia?.monto,
                            monedaDestino
                          )}
                        </p>
                      )}
                      <p className="mt-1 text-xs text-slate-500 xl:hidden">
                        {formatearFechaMovimiento(mov)}
                        {hora ? ` · ${hora}` : ""}
                      </p>
                    </div>

                    <div className="col-span-3 mt-2 flex justify-end gap-2.5 xl:col-span-1 xl:mt-0">
                      <button
                        type="button"
                        disabled={
                          transferencia
                            ? cargandoTransferencia || guardandoTransferencia
                            : guardandoEdicion
                        }
                        onClick={() =>
                          transferencia
                            ? abrirEdicionTransferencia(mov)
                            : editarMovimiento(mov)
                        }
                        title={
                          transferencia
                            ? "Editar transferencia completa"
                            : "Editar movimiento"
                        }
                        className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-blue-500/30 bg-blue-500/[0.09] text-blue-300 transition hover:-translate-y-0.5 hover:bg-blue-500/16 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Icon name="edit" className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        disabled={
                          transferencia
                            ? eliminandoTransferenciaId === mov.transferencia_id
                            : eliminandoId === mov.id
                        }
                        onClick={() =>
                          transferencia
                            ? eliminarTransferencia(mov)
                            : eliminarMovimiento(mov)
                        }
                        title={
                          transferencia
                            ? "Eliminar transferencia completa"
                            : "Eliminar movimiento"
                        }
                        className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-red-500/30 bg-red-500/[0.09] text-red-300 transition hover:-translate-y-0.5 hover:bg-red-500/16 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Icon name="trash" className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {editando && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-5 backdrop-blur-md">
          <section className="w-full max-w-xl overflow-hidden rounded-[30px] border-2 border-white/14 bg-[#080c14]/96">
            <header className="flex items-center justify-between border-b border-white/[0.09] px-6 py-5">
              <div>
                <h2 className="text-xl font-black text-white">
                  Editar movimiento
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Actualiza sus datos y fecha real.
                </p>
              </div>
              <button
                type="button"
                onClick={cerrarEdicion}
                disabled={guardandoEdicion}
                className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-white/10 bg-white/[0.05] text-slate-300"
              >
                <Icon name="close" />
              </button>
            </header>

            <form onSubmit={guardarEdicion} className="space-y-5 p-6">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-300">
                    Tipo
                  </label>
                  <select
                    value={tipoEdit}
                    onChange={(event) => {
                      setTipoEdit(event.target.value);
                      setCategoriaEdit("");
                    }}
                    className={inputClass}
                  >
                    <option value="GASTO">Gasto</option>
                    <option value="INGRESO">Ingreso</option>
                  </select>
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-300">
                    Monto
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={monto}
                    onChange={(event) => setMonto(event.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-300">
                    Fecha
                  </label>
                  <input
                    type="date"
                    value={fechaEdit}
                    max={fechaMaxima}
                    onChange={(event) => setFechaEdit(event.target.value)}
                    className={`${inputClass} [color-scheme:dark]`}
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-300">
                    Cuenta
                  </label>
                  <select
                    value={cuentaEdit}
                    onChange={(event) => setCuentaEdit(event.target.value)}
                    className={inputClass}
                  >
                    <option value="">Seleccionar cuenta</option>
                    {cuentas.map((cuenta) => (
                      <option key={cuenta.id} value={cuenta.id}>
                        {cuenta.nombre} · {normalizarMoneda(cuenta.moneda)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-300">
                  Categoría
                </label>
                <select
                  value={categoriaEdit}
                  onChange={(event) => setCategoriaEdit(event.target.value)}
                  className={inputClass}
                >
                  <option value="">
                    {tipoEdit === "GASTO"
                      ? "Seleccionar categoría"
                      : "Sin categoría"}
                  </option>
                  {categorias
                    .filter((cat) => cat.tipo === tipoEdit || !cat.tipo)
                    .map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.nombre}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-300">
                  Descripción
                </label>
                <input
                  value={descripcion}
                  onChange={(event) => setDescripcion(event.target.value)}
                  className={inputClass}
                />
              </div>

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row">
                <button
                  type="button"
                  onClick={cerrarEdicion}
                  className="h-12 flex-1 rounded-xl border-2 border-white/10 bg-white/[0.05] text-sm font-bold text-slate-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardandoEdicion}
                  className="h-12 flex-1 rounded-xl bg-blue-600 text-sm font-black text-white disabled:opacity-50"
                >
                  {guardandoEdicion ? "Guardando..." : "Guardar cambios"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {transferenciaEditando && (
        <div className="fixed inset-0 z-[105] flex items-center justify-center bg-black/75 p-5 backdrop-blur-md">
          <section className="max-h-[calc(100vh-40px)] w-full max-w-2xl overflow-y-auto rounded-[30px] border-2 border-blue-500/25 bg-[#080c14]/98 shadow-[0_32px_110px_rgba(0,0,0,0.75)]">
            <header className="flex items-center justify-between border-b border-white/[0.09] px-6 py-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-blue-500/30 bg-blue-500/10 text-blue-300">
                  <Icon name="transfer" />
                </div>
                <div>
                  <h2 className="text-xl font-black text-white">
                    Editar transferencia
                  </h2>
                  <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-blue-300/70">
                    Ref. {transferenciaEditando.transferencia_id.slice(0, 8)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={guardandoTransferencia}
                onClick={() => cerrarEdicionTransferencia()}
                className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-white/10 bg-white/[0.05] text-slate-300 disabled:opacity-50"
              >
                <Icon name="close" />
              </button>
            </header>

            <form
              onSubmit={guardarEdicionTransferencia}
              className="space-y-5 p-6"
            >
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-300">
                    Cuenta de origen
                  </label>
                  <select
                    value={transferenciaEdicion.origen}
                    disabled={guardandoTransferencia}
                    onChange={(event) =>
                      setTransferenciaEdicion((actual) => ({
                        ...actual,
                        origen: event.target.value,
                        destino:
                          actual.destino === event.target.value
                            ? ""
                            : actual.destino,
                      }))
                    }
                    className={inputClass}
                  >
                    <option value="">Seleccionar origen</option>
                    {cuentas
                      .filter((cuenta) => cuenta.activo !== false)
                      .map((cuenta) => (
                        <option key={cuenta.id} value={cuenta.id}>
                          {cuenta.nombre} · {normalizarMoneda(cuenta.moneda)}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-300">
                    Cuenta de destino
                  </label>
                  <select
                    value={transferenciaEdicion.destino}
                    disabled={guardandoTransferencia}
                    onChange={(event) =>
                      setTransferenciaEdicion((actual) => ({
                        ...actual,
                        destino: event.target.value,
                      }))
                    }
                    className={inputClass}
                  >
                    <option value="">Seleccionar destino</option>
                    {cuentas
                      .filter(
                        (cuenta) =>
                          cuenta.activo !== false &&
                          cuenta.id !== transferenciaEdicion.origen
                      )
                      .map((cuenta) => (
                        <option key={cuenta.id} value={cuenta.id}>
                          {cuenta.nombre} · {normalizarMoneda(cuenta.moneda)}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-300">
                    Fecha de la transferencia
                  </label>
                  <div className="relative">
                    <div className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500">
                      <Icon name="calendar" className="h-4 w-4" />
                    </div>
                    <input
                      type="date"
                      value={transferenciaEdicion.fecha}
                      max={fechaMaxima}
                      disabled={guardandoTransferencia}
                      onChange={(event) =>
                        setTransferenciaEdicion((actual) => ({
                          ...actual,
                          fecha: event.target.value,
                        }))
                      }
                      className={`${inputClass} pl-11 [color-scheme:dark]`}
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-300">
                    Monto enviado
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={transferenciaEdicion.monto}
                    disabled={guardandoTransferencia}
                    onChange={(event) =>
                      setTransferenciaEdicion((actual) => ({
                        ...actual,
                        monto: event.target.value,
                      }))
                    }
                    placeholder={
                      cuentaOrigenTransferencia
                        ? `${simboloMoneda(cuentaOrigenTransferencia.moneda)} 0.00`
                        : "0.00"
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <label className="block text-sm font-semibold text-slate-300">
                    Descripción opcional
                  </label>
                  <span className="text-[11px] font-semibold text-slate-600">
                    {transferenciaEdicion.descripcion.length}/180
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={180}
                  value={transferenciaEdicion.descripcion}
                  disabled={guardandoTransferencia}
                  onChange={(event) =>
                    setTransferenciaEdicion((actual) => ({
                      ...actual,
                      descripcion: event.target.value,
                    }))
                  }
                  placeholder="Ej.: Ahorro mensual o pago pendiente"
                  className={inputClass}
                />
              </div>

              {requiereConversion && (
                <div className="rounded-2xl border-2 border-violet-500/25 bg-violet-500/[0.07] p-4">
                  <label className="mb-2 block text-sm font-semibold text-violet-200">
                    Tipo de cambio · 1 USD = S/
                  </label>
                  <input
                    type="number"
                    min="0.0001"
                    step="0.0001"
                    value={tipoCambioEdit}
                    disabled={guardandoTransferencia}
                    onChange={(event) => setTipoCambioEdit(event.target.value)}
                    placeholder="Ejemplo: 3.60"
                    className={inputClass}
                  />
                  {montoConvertido != null && (
                    <p className="mt-3 text-sm font-semibold text-violet-200">
                      La cuenta de destino recibirá aproximadamente{" "}
                      {formatearDinero(
                        montoConvertido,
                        cuentaDestinoTransferencia?.moneda
                      )}
                    </p>
                  )}
                </div>
              )}

              <div className="rounded-2xl border border-blue-500/20 bg-blue-500/[0.06] px-4 py-3 text-xs leading-5 text-blue-200/80">
                Los cambios se aplicarán juntos a la salida y la entrada. Los
                saldos de las cuentas se recalcularán automáticamente.
              </div>

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row">
                <button
                  type="button"
                  disabled={guardandoTransferencia}
                  onClick={() => cerrarEdicionTransferencia()}
                  className="h-12 flex-1 rounded-xl border-2 border-white/10 bg-white/[0.05] text-sm font-bold text-slate-300 disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardandoTransferencia}
                  className="h-12 flex-1 rounded-xl border-2 border-blue-400/30 bg-blue-600 text-sm font-black text-white shadow-[0_14px_38px_rgba(37,99,235,0.24)] transition hover:bg-blue-500 disabled:opacity-50"
                >
                  {guardandoTransferencia
                    ? "Guardando..."
                    : "Guardar transferencia"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {mensaje && (
        <div
          className={`fixed bottom-6 right-6 z-[120] max-w-[calc(100vw-48px)] rounded-2xl border-2 px-5 py-4 text-sm font-semibold text-white shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-2xl ${
            tipoMensaje === "success"
              ? "border-emerald-500/28 bg-[#07130f]/95"
              : "border-red-500/28 bg-[#080c14]/95"
          }`}
        >
          <div className="flex items-center gap-3">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                tipoMensaje === "success" ? "bg-emerald-400" : "bg-red-400"
              }`}
            />
            {mensaje}
          </div>
        </div>
      )}
    </div>
  );
}

export default Movimientos;
