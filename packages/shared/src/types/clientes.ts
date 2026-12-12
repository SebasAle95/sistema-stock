/** Tipos de documento de identidad utilizados en registros argentinos. */
export const TIPOS_DOCUMENTO_ARGENTINA = ['DNI', 'DNI_E', 'CI', 'PASAPORTE', 'LE', 'LC', 'IDENTIFICACION_EXTRANJERA'] as const;
export type TipoDocumentoArgentina = (typeof TIPOS_DOCUMENTO_ARGENTINA)[number];

export interface ClienteResumen {
  id: string;
  nombre: string;
  tipoDocumento: string | null;
  numeroDocumento: string | null;
  cuit: string | null;
  telefono: string | null;
  notas: string | null;
  activo: boolean;
  saldo: number;
  creadoEn: string;
}

export interface MovimientoCuenta {
  id: string;
  tipo: 'venta' | 'pago' | 'ajuste_debito' | 'ajuste_credito' | 'anulacion_venta' | 'devolucion';
  monto: number;
  medioPago: string | null;
  nota: string | null;
  ventaId: string | null;
  usuario: { id: string; nombre: string };
  creadoEn: string;
}

export interface ClienteDetalle extends ClienteResumen {
  movimientos: MovimientoCuenta[];
}
