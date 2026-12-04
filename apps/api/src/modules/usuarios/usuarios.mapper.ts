import { calcularPermisos, tieneFuncionalidad, type Usuario } from '@stock/shared';
import type { FilaUsuario } from '../../db/schema';

const conPermisos = tieneFuncionalidad('permisos');

/** Convierte la fila de la base en el usuario que devuelve la API (sin hash ni datos internos). */
export function aUsuarioPublico(fila: FilaUsuario): Usuario {
  return {
    id: fila.id,
    nombre: fila.nombre,
    usuario: fila.usuario,
    dni: fila.dni,
    rol: fila.rol,
    permisos: calcularPermisos(
      fila.rol,
      // Sin la funcionalidad "permisos", cada uno tiene exactamente los de su rol.
      conPermisos ? { agregados: fila.permisosAgregados, quitados: fila.permisosQuitados } : undefined,
    ),
    activo: fila.activo,
    debeCambiarPassword: fila.debeCambiarPassword,
    ultimoAcceso: fila.ultimoAcceso?.toISOString() ?? null,
    creadoEn: fila.creadoEn.toISOString(),
  };
}
