import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useShop } from "../context/ShopContext.jsx";
import ProductCard from "../components/ProductCard.jsx";
import { api } from "../services/api.js";
import { enOferta } from "../services/cart.js";

// Vista Ofertas: productos con precio rebajado.
// Con backend usa GET /api/v1/productos/ofertas; sin backend filtra los datos locales.
export default function Offers() {
  const { products, online, loading } = useShop();
  const [remotas, setRemotas] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (online !== true) return;
    let activo = true;
    api
      .ofertas()
      .then((lista) => activo && setRemotas(lista))
      .catch((e) => activo && setError(e.message));
    return () => {
      activo = false;
    };
  }, [online]);

  // Se combinan con el catálogo del contexto para reflejar el stock actualizado.
  const ofertas =
    online === true && remotas
      ? remotas.map((o) => products.find((p) => p.id === o.id) || o)
      : products.filter(enOferta);

  return (
    <>
      <section className="mb-4">
        <h1>Ofertas</h1>
        <p className="text-muted">
          Productos con precio rebajado por tiempo limitado. El descuento se
          aplica automáticamente en el carrito.
        </p>
      </section>
      {error && (
        <p role="alert" className="alert alert-warning">
          {error}
        </p>
      )}
      <div className="row g-4">
        {ofertas.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
      {!ofertas.length && (
        <p role="status">
          {loading || (online === true && !remotas && !error) ? (
            "Cargando ofertas…"
          ) : (
            <>
              No hay ofertas vigentes.{" "}
              <Link to="/productos">Ver todos los productos</Link>
            </>
          )}
        </p>
      )}
    </>
  );
}
