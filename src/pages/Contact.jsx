import { useState } from "react";
import Field from "../components/Field.jsx";
import { useShop } from "../context/ShopContext.jsx";
import { validateContact, MAX_COMENTARIO } from "../services/validation.js";
export default function Contact() {
  const { user, sendMessage, online } = useShop();
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    nombre: user?.nombre || "",
    correo: user?.correo || "",
    mensaje: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  // Validación en tiempo real: los errores aparecen cuando el campo ya fue tocado.
  const [touched, setTouched] = useState({});
  const errores = validateContact(form);
  const errorDe = (campo) => (touched[campo] ? errores[campo] : undefined);
  const cambiar = (k, v) => {
    setForm({ ...form, [k]: v });
    setTouched({ ...touched, [k]: true });
  };
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const errores = validateContact(form);
    setTouched({ nombre: true, correo: true, mensaje: true });
    if (Object.keys(errores).length) {
      setError("Revisa los campos marcados.");
      setSuccess(false);
      return;
    }
    setBusy(true);
    try {
      await sendMessage(form);
      setSuccess(true);
      setError("");
      setForm((prev) => ({ ...prev, mensaje: "" }));
      setTouched({});
    } catch (err) {
      setError(err.message);
      setSuccess(false);
    }
    setBusy(false);
  }
  return (
    <section className="card p-4 mx-auto form-card">
      <h1>Contacto</h1>
      <p>
        Déjanos tu consulta.
        {online === true
          ? " Nuestro equipo la revisará pronto."
          : " Se guardará en este navegador para la demostración."}
      </p>
      {error && (
        <p role="alert" className="alert alert-danger">
          {error}
        </p>
      )}
      {success && (
        <p role="status" className="alert alert-success">
          Tu consulta quedó registrada.
        </p>
      )}
      <form noValidate onSubmit={submit}>
        <Field
          label="Nombre"
          name="nombre"
          value={form.nombre}
          onChange={cambiar}
          error={errorDe("nombre")}
          required
          maxLength="100"
          autoComplete="name"
        />
        <Field
          label="Correo electrónico"
          name="correo"
          type="email"
          value={form.correo}
          onChange={cambiar}
          error={errorDe("correo")}
          required
          maxLength="100"
          autoComplete="email"
          placeholder="nombre@duoc.cl"
        />
        <Field
          label="Comentario"
          name="mensaje"
          type="textarea"
          value={form.mensaje}
          onChange={cambiar}
          error={errorDe("mensaje")}
          required
        />
        <p
          className={
            "small text-end " +
            (form.mensaje.length > MAX_COMENTARIO
              ? "text-danger"
              : "text-muted")
          }
          aria-live="polite"
        >
          {form.mensaje.length}/{MAX_COMENTARIO} caracteres
        </p>
        <button className="btn btn-danger" disabled={busy}>
          Guardar consulta
        </button>
      </form>
    </section>
  );
}
