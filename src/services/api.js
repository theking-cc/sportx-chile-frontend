// Cliente HTTP para el backend Spring Boot (sportx-api).
// API versionada: todas las rutas cuelgan de /api/v1.
// En desarrollo Vite redirige /api al backend (ver vite.config.js).
// Para otro servidor define VITE_API_URL, por ejemplo: VITE_API_URL=http://localhost:8080/api/v1
const BASE_URL = (import.meta.env?.VITE_API_URL || "/api/v1").replace(
  /\/$/,
  "",
);
export const AUTH_KEY = "sportx_auth";

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

// ---------- Sesión (token JWT) ----------
function decodeExp(token) {
  try {
    const payload = JSON.parse(
      atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
    );
    return payload.exp ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}
// Margen para renovar el access token un poco antes de que venza.
const MARGEN_RENOVACION_MS = 30 * 1000;

function vigente(token, margen = 0) {
  const exp = token ? decodeExp(token) : null;
  return !!token && (!exp || exp - margen > Date.now());
}

// Sesión guardada en localStorage: { token, refreshToken, user }.
// Sigue activa (incluso al recargar la página) mientras el access token
// o el refresh token estén vigentes.
export function getAuth() {
  try {
    const auth = JSON.parse(localStorage.getItem(AUTH_KEY));
    if (!auth?.token) return null;
    if (!vigente(auth.token) && !vigente(auth.refreshToken)) {
      clearAuth();
      return null;
    }
    return auth;
  } catch {
    return null;
  }
}
export function setAuth(auth) {
  localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
}
export function clearAuth() {
  localStorage.removeItem(AUTH_KEY);
}

// Pide un access token nuevo con el refresh token (POST /auth/refresh).
// Si varias peticiones lo necesitan a la vez, comparten una sola renovación.
let renovacionEnCurso = null;
export function refrescarSesion() {
  const auth = getAuth();
  if (!auth?.refreshToken || !vigente(auth.refreshToken)) {
    clearAuth();
    return Promise.resolve(null);
  }
  if (!renovacionEnCurso) {
    renovacionEnCurso = fetch(BASE_URL + "/auth/refresh", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ refreshToken: auth.refreshToken }),
    })
      .then(async (response) => {
        if (!response.ok) {
          clearAuth();
          return null;
        }
        const r = await response.json();
        const nueva = {
          token: r.token,
          refreshToken: r.refreshToken,
          user: auth.user,
        };
        setAuth(nueva);
        return nueva;
      })
      .catch(() => null)
      .finally(() => {
        renovacionEnCurso = null;
      });
  }
  return renovacionEnCurso;
}

// Devuelve un access token vigente, renovándolo si está por vencer.
async function tokenParaPeticion() {
  const auth = getAuth();
  if (!auth) return null;
  if (vigente(auth.token, MARGEN_RENOVACION_MS)) return auth.token;
  const nueva = await refrescarSesion();
  return nueva?.token || null;
}

// ---------- Petición genérica ----------
const STATUS_MESSAGES = {
  401: "Tu sesión no es válida o expiró. Inicia sesión nuevamente.",
  403: "No tienes permiso para realizar esta acción.",
  404: "Recurso no encontrado.",
};
export async function request(
  path,
  { method = "GET", body, auth = true } = {},
) {
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  let token = auth ? await tokenParaPeticion() : null;
  const enviar = () => {
    if (token) headers.Authorization = "Bearer " + token;
    return fetch(BASE_URL + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  };
  let response;
  try {
    response = await enviar();
    // Token rechazado: se intenta renovar la sesión una vez y se repite la petición.
    if (response.status === 401 && token) {
      const nueva = await refrescarSesion();
      if (nueva?.token) {
        token = nueva.token;
        response = await enviar();
      }
    }
  } catch {
    throw new ApiError(
      "No se pudo conectar con el servidor. Verifica que el backend esté en ejecución.",
      0,
    );
  }
  if (response.status === 204) return null;
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!response.ok) {
    if (response.status === 401 && token) clearAuth();
    throw new ApiError(
      data?.message ||
        STATUS_MESSAGES[response.status] ||
        "Error del servidor (" + response.status + ").",
      response.status,
    );
  }
  return data;
}

