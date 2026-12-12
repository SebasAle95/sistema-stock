import { z } from 'zod';
import { esquemaDinero, esquemaId, esquemaMotivo, esquemaPaginacion } from './comunes';
import { TIPOS_DOCUMENTO_ARGENTINA } from '../types/clientes';
import { esquemaMedioDePago, MEDIO_CUENTA_CORRIENTE, MEDIO_EFECTIVO } from './ventas';

const textoOpcional = (max: number) => z.string().trim().max(max).nullable().optional();
const tipoDocumentoOpcional = z.preprocess((valor) => valor === '' ? null : valor, z.enum(TIPOS_DOCUMENTO_ARGENTINA).nullable().optional());

export const esquemaCliente = z.object({
  nombre: z.string({ error: 'Ingresá el nombre del cliente' }).trim().min(2).max(160),
  tipoDocumento: tipoDocumentoOpcional,
  numeroDocumento: textoOpcional(30),
  cuit: textoOpcional(20),
  telefono: textoOpcional(40),
  notas: textoOpcional(500),
});

export const esquemaFiltrosClientes = esquemaPaginacion.extend({
  buscar: z.string().trim().max(160).optional(),
  /** "true"/"false" de la URL. Con z.coerce.boolean() el texto "false" daba verdadero. */
  soloConSaldo: z.stringbool().default(false),
});

/** Con qué se puede pagar una cuenta: cualquier medio del negocio, menos la cuenta corriente. */
export const esquemaMedioPagoCuenta = esquemaMedioDePago.refine(
  (id) => id !== MEDIO_CUENTA_CORRIENTE,
  'Una cuenta no se paga con cuenta corriente',
);

export const esquemaPagoCuenta = z.object({
  monto: esquemaDinero('Ingresá el monto').refine((n) => n > 0, 'Tiene que ser mayor que cero'),
  medioPago: esquemaMedioPagoCuenta.default(MEDIO_EFECTIVO),
  /** Opcional: vacía cuenta como "sin nota". */
  nota: z
    .string()
    .trim()
    .max(200, 'Puede tener hasta 200 caracteres')
    .optional()
    .transform((nota) => nota || undefined),
});

export const esquemaAjusteCuenta = z.object({
  tipo: z.enum(['ajuste_debito', 'ajuste_credito']),
  monto: esquemaDinero('Ingresá el monto').refine((n) => n > 0, 'Tiene que ser mayor que cero'),
  nota: esquemaMotivo('Indicá el motivo'),
});

export { esquemaId };
export type DatosCliente = z.infer<typeof esquemaCliente>;
export type FiltrosClientes = z.infer<typeof esquemaFiltrosClientes>;
export type DatosPagoCuenta = z.infer<typeof esquemaPagoCuenta>;
export type DatosAjusteCuenta = z.infer<typeof esquemaAjusteCuenta>;
