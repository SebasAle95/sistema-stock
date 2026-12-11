import { z } from 'zod';
import { esquemaDinero, esquemaId, esquemaMotivo, esquemaPaginacion } from './comunes';
import { TIPOS_DOCUMENTO_ARGENTINA } from '../types/clientes';

const textoOpcional = (max: number) => z.string().trim().max(max).nullable().optional();
const tipoDocumentoOpcional = z.preprocess((valor) => valor === '' ? null : valor, z.enum(TIPOS_DOCUMENTO_ARGENTINA).nullable().optional());

export const esquemaCliente = z.object({
  nombre: z.string({ error: 'IngresÃ¡ el nombre del cliente' }).trim().min(2).max(160),
  tipoDocumento: tipoDocumentoOpcional,
  numeroDocumento: textoOpcional(30),
  cuit: textoOpcional(20),
  telefono: textoOpcional(40),
  notas: textoOpcional(500),
});

export const esquemaFiltrosClientes = esquemaPaginacion.extend({
  buscar: z.string().trim().max(160).optional(),
  soloConSaldo: z.coerce.boolean().default(false),
});

export const esquemaPagoCuenta = z.object({
  monto: esquemaDinero('IngresÃ¡ el monto').refine((n) => n > 0, 'Tiene que ser mayor que cero'),
  medioPago: z.string().trim().min(2).max(40).default('efectivo'),
  nota: esquemaMotivo('IndicÃ¡ una nota').optional(),
});

export const esquemaAjusteCuenta = z.object({
  tipo: z.enum(['ajuste_debito', 'ajuste_credito']),
  monto: esquemaDinero('IngresÃ¡ el monto').refine((n) => n > 0, 'Tiene que ser mayor que cero'),
  nota: esquemaMotivo('IndicÃ¡ el motivo'),
});

export { esquemaId };
export type DatosCliente = z.infer<typeof esquemaCliente>;
export type FiltrosClientes = z.infer<typeof esquemaFiltrosClientes>;
export type DatosPagoCuenta = z.infer<typeof esquemaPagoCuenta>;
export type DatosAjusteCuenta = z.infer<typeof esquemaAjusteCuenta>;