// ---------- Conversión entre el formato del backend y el del frontend ----------
export function toProduct(p) {
  return {
    id: String(p.id),
    codigo: p.codigo,
    nombre: p.nombre,
    descripcion: p.descripcion || "",
    precio: Number(p.precio),
    precioOferta: p.precioOferta == null ? null : Number(p.precioOferta),
    stock: p.stock,
    stockCritico: p.stockCritico,
    imagen: p.imagenUrl || "",
    categoria: p.categoria,
    categoriaId: p.categoriaId,
  };
}
function toProductRequest(form) {
  return {
    codigo: form.codigo.trim(),
    nombre: form.nombre.trim(),
    descripcion: form.descripcion || "",
    precio: Number(form.precio),
    precioOferta:
      form.precioOferta === "" || form.precioOferta == null
        ? null
        : Number(form.precioOferta),
    stock: Number(form.stock),
    stockCritico: Number(form.stockCritico),
    imagenUrl: form.imagen || null,
    categoriaId: Number(form.categoriaId),
  };
}
function toUser(r) {
  return {
    id: String(r.id),
    nombre: r.nombre,
    apellidos: r.apellidos,
    correo: r.email,
    rol: r.rol,
    remote: true,
  };
}
export function toCart(c, products = []) {
  return (c?.productos || []).map((i) => ({
    id: String(i.idProducto),
    idDetalle: i.idDetalle,
    nombre: i.nombre,
    precio: Number(i.precioUnitario),
    cantidad: i.cantidad,
    imagen: products.find((p) => p.id === String(i.idProducto))?.imagen || "",
  }));
}

// RUN del formulario (123456785) <-> RUT de la base de datos (12345678-5).
export function formatRut(run) {
  const clean = String(run || "")
    .replace(/[^0-9kK]/g, "")
    .toUpperCase();
  return clean.length > 1 ? clean.slice(0, -1) + "-" + clean.slice(-1) : clean;
}
export function rutToRun(rut) {
  return String(rut || "")
    .replace(/[^0-9kK]/g, "")
    .toUpperCase();
}
export function toOrder(o) {
  return {
    id: String(o.id),
    number: o.numero,
    userId: String(o.idUsuario),
    cliente: o.destinatario,
    correo: o.email,
    createdAt: o.fecha,
    status: o.estado,
    items: (o.productos || []).map((i) => ({
      id: String(i.idProducto),
      nombre: i.nombre,
      precio: Number(i.precioUnitario),
      cantidad: i.cantidad,
    })),
    shipping: { direccion: o.direccion, region: o.region, comuna: o.comuna },
    coupon: o.codigoCupon || "",
    pago: o.pago
      ? {
          estado: o.pago.estado,
          autorizacion: o.pago.codigoAutorizacion || "",
          tipo: o.pago.tipoPago || "",
          cuotas: o.pago.cuotas || 0,
          digitos: o.pago.ultimosDigitos || "",
        }
      : null,
    subtotal: Number(o.subtotal),
    descuento: Number(o.descuento),
    total: Number(o.total),
  };
}
function toMessage(m) {
  return {
    id: String(m.id),
    nombre: m.nombre,
    correo: m.email,
    asunto: m.asunto,
    mensaje: m.mensaje,
    estado: m.estado,
    createdAt: m.fecha,
  };
}
export function toUserRecord(u) {
  return {
    id: String(u.id),
    run: rutToRun(u.rut),
    nombre: u.nombre,
    apellidos: u.apellidos,
    correo: u.email,
    rol: u.rol,
    idComuna: u.idComuna ? String(u.idComuna) : "",
    comuna: u.comuna || "",
    region: u.region || "",
    direccion: u.direccion || "",
    fechaNacimiento: u.fechaNacimiento || "",
    telefono: "",
    password: "",
    remote: true,
  };
}
function userBody(form) {
  return {
    rut: formatRut(form.run),
    nombre: form.nombre.trim(),
    apellidos: form.apellidos.trim(),
    email: form.correo.trim().toLowerCase(),
    password: form.password || null,
    idComuna: Number(form.idComuna),
    direccion: form.direccion.trim(),
    fechaNacimiento: form.fechaNacimiento || null,
    rol: form.rol,
  };
}

// Envía al comprador al formulario de Webpay: POST a la URL de Transbank con token_ws.
export function redirigirAWebpay(url, token) {
  const form = document.createElement("form");
  form.method = "POST";
  form.action = url;
  const input = document.createElement("input");
  input.type = "hidden";
  input.name = "token_ws";
  input.value = token;
  form.appendChild(input);
  document.body.appendChild(form);
  form.submit();
}

export const TIPOS_PAGO = {
  VD: "Débito",
  VN: "Crédito",
  VC: "Crédito en cuotas",
  SI: "3 cuotas sin interés",
  S2: "2 cuotas sin interés",
  NC: "Cuotas sin interés",
  VP: "Prepago",
};
export const ESTADOS_PAGO = {
  INICIADO: "Pendiente de pago",
  APROBADO: "Pagado",
  RECHAZADO: "Rechazado",
  ANULADO: "Anulado",
  ERROR: "Error en el pago",
};

