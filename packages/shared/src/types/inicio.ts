/** Un modelo (o producto suelto) con lo que le falta de stock. */
export interface FaltanteDeStock {
  nombre: string;
  /** Si es una prenda con talles y colores, su modelo. */
  modeloId: string | null;
  /** Combinaciones afectadas ("Negro · 36") con su stock. Vacío para un producto suelto. */
  combinaciones: { etiqueta: string; stock: number }[];
  /** Stock del producto suelto; null para un modelo. */
  stock: number | null;
}

export interface ListaDeFaltantes {
  /** Cuántos productos o combinaciones en total (la lista puede venir recortada). */
  total: number;
  grupos: FaltanteDeStock[];
}

/** Panorama de Inicio (funcionalidad "inicio-completo"). Cada parte respeta los permisos de quien lo pide. */
export interface ResumenInicio {
  /** Si el usuario opera la caja; si no, no se muestra el estado de la caja. */
  veCaja: boolean;
  caja: { numero: number; abiertaPor: string; abiertaEn: string } | null;
  hoy: {
    ventas: number;
    unidades: number;
    /** Solo con el permiso de ver los totales de caja. */
    recaudacion: number | null;
  };
  sinStock: ListaDeFaltantes;
  porAgotarse: ListaDeFaltantes;
  /** Últimos 7 días, en unidades. Las prendas se suman por modelo. */
  masVendidos: { nombre: string; modeloId: string | null; unidades: number }[];
}
