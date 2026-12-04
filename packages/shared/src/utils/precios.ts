import { tieneFuncionalidad } from '../config/negocio';
import { MEDIO_EFECTIVO } from '../schemas/ventas';

const conPrecioEfectivo = tieneFuncionalidad('precio-efectivo');

/**
 * Precio por unidad según cómo paga el cliente. Con la funcionalidad "precio-efectivo",
 * en efectivo se cobra el precio de efectivo (si el producto lo tiene); si no, el de lista.
 * La API lo usa para cobrar y la web, para mostrar el total.
 */
export function precioSegunMedio(producto: { precioVenta: number; precioEfectivo?: number | null }, medioPago: string): number {
  if (conPrecioEfectivo && medioPago === MEDIO_EFECTIVO && producto.precioEfectivo != null) return producto.precioEfectivo;
  return producto.precioVenta;
}
