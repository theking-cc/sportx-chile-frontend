import { REGIONS } from "../data/seed.js";
// js/validations.js

// 1. Validación de dominios de correo institucional/gmail
export function validarEmailDominio(correo) {
  const dominiosPermitidos = ["@duoc.cl", "@profesor.duoc.cl", "@gmail.com"];
  const regexFormato = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!regexFormato.test(correo)) return false;
  return dominiosPermitidos.some((dominio) =>
    correo.toLowerCase().endsWith(dominio),
  );
}

// 2. Validación de RUN chileno (7 a 9 caracteres alfanuméricos, sin puntos ni guion)
export function validarRunChileno(runCompleto) {
  const regexFormato = /^[0-9]{6,8}[0-9kK]{1}$/;
  if (!regexFormato.test(runCompleto)) return false;

  const cuerpo = runCompleto.slice(0, -1);
  const dv = runCompleto.slice(-1).toUpperCase();

  let suma = 0;
  let multiplo = 2;
  for (let i = cuerpo.length - 1; i >= 0; i--) {
    suma += parseInt(cuerpo.charAt(i), 10) * multiplo;
    multiplo = multiplo === 7 ? 2 : multiplo + 1;
  }

  const resto = 11 - (suma % 11);
  let dvEsperado = "0";
  if (resto === 11) dvEsperado = "0";
  else if (resto === 10) dvEsperado = "K";
  else dvEsperado = resto.toString();

  return dv === dvEsperado;
}

// 3. Formulario de contacto (pauta Evaluación 1)
//    Nombre: requerido, máx. 100 · Correo: requerido, máx. 100, dominios permitidos
//    Comentario: requerido, máx. 500
export const MAX_COMENTARIO = 500;
export function validateContact(form) {
  const errors = {};
  if (!form.nombre?.trim()) errors.nombre = "El nombre es obligatorio.";
  else if (form.nombre.length > 100)
    errors.nombre = "El nombre admite máximo 100 caracteres.";
  if (!form.correo?.trim()) errors.correo = "El correo es obligatorio.";
  else if (form.correo.length > 100)
    errors.correo = "El correo admite máximo 100 caracteres.";
  else if (!validarEmailDominio(form.correo.trim()))
    errors.correo = "Usa un correo @duoc.cl, @profesor.duoc.cl o @gmail.com.";
  if (!form.mensaje?.trim()) errors.mensaje = "Escribe tu comentario.";
  else if (form.mensaje.length > MAX_COMENTARIO)
    errors.mensaje = `El comentario admite máximo ${MAX_COMENTARIO} caracteres.`;
  return errors;
}

// 4. Inicio de sesión (pauta Evaluación 1)
//    Correo: requerido, máx. 100 · Contraseña: requerida, entre 4 y 10 caracteres.
//    remote = true: las cuentas del servidor usan contraseñas de 8 a 72 caracteres
//    y el personal (administrador, vendedor) puede tener correos de otros dominios.
export function validateLogin(form, { remote = false } = {}) {
  const errors = {};
  const correo = (form.correo || "").trim();
  if (!correo) errors.correo = "El correo es obligatorio.";
  else if (correo.length > 100)
    errors.correo = "El correo admite máximo 100 caracteres.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo))
    errors.correo = "Ingresa un correo válido, por ejemplo nombre@duoc.cl.";
  else if (!remote && !validarEmailDominio(correo))
    errors.correo = "Usa un correo @duoc.cl, @profesor.duoc.cl o @gmail.com.";
  const [min, max] = remote ? [4, 72] : [4, 10];
  if (!form.password) errors.password = "La contraseña es obligatoria.";
  else if (form.password.length < min || form.password.length > max)
    errors.password = `La contraseña debe tener entre ${min} y ${max} caracteres.`;
  return errors;
}

