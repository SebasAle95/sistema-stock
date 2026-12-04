import { and, asc, desc, eq, sql, type SQL } from 'drizzle-orm';
import { obtenerDb } from '../../db/client';
import { modelos, productos, ventaItems, ventas } from '../../db/schema';
import { entreFechas } from '../../utils/fechas';

interface Rango {
  desde: string;
  hasta: string;
}

const numero = (expresion: SQL) => expresion.mapWith(Number);
const ventasValidas = (rango: Rango) => and(eq(ventas.anulada, false), ...entreFechas(ventas.creadoEn, rango));

/** Productos activos que llevan stock y cumplen la condición, con su modelo, ordenados para agrupar. */
function faltantes(condicion: SQL, limite: number) {
  return obtenerDb()
    .select({
      id: productos.id,
      nombre: productos.nombre,
      stock: productos.stock,
      talle: productos.talle,
      color: productos.color,
      modeloId: productos.modeloId,
      modeloNombre: modelos.nombre,
    })
    .from(productos)
    .leftJoin(modelos, eq(productos.modeloId, modelos.id))
    .where(and(eq(productos.activo, true), eq(productos.controlaStock, true), condicion))
    .orderBy(
      asc(sql`coalesce(${modelos.nombreBusqueda}, ${productos.nombreBusqueda})`),
      asc(productos.color),
      asc(productos.talle),
    )
    .limit(limite);
}

export type FilaFaltante = Awaited<ReturnType<typeof faltantes>>[number];

export const inicioRepository = {
  async ventasDelDia(dia: string) {
    const rango = { desde: dia, hasta: dia };
    const [[totales], [items]] = await Promise.all([
      obtenerDb()
        .select({ ventas: numero(sql`count(*)`), recaudacion: numero(sql`coalesce(sum(${ventas.total}), 0)`) })
        .from(ventas)
        .where(ventasValidas(rango)),
      obtenerDb()
        .select({ unidades: numero(sql`coalesce(sum(${ventaItems.cantidad}), 0)`) })
        .from(ventaItems)
        .innerJoin(ventas, eq(ventaItems.ventaId, ventas.id))
        .where(ventasValidas(rango)),
    ]);
    return { ventas: totales?.ventas ?? 0, recaudacion: totales?.recaudacion ?? 0, unidades: items?.unidades ?? 0 };
  },

  sinStock: (limite: number) => faltantes(sql`${productos.stock} <= 0`, limite),

  porAgotarse: (limite: number) =>
    faltantes(sql`${productos.stock} > 0 and ${productos.stock} <= ${productos.stockMinimo}`, limite),

  /** Unidades vendidas en el rango; las combinaciones de un modelo se suman como el modelo. */
  masVendidos(rango: Rango, limite: number) {
    const clave = sql`coalesce(${modelos.id}::text, ${ventaItems.productoId}::text)`;
    return obtenerDb()
      .select({
        nombre: sql<string>`coalesce(max(${modelos.nombre}), max(${ventaItems.nombre}))`,
        modeloId: sql<string | null>`max(${modelos.id}::text)`,
        unidades: numero(sql`sum(${ventaItems.cantidad})`),
      })
      .from(ventaItems)
      .innerJoin(ventas, eq(ventaItems.ventaId, ventas.id))
      .leftJoin(productos, eq(ventaItems.productoId, productos.id))
      .leftJoin(modelos, eq(productos.modeloId, modelos.id))
      .where(ventasValidas(rango))
      .groupBy(clave)
      .orderBy(desc(sql`sum(${ventaItems.cantidad})`))
      .limit(limite);
  },
};
