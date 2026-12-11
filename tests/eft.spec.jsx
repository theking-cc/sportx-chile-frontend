// Pruebas de la Evaluación Final Transversal (EFT).
// Siguen la propuesta de pruebas de la pauta: renderizado, propiedades (props),
// estado (state) y eventos, más la lógica de ofertas y de renovación de sesión JWT.
// Fixtures exclusivamente ficticios de testing; no contienen credenciales reales.
import React from "react";
import {
  render,
  screen,
  fireEvent,
  cleanup,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import App from "../src/App";
import { ShopProvider } from "../src/context/ShopContext";
import Price from "../src/components/Price.jsx";
import Field from "../src/components/Field.jsx";
import * as repo from "../src/services/repository";
import {
  enOferta,
  precioVenta,
  descuentoPorcentaje,
  addItem,
} from "../src/services/cart.js";
import { AUTH_KEY, getAuth, request } from "../src/services/api.js";
import { validateContact, validateLogin } from "../src/services/validation.js";

function seed(role) {
  const db = repo.loadDatabase();
  repo.saveDatabase(db);
  if (role) {
    const user = db.users.find((u) => u.rol === role);
    localStorage.setItem(repo.SESSION_KEY, JSON.stringify({ id: user.id }));
  }
  return db;
}
function mount(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ShopProvider>
        <App />
      </ShopProvider>
    </MemoryRouter>,
  );
}
function field(label, value) {
  fireEvent.change(screen.getByLabelText(label, { exact: true }), {
    target: { value },
  });
}
function state() {
  return JSON.parse(localStorage.getItem(repo.DATABASE_KEY));
}
// Token JWT de prueba (sin firma real): solo importa el campo exp del payload.
function fakeJwt(expSegundosDesdeAhora, extra = {}) {
  const b64 = (o) =>
    btoa(JSON.stringify(o))
      .replace(/=+$/, "")
      .replace(/\+/g, "-")
      .replace(/\//g, "_");
  return [
    b64({ alg: "HS256" }),
    b64({
      exp: Math.floor(Date.now() / 1000) + expSegundosDesdeAhora,
      ...extra,
    }),
    "firma",
  ].join(".");
}
function jsonResponse(status, body) {
  return Promise.resolve(
    new Response(body === undefined ? "" : JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );
}

describe("Evaluación Final Transversal", () => {
  beforeEach(() => {
    localStorage.clear();
    // Otro archivo de pruebas ya puede haber espiado scrollTo con un hook global.
    if (!jasmine.isSpy(window.scrollTo)) spyOn(window, "scrollTo");
  });
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  describe("EFT · Pruebas de renderizado", () => {
    it("la vista Ofertas renderiza todos los productos en oferta del conjunto de datos", () => {
      const db = seed();
      const esperados = db.products.filter(enOferta);
      mount("/ofertas");
      expect(screen.getByRole("heading", { name: "Ofertas" })).toBeTruthy();
      expect(esperados.length).toBeGreaterThan(0);
      esperados.forEach((p) =>
        expect(screen.getByRole("link", { name: p.nombre })).toBeTruthy(),
      );
      expect(
        screen.getAllByRole("button", { name: "Agregar al carrito" }).length,
      ).toBe(esperados.length);
    });

    it("muestra un mensaje cuando no hay ofertas vigentes (renderizado condicional)", () => {
      const db = repo.loadDatabase();
      repo.saveDatabase({
        ...db,
        products: db.products.map((p) => ({ ...p, precioOferta: null })),
      });
      mount("/ofertas");
      expect(screen.getByText(/No hay ofertas vigentes/)).toBeTruthy();
      expect(
        screen.queryAllByRole("button", { name: "Agregar al carrito" }).length,
      ).toBe(0);
    });

    it("el error del correo de contacto solo aparece cuando hay un error", () => {
      seed();
      mount("/contacto");
      expect(screen.queryByText(/Usa un correo @duoc.cl/)).toBeNull();
      field("Correo electrónico", "persona@hotmail.com");
      expect(screen.getByText(/Usa un correo @duoc.cl/)).toBeTruthy();
      field("Correo electrónico", "persona@duoc.cl");
      expect(screen.queryByText(/Usa un correo @duoc.cl/)).toBeNull();
    });

    it("la página Nosotros incluye el video embebido con controles", () => {
      seed();
      const { container } = mount("/nosotros");
      const video = container.querySelector("video");
      expect(video).not.toBeNull();
      expect(video.hasAttribute("controls")).toBeTrue();
      expect(video.querySelector("source").getAttribute("src")).toContain(
        ".mp4",
      );
    });
  });

  describe("EFT · Pruebas de propiedades (props)", () => {
    it("Price usa la prop product: tacha el precio normal y destaca la oferta", () => {
      render(<Price product={{ precio: 20000, precioOferta: 15000 }} />);
      expect(screen.getByLabelText("Precio normal").textContent).toMatch(
        /20.000/,
      );
      expect(screen.getByLabelText("Precio de oferta").textContent).toMatch(
        /15.000/,
      );
      expect(screen.getByText("-25%")).toBeTruthy();
    });

    it("Price sin oferta muestra un único precio y respeta la prop className", () => {
      const { container } = render(
        <Price
          product={{ precio: 9990, precioOferta: null }}
          className="precio-x"
        />,
      );
      expect(container.querySelector("del")).toBeNull();
      expect(container.querySelector("p.precio-x").textContent).toMatch(
        /9.990/,
      );
    });

    it("Field recibe la etiqueta y la función onChange y la llama con nombre y valor", () => {
      const onChange = jasmine.createSpy("onChange");
      render(
        <Field
          label="Nombre"
          name="nombre"
          value=""
          onChange={onChange}
          error="Obligatorio"
        />,
      );
      const input = screen.getByLabelText("Nombre");
      fireEvent.change(input, { target: { value: "Ana" } });
      expect(onChange).toHaveBeenCalledWith("nombre", "Ana");
      expect(input.getAttribute("aria-invalid")).toBe("true");
      expect(screen.getByText("Obligatorio")).toBeTruthy();
    });
  });

  describe("EFT · Pruebas de estado (state)", () => {
    it("el formulario de login actualiza su estado al escribir y valida en tiempo real", () => {
      seed();
      mount("/login");
      const password = screen.getByLabelText("Contraseña", { exact: true });
      fireEvent.change(password, { target: { value: "123" } });
      expect(password.value).toBe("123");
      expect(screen.getByText(/entre 4 y 10 caracteres/)).toBeTruthy();
      fireEvent.change(password, { target: { value: "1234" } });
      expect(screen.queryByText(/entre 4 y 10 caracteres/)).toBeNull();
    });

    it("el contador del comentario de contacto refleja el estado del texto", () => {
      seed();
      mount("/contacto");
      expect(screen.getByText("0/500 caracteres")).toBeTruthy();
      field("Comentario", "Hola SportX");
      expect(screen.getByText("11/500 caracteres")).toBeTruthy();
    });
  });

  describe("EFT · Pruebas de eventos", () => {
    it("al hacer clic en Agregar al carrito desde Ofertas se cobra el precio de oferta", () => {
      const db = seed();
      const oferta = db.products.find(enOferta);
      mount("/ofertas");
      const tarjeta = screen
        .getByRole("link", { name: oferta.nombre })
        .closest("article");
      fireEvent.click(
        within(tarjeta).getByRole("button", { name: "Agregar al carrito" }),
      );
      const item = state().cart.find((i) => i.id === oferta.id);
      expect(item.cantidad).toBe(1);
      expect(item.precio).toBe(oferta.precioOferta);
    });

    it("guardar un producto con oferta mayor o igual al precio muestra el error y no guarda", () => {
      const db = seed("Administrador");
      const producto = db.products[0];
      mount("/admin/productos/" + producto.id + "/editar");
      field(
        "Precio de oferta (opcional, vacío = sin oferta)",
        String(producto.precio),
      );
      fireEvent.click(screen.getByRole("button", { name: "Guardar producto" }));
      expect(
        screen.getByText(/debe ser menor que el precio normal/),
      ).toBeTruthy();
      expect(state().products[0].precioOferta).toBe(producto.precioOferta);
    });

    it("enviar el contacto con datos inválidos no registra el mensaje", () => {
      seed();
      mount("/contacto");
      field("Nombre", "Ana");
      field("Correo electrónico", "ana@yahoo.com");
      field("Comentario", "x".repeat(501));
      fireEvent.click(screen.getByRole("button", { name: "Guardar consulta" }));
      expect(screen.getByText(/máximo 500 caracteres/)).toBeTruthy();
      expect(state().messages.length).toBe(0);
    });
  });

  describe("EFT · Lógica de negocio y validaciones", () => {
    it("calcula precio de venta, oferta y porcentaje de descuento", () => {
      expect(enOferta({ precio: 1000, precioOferta: 800 })).toBeTrue();
      expect(enOferta({ precio: 1000, precioOferta: 1000 })).toBeFalse();
      expect(enOferta({ precio: 1000, precioOferta: null })).toBeFalse();
      expect(precioVenta({ precio: 1000, precioOferta: 800 })).toBe(800);
      expect(precioVenta({ precio: 1000 })).toBe(1000);
      expect(descuentoPorcentaje({ precio: 79990, precioOferta: 64990 })).toBe(
        19,
      );
      const carrito = addItem([], {
        id: "A",
        nombre: "A",
        precio: 1000,
        precioOferta: 700,
        stock: 5,
      });
      expect(carrito[0].precio).toBe(700);
    });

    it("valida contacto y login según las reglas de la pauta", () => {
      expect(validateContact({ nombre: "", correo: "", mensaje: "" })).toEqual(
        jasmine.objectContaining({
          nombre: jasmine.any(String),
          correo: jasmine.any(String),
          mensaje: jasmine.any(String),
        }),
      );
      expect(
        validateContact({
          nombre: "Ana",
          correo: "ana@profesor.duoc.cl",
          mensaje: "Hola",
        }),
      ).toEqual({});
      expect(
        validateLogin({ correo: "a@gmail.com", password: "12345678901" })
          .password,
      ).toBeDefined();
      expect(
        validateLogin({ correo: "a@empresa.cl", password: "1234" }).correo,
      ).toBeDefined();
      // Con el servidor, el personal puede usar correos de otros dominios.
      expect(
        validateLogin(
          { correo: "admin@sportx.test", password: "Admin1234" },
          { remote: true },
        ),
      ).toEqual({});
    });
  });

  describe("EFT · Sesión JWT: persistencia y renovación del token", () => {
    it("la sesión se mantiene al recargar si el refresh token sigue vigente", () => {
      localStorage.setItem(
        AUTH_KEY,
        JSON.stringify({
          token: fakeJwt(-60),
          refreshToken: fakeJwt(3600),
          user: { id: "1" },
        }),
      );
      expect(getAuth()?.user.id).toBe("1");
    });

    it("la sesión se cierra cuando el access y el refresh token vencieron", () => {
      localStorage.setItem(
        AUTH_KEY,
        JSON.stringify({
          token: fakeJwt(-60),
          refreshToken: fakeJwt(-10),
          user: { id: "1" },
        }),
      );
      expect(getAuth()).toBeNull();
      expect(localStorage.getItem(AUTH_KEY)).toBeNull();
    });

    it("renueva el access token vencido con /auth/refresh antes de llamar a la API", async () => {
      const nuevoAccess = fakeJwt(3600, { tipo: "access" });
      const nuevoRefresh = fakeJwt(7 * 86400, { tipo: "refresh" });
      localStorage.setItem(
        AUTH_KEY,
        JSON.stringify({
          token: fakeJwt(-60),
          refreshToken: fakeJwt(3600),
          user: { id: "1" },
        }),
      );
      const fetchSpy = spyOn(window, "fetch").and.callFake((url, opciones) =>
        url.endsWith("/auth/refresh")
          ? jsonResponse(200, {
              token: nuevoAccess,
              refreshToken: nuevoRefresh,
            })
          : jsonResponse(200, {
              ok: true,
              auth: opciones.headers.Authorization,
            }),
      );
      const r = await request("/usuarios/me");
      expect(fetchSpy.calls.count()).toBe(2);
      expect(fetchSpy.calls.argsFor(0)[0]).toMatch(/\/auth\/refresh$/);
      expect(r.auth).toBe("Bearer " + nuevoAccess);
      const guardada = JSON.parse(localStorage.getItem(AUTH_KEY));
      expect(guardada.token).toBe(nuevoAccess);
      expect(guardada.refreshToken).toBe(nuevoRefresh);
      expect(guardada.user.id).toBe("1");
    });

    it("si la API responde 401, renueva la sesión una vez y repite la petición", async () => {
      const nuevoAccess = fakeJwt(3600);
      localStorage.setItem(
        AUTH_KEY,
        JSON.stringify({
          token: fakeJwt(3600),
          refreshToken: fakeJwt(3600),
          user: { id: "1" },
        }),
      );
      let llamadasApi = 0;
      spyOn(window, "fetch").and.callFake((url) => {
        if (url.endsWith("/auth/refresh"))
          return jsonResponse(200, {
            token: nuevoAccess,
            refreshToken: fakeJwt(7200),
          });
        llamadasApi++;
        return llamadasApi === 1
          ? jsonResponse(401, { message: "expirado" })
          : jsonResponse(200, { ok: true });
      });
      const r = await request("/ordenes/mias");
      expect(r.ok).toBeTrue();
      expect(llamadasApi).toBe(2);
    });

    it("si el refresh token es rechazado, cierra la sesión", async () => {
      localStorage.setItem(
        AUTH_KEY,
        JSON.stringify({
          token: fakeJwt(-60),
          refreshToken: fakeJwt(3600),
          user: { id: "1" },
        }),
      );
      spyOn(window, "fetch").and.callFake((url) =>
        url.endsWith("/auth/refresh")
          ? jsonResponse(401, { message: "La sesión expiró" })
          : jsonResponse(401, { message: "sin token" }),
      );
      await request("/productos", { auth: true }).catch(() => null);
      expect(localStorage.getItem(AUTH_KEY)).toBeNull();
    });
  });
});