// ---------- Endpoints ----------
export const api = {
  async login(email, password) {
    const r = await request("/auth/login", {
      method: "POST",
      body: { email: email.trim(), password },
      auth: false,
    });
    const user = toUser(r);
    setAuth({ token: r.token, refreshToken: r.refreshToken, user });
    return user;
  },
  // Google: devuelve { pendiente:true, email, nombre, apellidos } o el usuario con sesión.
  async loginGoogle(credential) {
    const r = await request("/auth/google", {
      method: "POST",
      body: { credential },
      auth: false,
    });
    if (r.registroPendiente)
      return {
        pendiente: true,
        email: r.email,
        nombre: r.nombre || "",
        apellidos: r.apellidos || "",
      };
    const user = toUser(r.sesion);
    setAuth({
      token: r.sesion.token,
      refreshToken: r.sesion.refreshToken,
      user,
    });
    return user;
  },
  async registroGoogle(credential, form) {
    const r = await request("/auth/google/registro", {
      method: "POST",
      auth: false,
      body: {
        credential,
        rut: formatRut(form.run),
        nombre: form.nombre.trim(),
        apellidos: form.apellidos.trim(),
        idComuna: Number(form.idComuna),
        direccion: form.direccion.trim(),
        fechaNacimiento: form.fechaNacimiento || null,
      },
    });
    const user = toUser(r);
    setAuth({ token: r.token, refreshToken: r.refreshToken, user });
    return user;
  },
  register(form) {
    return request("/auth/registro", {
      method: "POST",
      auth: false,
      body: {
        rut: formatRut(form.run),
        nombre: form.nombre.trim(),
        apellidos: form.apellidos.trim(),
        email: form.correo.trim().toLowerCase(),
        password: form.password,
        idComuna: Number(form.idComuna),
        direccion: form.direccion.trim(),
        fechaNacimiento: form.fechaNacimiento || null,
      },
    });
  },
  comunas: () => request("/comunas", { auth: false }),
  categorias: () => request("/categorias", { auth: false }),
  async ofertas() {
    return (await request("/productos/ofertas", { auth: false })).map(
      toProduct,
    );
  },
  async productos() {
    return (await request("/productos", { auth: false })).map(toProduct);
  },
  async guardarProducto(form) {
    const body = toProductRequest(form);
    const r = form.id
      ? await request("/productos/" + form.id, { method: "PUT", body })
      : await request("/productos", { method: "POST", body });
    return toProduct(r);
  },
  eliminarProducto: (id) => request("/productos/" + id, { method: "DELETE" }),
  carrito: () => request("/carrito"),
  agregarAlCarrito: (idProducto, cantidad) =>
    request("/carrito/items", {
      method: "POST",
      body: { idProducto: Number(idProducto), cantidad },
    }),
  actualizarCarrito: (idDetalle, cantidad) =>
    request("/carrito/items/" + idDetalle, {
      method: "PUT",
      body: { cantidad },
    }),
  quitarDelCarrito: (idDetalle) =>
    request("/carrito/items/" + idDetalle, { method: "DELETE" }),

  // Pedidos
  // Webpay Plus: crea la orden y devuelve { gratis, idOrden, url, token }.
  iniciarPago({ direccion, idComuna, codigoCupon }) {
    return request("/pagos/webpay/iniciar", {
      method: "POST",
      body: {
        direccion: direccion.trim(),
        idComuna: Number(idComuna),
        codigoCupon: codigoCupon?.trim() || null,
      },
    });
  },
  async crearOrden({ direccion, idComuna, codigoCupon }) {
    const r = await request("/ordenes", {
      method: "POST",
      body: {
        direccion: direccion.trim(),
        idComuna: Number(idComuna),
        codigoCupon: codigoCupon?.trim() || null,
      },
    });
    return toOrder(r);
  },
  async misOrdenes() {
    return (await request("/ordenes/mias")).map(toOrder);
  },
  async orden(id) {
    return toOrder(await request("/ordenes/" + id));
  },
  async ordenes() {
    return (await request("/ordenes")).map(toOrder);
  },
  async cambiarEstadoOrden(id, estado) {
    return toOrder(
      await request("/ordenes/" + id + "/estado", {
        method: "PATCH",
        body: { estado },
      }),
    );
  },

  // Mensajes de contacto
  enviarMensaje: (form) =>
    request("/mensajes", {
      method: "POST",
      body: {
        nombre: form.nombre.trim(),
        email: form.correo.trim(),
        mensaje: form.mensaje.trim(),
      },
    }),
  async mensajes() {
    return (await request("/mensajes")).map(toMessage);
  },

  // Usuarios (administrador) y perfil propio
  async usuarios() {
    return (await request("/usuarios")).map(toUserRecord);
  },
  async guardarUsuario(form) {
    const body = userBody(form);
    const r = form.id
      ? await request("/usuarios/" + form.id, { method: "PUT", body })
      : await request("/usuarios", { method: "POST", body });
    return toUserRecord(r);
  },
  eliminarUsuario: (id) => request("/usuarios/" + id, { method: "DELETE" }),
  async perfil() {
    return toUserRecord(await request("/usuarios/me"));
  },
  async actualizarPerfil(form) {
    const { rut, rol, ...body } = userBody(form);
    void rut;
    void rol;
    return toUserRecord(await request("/usuarios/me", { method: "PUT", body }));
  },
};
