import type { DatosAjusteCuenta, DatosCliente, DatosPagoCuenta, FiltrosClientes } from '@stock/shared';
import { and, asc, count, desc, eq, ilike, inArray, isNull, or, sql } from 'drizzle-orm';
import { obtenerDb } from '../../db/client';
import { cajas, clientes, movimientosCaja, movimientosCuenta, usuarios, ventas } from '../../db/schema';
import { MEDIO_EFECTIVO } from '@stock/shared';

const saldoSql = sql<number>`coalesce(sum(case when ${movimientosCuenta.tipo} in ('venta', 'ajuste_debito') then ${movimientosCuenta.monto} else -${movimientosCuenta.monto} end), 0)::numeric`;

export const clientesRepository = {
  async listar(filtros: FiltrosClientes) {
    const donde = and(
      eq(clientes.activo, true),
      filtros.buscar ? or(ilike(clientes.nombre, `%${filtros.buscar}%`), ilike(clientes.cuit, `%${filtros.buscar}%`), ilike(clientes.numeroDocumento, `%${filtros.buscar}%`)) : undefined,
    );
    // El filtro de saldo va en SQL (antes de paginar): filtrar después dejaba páginas incompletas.
    const teniendo = filtros.soloConSaldo ? sql`${saldoSql} > 0` : undefined;
    const filas = await obtenerDb()
      .select({ cliente: clientes, saldo: saldoSql })
      .from(clientes)
      .leftJoin(movimientosCuenta, eq(movimientosCuenta.clienteId, clientes.id))
      .where(donde)
      .groupBy(clientes.id)
      .having(teniendo)
      .orderBy(asc(clientes.nombreNormalizado))
      .limit(filtros.porPagina)
      .offset((filtros.pagina - 1) * filtros.porPagina);

    const coincidentes = obtenerDb()
      .select({ id: clientes.id })
      .from(clientes)
      .leftJoin(movimientosCuenta, eq(movimientosCuenta.clienteId, clientes.id))
      .where(donde)
      .groupBy(clientes.id)
      .having(teniendo)
      .as('coincidentes');
    const [totales] = await obtenerDb().select({ total: count() }).from(coincidentes);

    return { items: filas.map((f) => ({ ...f.cliente, saldo: Number(f.saldo) })), total: totales?.total ?? 0 };
  },

  async buscarPorId(id: string) {
    const [fila] = await obtenerDb().select().from(clientes).where(eq(clientes.id, id)).limit(1);
    return fila;
  },

  async buscarPorNombreNormalizado(nombreNormalizado: string) {
    return obtenerDb()
      .select({ id: clientes.id, nombre: clientes.nombre, cuit: clientes.cuit, numeroDocumento: clientes.numeroDocumento })
      .from(clientes)
      .where(and(eq(clientes.nombreNormalizado, nombreNormalizado), eq(clientes.activo, true)))
      .orderBy(asc(clientes.nombre));
  },

  async buscarPorIdentidad(cuit: string | null, tipoDocumento: string | null, numeroDocumento: string | null, exceptoId?: string) {
    // Sin CUIT ni documento no hay con qué comparar: si no, cualquier cliente activo contaba como duplicado.
    if (!cuit && !(tipoDocumento && numeroDocumento)) return [];
    return obtenerDb()
      .select({ id: clientes.id, nombre: clientes.nombre })
      .from(clientes)
      .where(
        and(
          eq(clientes.activo, true),
          exceptoId ? sql`${clientes.id} <> ${exceptoId}` : undefined,
          cuit ? eq(clientes.cuit, cuit) : undefined,
          !cuit && tipoDocumento && numeroDocumento ? and(eq(clientes.tipoDocumento, tipoDocumento), eq(clientes.numeroDocumento, numeroDocumento)) : undefined,
        ),
      )
      .limit(1);
  },

  async crear(datos: DatosCliente & { nombreNormalizado: string }) {
    const [fila] = await obtenerDb().insert(clientes).values(datos).returning();
    if (!fila) throw new Error('No se pudo crear el cliente');
    return fila;
  },

  async editar(id: string, datos: DatosCliente & { nombreNormalizado: string }) {
    const [fila] = await obtenerDb().update(clientes).set({ ...datos, actualizadoEn: new Date() }).where(eq(clientes.id, id)).returning();
    return fila;
  },

  async detalle(id: string) {
    const [cliente] = await obtenerDb().select().from(clientes).where(eq(clientes.id, id)).limit(1);
    if (!cliente) return undefined;
    const movimientos = await obtenerDb()
      .select({ movimiento: movimientosCuenta, usuarioNombre: usuarios.nombre })
      .from(movimientosCuenta)
      .innerJoin(usuarios, eq(movimientosCuenta.usuarioId, usuarios.id))
      .where(eq(movimientosCuenta.clienteId, id))
      .orderBy(desc(movimientosCuenta.creadoEn));
    const saldo = movimientos.reduce((total, { movimiento }) =>
      ['venta', 'ajuste_debito'].includes(movimiento.tipo) ? total + Number(movimiento.monto) : total - Number(movimiento.monto), 0);
    return { cliente, saldo, movimientos: movimientos.map(({ movimiento, usuarioNombre }) => ({ ...movimiento, usuarioNombre })) };
  },

  async registrarPago(clienteId: string, usuarioId: string, datos: DatosPagoCuenta) {
    return obtenerDb().transaction(async (tx) => {
      const [cliente] = await tx.select({ id: clientes.id, nombre: clientes.nombre }).from(clientes).where(eq(clientes.id, clienteId)).for('update');
      if (!cliente) return { error: 'No existe el cliente' as const };
      const [saldoFila] = await tx.select({ saldo: saldoSql }).from(movimientosCuenta).where(eq(movimientosCuenta.clienteId, clienteId));
      const saldo = Number(saldoFila?.saldo ?? 0);
      if (datos.monto > saldo) return { error: 'El pago supera el saldo pendiente' as const };
      if (datos.medioPago === MEDIO_EFECTIVO) {
        const [caja] = await tx.select({ id: cajas.id }).from(cajas).where(isNull(cajas.cerradaEn)).for('update');
        if (!caja) return { error: 'No hay una caja abierta para registrar el pago en efectivo' as const };
        await tx.insert(movimientosCaja).values({
          cajaId: caja.id,
          tipo: 'ingreso',
          monto: datos.monto,
          motivo: `Pago de cuenta corriente: ${cliente.nombre}`,
          usuarioId,
        });
      }
      const [movimiento] = await tx.insert(movimientosCuenta).values({ clienteId, tipo: 'pago', monto: datos.monto, medioPago: datos.medioPago, nota: datos.nota, usuarioId }).returning();
      return { movimiento };
    });
  },

  async registrarAjuste(clienteId: string, usuarioId: string, datos: DatosAjusteCuenta) {
    const [movimiento] = await obtenerDb().insert(movimientosCuenta).values({ clienteId, tipo: datos.tipo, monto: datos.monto, nota: datos.nota, usuarioId }).returning();
    return movimiento;
  },
};