// remote = true: reglas del backend (contraseña de 8+ caracteres y comuna por id).
export function validateUser(
  user,
  { passwordRequired = true, remote = false, editing = false } = {},
) {
  const errors = {};
  // Al editar un usuario del servidor el RUN no cambia y el correo puede ser
  // de cualquier dominio (cuentas creadas antes de la regla de dominios).
  const relaxed = remote && editing;
  if (!relaxed && !validarRunChileno(user.run || ""))
    errors.run = "Ingresa un RUN válido sin puntos ni guion.";
  if (!user.nombre?.trim() || user.nombre.length > 50)
    errors.nombre = "Nombre obligatorio, máximo 50 caracteres.";
  if (!user.apellidos?.trim() || user.apellidos.length > 100)
    errors.apellidos = "Apellidos obligatorios, máximo 100 caracteres.";
  if (
    relaxed
      ? !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.correo || "")
      : !validarEmailDominio(user.correo || "") || user.correo.length > 100
  )
    errors.correo = "Usa un correo @duoc.cl, @profesor.duoc.cl o @gmail.com.";
  if (remote) {
    if (
      (passwordRequired || user.password) &&
      (!user.password || user.password.length < 8 || user.password.length > 72)
    )
      errors.password = "La contraseña debe tener al menos 8 caracteres.";
  } else if (
    (passwordRequired || user.password) &&
    (!user.password || user.password.length < 4 || user.password.length > 10)
  )
    errors.password = "La contraseña debe tener entre 4 y 10 caracteres.";
  if (remote) {
    if (!user.idComuna) errors.comuna = "Selecciona una comuna.";
  } else if (
    !REGIONS.find((r) => r.region === user.region)?.comunas.includes(
      user.comuna,
    )
  )
    errors.comuna = "Selecciona región y comuna.";
  if (!user.direccion?.trim() || user.direccion.length > 300)
    errors.direccion = "Dirección obligatoria, máximo 300 caracteres.";
  if (user.telefono && !/^\+?[0-9\s-]{8,15}$/.test(user.telefono))
    errors.telefono = "Ingresa un teléfono válido.";
  if (
    user.fechaNacimiento &&
    (Number.isNaN(Date.parse(user.fechaNacimiento)) ||
      new Date(user.fechaNacimiento) > new Date())
  )
    errors.fechaNacimiento = "La fecha no puede estar en el futuro.";
  return errors;
}
// categorias: lista del backend; si viene, la categoría se valida por id.
export function validateProduct(product, categorias = null) {
  const errors = {};
  if (!product.codigo?.trim() || product.codigo.length < 3)
    errors.codigo = "Código obligatorio, mínimo 3 caracteres.";
  if (!product.nombre?.trim() || product.nombre.length > 100)
    errors.nombre = "Nombre obligatorio, máximo 100 caracteres.";
  if ((product.descripcion || "").length > 500)
    errors.descripcion = "Máximo 500 caracteres.";
  for (const key of ["precio", "stock", "stockCritico"])
    if (
      product[key] === "" ||
      !Number.isInteger(Number(product[key])) ||
      Number(product[key]) < 0
    )
      errors[key] = "Ingresa un entero mayor o igual a cero.";
  if (product.precioOferta !== "" && product.precioOferta != null) {
    const oferta = Number(product.precioOferta);
    if (!Number.isInteger(oferta) || oferta < 0)
      errors.precioOferta = "Ingresa un entero mayor o igual a cero.";
    else if (!errors.precio && oferta >= Number(product.precio))
      errors.precioOferta =
        "El precio de oferta debe ser menor que el precio normal.";
  }
  if (categorias?.length) {
    if (!categorias.some((c) => String(c.id) === String(product.categoriaId)))
      errors.categoria = "Selecciona una categoría.";
  } else if (
    !["Boxeo", "Fitness", "Calzado", "Accesorios"].includes(product.categoria)
  )
    errors.categoria = "Selecciona una categoría.";
  if (product.imagen && !/^https?:\/\//i.test(product.imagen))
    errors.imagen = "Usa una dirección http o https.";
  return errors;
}
