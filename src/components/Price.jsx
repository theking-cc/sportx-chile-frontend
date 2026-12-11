import { money } from "../data/seed.js";
import {
  enOferta,
  precioVenta,
  descuentoPorcentaje,
} from "../services/cart.js";

// Muestra el precio de un producto. Si está en oferta, tacha el precio normal,
// destaca el precio rebajado y agrega el porcentaje de descuento.
export default function Price({ product, className = "fw-bold" }) {
  if (!enOferta(product))
    return <p className={className}>{money(product.precio)}</p>;
  return (
    <p className={className}>
      <span className="badge text-bg-danger me-2">
        -{descuentoPorcentaje(product)}%
      </span>
      <del className="text-muted fw-normal me-2" aria-label="Precio normal">
        {money(product.precio)}
      </del>
      <span className="text-danger" aria-label="Precio de oferta">
        {money(precioVenta(product))}
      </span>
    </p>
  );
}
