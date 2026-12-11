import { Routes, Route, Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import Navbar from "./components/Navbar.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import { useShop } from "./context/ShopContext.jsx";
import Home from "./pages/Home.jsx";
import Catalog from "./pages/Catalog.jsx";
import Offers from "./pages/Offers.jsx";
import Detail from "./pages/Detail.jsx";
import Cart from "./pages/Cart.jsx";
import Checkout from "./pages/Checkout.jsx";
import Confirmation from "./pages/Confirmation.jsx";
import About from "./pages/About.jsx";
import Blog from "./pages/Blog.jsx";
import Article from "./pages/Article.jsx";
import Contact from "./pages/Contact.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import GoogleRegister from "./pages/GoogleRegister.jsx";
import PagoResultado from "./pages/PagoResultado.jsx";
import Profile from "./pages/Profile.jsx";
import Orders from "./pages/Orders.jsx";
import OrderDetail from "./pages/OrderDetail.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import AdminProducts from "./pages/AdminProducts.jsx";
import ProductForm from "./pages/ProductForm.jsx";
import AdminUsers from "./pages/AdminUsers.jsx";
import UserForm from "./pages/UserForm.jsx";
import AdminOrders from "./pages/AdminOrders.jsx";
import AdminProductDetail from "./pages/AdminProductDetail.jsx";
import AdminOrderDetail from "./pages/AdminOrderDetail.jsx";

export const VIEW_ROUTES = [
  ["/", Home],
  ["/productos", Catalog],
  ["/ofertas", Offers],
  ["/productos/:id", Detail],
  ["/carrito", Cart],
  ["/finalizar-compra", Checkout, "user"],
  ["/compra-confirmada/:id", Confirmation, "user"],
  ["/pago/resultado", PagoResultado, "user"],
  ["/nosotros", About],
  ["/blogs", Blog],
  ["/blogs/:id", Article],
  ["/contacto", Contact],
  ["/login", Login],
  ["/registro", Register],
  ["/registro-google", GoogleRegister],
  ["/perfil", Profile, "user"],
  ["/pedidos", Orders, "user"],
  ["/pedidos/:id", OrderDetail, "user"],
  ["/admin", AdminDashboard, "staff"],
  ["/admin/productos", AdminProducts, "staff"],
  ["/admin/productos/:id?/editar", ProductForm, "admin"],
  ["/admin/productos/:id", AdminProductDetail, "staff"],
  ["/admin/usuarios", AdminUsers, "admin"],
  ["/admin/usuarios/:id?/editar", UserForm, "admin"],
  ["/admin/pedidos", AdminOrders, "staff"],
  ["/admin/pedidos/:id", AdminOrderDetail, "staff"],
];
function Page({ Component, access }) {
  const location = useLocation();
  const roles =
    access === "staff"
      ? ["Administrador", "Vendedor"]
      : access === "admin"
        ? ["Administrador"]
        : undefined;
  const page = <Component key={location.pathname} />;
  return access ? <ProtectedRoute roles={roles}>{page}</ProtectedRoute> : page;
}
export default function App() {
  const { message, dismiss, online } = useShop();
  const location = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);
  // Los avisos se cierran solos tras unos segundos para no seguir al usuario.
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(dismiss, 5000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [message]);
  return (
    <div className="d-flex flex-column min-vh-100">
      <Navbar />
      <main id="main-content" className="container py-4 py-md-5 flex-grow-1">
        {online === false && (
          <p className="small text-muted border rounded p-2">
            Sin conexión con el servidor: se muestran datos locales de
            demostración.
          </p>
        )}
        {message && (
          <div
            role="status"
            className="alert alert-info d-flex justify-content-between align-items-center"
          >
            {message}
            <button
              className="btn-close"
              aria-label="Cerrar mensaje"
              onClick={dismiss}
            />
          </div>
        )}
        <Routes>
          {VIEW_ROUTES.map(([path, Component, access]) => (
            <Route
              key={path}
              path={path}
              element={<Page Component={Component} access={access} />}
            />
          ))}
          <Route
            path="/admin/productos/nuevo"
            element={<Page Component={ProductForm} access="admin" />}
          />
          <Route
            path="/admin/usuarios/nuevo"
            element={<Page Component={UserForm} access="admin" />}
          />
          <Route
            path="*"
            element={
              <>
                <h1>Página no encontrada</h1>
                <Link to="/">Volver al inicio</Link>
              </>
            }
          />
        </Routes>
      </main>
      <footer className="bg-dark text-white py-4 text-center">
        <img
          src="brand/sportx-logo-blanco.svg"
          alt="SportX Chile"
          className="footer-logo mb-2"
          width="120"
          height="20"
        />
        <p className="mb-1">Equipamiento deportivo</p>
        <p className="small mb-0">
          Proyecto académico · Compras de demostración
        </p>
      </footer>
    </div>
  );
}
