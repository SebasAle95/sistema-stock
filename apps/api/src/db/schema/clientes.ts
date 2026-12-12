import { boolean, index, pgEnum, pgTable, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { dinero, fecha } from './columnas';
import { usuarios } from './usuarios';
import { ventas } from './ventas';

export const clientes = pgTable(
  'clientes',
  {
    id: uuid().primaryKey().defaultRandom(),
    nombre: text().notNull(),
    nombreNormalizado: text().notNull(),
    tipoDocumento: text(),
    numeroDocumento: text(),
    cuit: text(),
    telefono: text(),
    notas: text(),
    activo: boolean().notNull().default(true),
    creadoEn: fecha().notNull().defaultNow(),
    actualizadoEn: fecha().notNull().defaultNow(),
  },
  (tabla) => [
    uniqueIndex('clientes_cuit_unico').on(tabla.cuit),
    uniqueIndex('clientes_documento_unico').on(tabla.tipoDocumento, tabla.numeroDocumento),
    index('clientes_nombre_normalizado_idx').on(tabla.nombreNormalizado),
  ],
).enableRLS();

export const tipoMovimientoCuenta = pgEnum('tipo_movimiento_cuenta', [
  'venta',
  'pago',
  'ajuste_debito',
  'ajuste_credito',
  'anulacion_venta',
  'devolucion',
]);

export const movimientosCuenta = pgTable(
  'movimientos_cuenta',
  {
    id: uuid().primaryKey().defaultRandom(),
    clienteId: uuid().notNull().references(() => clientes.id, { onDelete: 'restrict' }),
    ventaId: uuid().references(() => ventas.id, { onDelete: 'restrict' }),
    tipo: tipoMovimientoCuenta().notNull(),
    monto: dinero().notNull(),
    medioPago: text(),
    nota: text(),
    usuarioId: uuid().notNull().references(() => usuarios.id, { onDelete: 'restrict' }),
    creadoEn: fecha().notNull().defaultNow(),
  },
  (tabla) => [
    index('movimientos_cuenta_cliente_idx').on(tabla.clienteId, tabla.creadoEn),
    uniqueIndex('movimientos_cuenta_venta_tipo_unico').on(tabla.ventaId, tabla.tipo),
  ],
).enableRLS();

export type FilaCliente = typeof clientes.$inferSelect;
export type FilaMovimientoCuenta = typeof movimientosCuenta.$inferSelect;
