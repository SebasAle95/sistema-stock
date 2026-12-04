import {
  hoyEnNegocio,
  sumarDias,
  tienePermiso,
  type FaltanteDeStock,
  type ListaDeFaltantes,
  type ResumenInicio,
  type Usuario,
} from '@stock/shared';
import { cajaRepository } from '../caja/caja.repository';
import { inicioRepository, type FilaFaltante } from './inicio.repository';

/** Cuántos renglones se leen y cuántos modelos (o productos) se muestran por lista. */
const MAXIMO_FILAS = 500;
const MAXIMO_GRUPOS = 8;

/** Las combinaciones de un mismo modelo van juntas: "Palazzo Silver: Negro · 36, Vino · 40". */
function agrupar(filas: FilaFaltante[]): ListaDeFaltantes {
  const grupos = new Map<string, FaltanteDeStock>();
  for (const fila of filas) {
    const clave = fila.modeloId ?? `p:${fila.id}`;
    let grupo = grupos.get(clave);
    if (!grupo) {
      grupo = {
        nombre: fila.modeloNombre ?? fila.nombre,
        modeloId: fila.modeloId,
        combinaciones: [],
        stock: fila.modeloId ? null : fila.stock,
      };
      grupos.set(clave, grupo);
    }
    if (fila.modeloId) {
      grupo.combinaciones.push({
        etiqueta: [fila.color, fila.talle].filter(Boolean).join(' · ') || 'Única',
        stock: fila.stock,
      });
    }
  }
  return { total: filas.length, grupos: [...grupos.values()].slice(0, MAXIMO_GRUPOS) };
}

export const inicioService = {
  async resumen(usuario: Usuario): Promise<ResumenInicio> {
    const hoy = hoyEnNegocio();
    const veCaja = tienePermiso(usuario, 'caja.operar');

    const [caja, delDia, sinStock, porAgotarse, masVendidos] = await Promise.all([
      veCaja ? cajaRepository.buscarAbierta() : Promise.resolve(undefined),
      inicioRepository.ventasDelDia(hoy),
      inicioRepository.sinStock(MAXIMO_FILAS),
      inicioRepository.porAgotarse(MAXIMO_FILAS),
      inicioRepository.masVendidos({ desde: sumarDias(hoy, -6), hasta: hoy }, 5),
    ]);

    return {
      veCaja,
      caja: caja
        ? { numero: caja.numero, abiertaPor: caja.abiertaPorNombre, abiertaEn: caja.abiertaEn.toISOString() }
        : null,
      hoy: {
        ventas: delDia.ventas,
        unidades: delDia.unidades,
        // Con cierre a ciegas, el vendedor no ve montos.
        recaudacion: tienePermiso(usuario, 'caja.ver_totales') ? delDia.recaudacion : null,
      },
      sinStock: agrupar(sinStock),
      porAgotarse: agrupar(porAgotarse),
      masVendidos: masVendidos.map((m) => ({ nombre: m.nombre, modeloId: m.modeloId, unidades: m.unidades })),
    };
  },
};
