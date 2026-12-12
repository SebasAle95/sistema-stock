import { normalizarParaBusqueda, type ClienteDetalle, type ClienteResumen, type DatosAjusteCuenta, type DatosCliente, type DatosPagoCuenta, type FiltrosClientes, type Usuario } from '@stock/shared';
import { clientesRepository } from './clientes.repository';
import { errores } from '../../shared/errors/AppError';

function validarCuit(cuit: string) {
  if (cuit.length !== 11) return false;
  const pesos = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
  const suma = pesos.reduce((total, peso, indice) => total + Number(cuit[indice]) * peso, 0);
  const digito = 11 - (suma % 11);
  const verificador = digito === 11 ? 0 : digito === 10 ? 9 : digito;
  return Number(cuit[10]) === verificador;
}

function identidad(datos: DatosCliente) {
  const cuit = datos.cuit?.replace(/[^0-9]/g, '') || null;
  const tipoDocumento = datos.tipoDocumento ? datos.tipoDocumento.trim().toUpperCase() as NonNullable<DatosCliente['tipoDocumento']> : null;
  const numeroDocumento = datos.numeroDocumento?.replace(/[^0-9A-Za-z]/g, '') || null;
  if (cuit && !validarCuit(cuit)) throw errores.solicitudInvalida('El CUIT no es válido');
  if ((tipoDocumento && !numeroDocumento) || (!tipoDocumento && numeroDocumento)) throw errores.solicitudInvalida('Tipo y número de documento son obligatorios juntos');
  return { ...datos, cuit, tipoDocumento, numeroDocumento, nombreNormalizado: normalizarParaBusqueda(datos.nombre) };
}

function resumen(fila: any): ClienteResumen {
  return { id: fila.id, nombre: fila.nombre, tipoDocumento: fila.tipoDocumento, numeroDocumento: fila.numeroDocumento, cuit: fila.cuit, telefono: fila.telefono, notas: fila.notas, activo: fila.activo, saldo: Number(fila.saldo ?? 0), creadoEn: fila.creadoEn.toISOString() };
}

export const clientesService = {
  async listar(filtros: FiltrosClientes) {
    const { items, total } = await clientesRepository.listar(filtros);
    return { items: items.map(resumen), total, pagina: filtros.pagina, porPagina: filtros.porPagina };
  },

  async sugerenciasNombre(nombre: string) {
    return clientesRepository.buscarPorNombreNormalizado(normalizarParaBusqueda(nombre));
  },

  async crear(datos: DatosCliente): Promise<ClienteResumen> {
    const normalizados = identidad(datos);
    const duplicado = await clientesRepository.buscarPorIdentidad(normalizados.cuit, normalizados.tipoDocumento, normalizados.numeroDocumento);
    if (duplicado[0]) throw errores.conflicto(`Ya existe el cliente "${duplicado[0].nombre}" con ese identificador`);
    try {
      return resumen(await clientesRepository.crear(normalizados));
    } catch (error: any) {
      if (error?.code === '23505') throw errores.conflicto('Ya existe un cliente con ese CUIT o documento');
      throw error;
    }
  },

  async editar(id: string, datos: DatosCliente): Promise<ClienteResumen> {
    if (!(await clientesRepository.buscarPorId(id))) throw errores.noEncontrado('No existe el cliente');
    const normalizados = identidad(datos);
    const duplicado = await clientesRepository.buscarPorIdentidad(normalizados.cuit, normalizados.tipoDocumento, normalizados.numeroDocumento, id);
    if (duplicado[0]) throw errores.conflicto(`Ya existe el cliente "${duplicado[0].nombre}" con ese identificador`);
    return resumen((await clientesRepository.editar(id, normalizados))!);
  },

  async detalle(id: string): Promise<ClienteDetalle> {
    const detalle = await clientesRepository.detalle(id);
    if (!detalle) throw errores.noEncontrado('No existe el cliente');
    return { ...resumen({ ...detalle.cliente, saldo: detalle.saldo }), movimientos: detalle.movimientos.map((m: any) => ({ id: m.id, tipo: m.tipo, monto: Number(m.monto), medioPago: m.medioPago, nota: m.nota, ventaId: m.ventaId, usuario: { id: m.usuarioId, nombre: m.usuarioNombre }, creadoEn: m.creadoEn.toISOString() })) };
  },

  async registrarPago(id: string, datos: DatosPagoCuenta, usuario: Usuario) {
    const resultado = await clientesRepository.registrarPago(id, usuario.id, datos);
    if ('error' in resultado) {
      const clave: 'noEncontrado' | 'solicitudInvalida' = resultado.error === 'No existe el cliente' ? 'noEncontrado' : 'solicitudInvalida';
      throw errores[clave](resultado.error ?? 'No se pudo registrar el pago');
    }
    return this.detalle(id);
  },

  async registrarAjuste(id: string, datos: DatosAjusteCuenta, usuario: Usuario) {
    if (!(await clientesRepository.buscarPorId(id))) throw errores.noEncontrado('No existe el cliente');
    await clientesRepository.registrarAjuste(id, usuario.id, datos);
    return this.detalle(id);
  },
};
