import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useShop } from "../context/ShopContext.jsx";
import Field from "../components/Field.jsx";
import GoogleSignIn from "../components/GoogleSignIn.jsx";
import { validateLogin } from "../services/validation.js";
export default function Login() {
  const [form, setForm] = useState({ correo: "", password: "" });
  const [error, setError] = useState("");
  const { signIn, signInDemo, db, online } = useShop();
  const [busy, setBusy] = useState(false);
  // Validación en tiempo real (pauta Eval. 1): se muestra al tocar cada campo.
  const [touched, setTouched] = useState({});
  const errores = validateLogin(form, { remote: online === true });
  const errorDe = (campo) => (touched[campo] ? errores[campo] : undefined);
  const cambiar = (k, v) => {
    setForm({ ...form, [k]: v });
    setTouched({ ...touched, [k]: true });
  };
  const navigate = useNavigate();
  const location = useLocation();
  function enterDemo(userId) {
    try {
      const user = signInDemo(userId);
      navigate(
        location.state?.from || (user.rol === "Cliente" ? "/perfil" : "/admin"),
        { replace: true, state: location.state?.nextState },
      );
    } catch (err) {
      setError(err.message);
    }
  }
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setTouched({ correo: true, password: true });
    if (Object.keys(errores).length) return;
    setBusy(true);
    setError("");
    try {
      const user = await signIn(form.correo, form.password);
      const from = location.state?.from;
      navigate(from || (user.rol === "Cliente" ? "/perfil" : "/admin"), {
        replace: true,
        state: location.state?.nextState,
      });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  return (
    <section className="card p-4 mx-auto form-card">
      <h1>Iniciar sesión</h1>
      {error && (
        <p role="alert" className="alert alert-danger">
          {error}
        </p>
      )}
      <form noValidate onSubmit={submit}>
        <Field
          label="Correo electrónico"
          name="correo"
          type="email"
          value={form.correo}
          onChange={cambiar}
          error={errorDe("correo")}
          required
          maxLength="100"
          autoComplete="username"
          placeholder="nombre@duoc.cl"
        />
        <Field
          label="Contraseña"
          name="password"
          type="password"
          value={form.password}
          onChange={cambiar}
          error={errorDe("password")}
          required
          autoComplete="current-password"
        />
        <button className="btn btn-danger w-100" disabled={busy}>
          {busy ? "Ingresando..." : "Ingresar"}
        </button>
      </form>
      <GoogleSignIn />
      <p className="mt-3">
        ¿No tienes cuenta? <Link to="/registro">Regístrate</Link>
      </p>
      {online !== true && (
        <details>
          <summary>Acceso de demostración</summary>
          <p className="small mt-2">
            Prueba la tienda con un rol ficticio. No se necesitan credenciales.
          </p>
          <div className="d-flex flex-wrap gap-2">
            {db.users
              .filter((u) => u.demo)
              .map((u) => (
                <button
                  key={u.id}
                  className="btn btn-outline-dark"
                  onClick={() => enterDemo(u.id)}
                >
                  Entrar como {u.rol}
                </button>
              ))}
          </div>
        </details>
      )}
    </section>
  );
}
