import {
  ajustesParaPermisos,
  ROL_ADMINISTRADOR,
  tieneFuncionalidad,
  type DatosCrearUsuario,
  type DatosEditarUsuario,
  type Permiso,
  type Rol,
  type Usuario,
} from '@stock/shared';
import { errores } from '../../shared/errors/AppError';
import { hashearPassword } from '../auth/password';
import { sesionesRepository } from '../auth/sesiones.repository';
import { aUsuarioPublico } from './usuarios.mapper';
import { usuariosRepository } from './usuarios.repository';

/** Funcionalidad "ingreso-con-correo": DNI en la ficha y el correo se puede corregir. */
const conCorreo = tieneFuncionalidad('ingreso-con-correo');

/** El correo (o usuario) y el DNI no se pueden repetir entre usuarios. */
async function validarUnicos(datos: { usuario?: string; dni?: string | null }, exceptoId?: string) {
  if (datos.usuario) {
    const otro = await usuariosRepository.buscarPorUsuario(datos.usuario);
    if (otro && otro.id !== exceptoId) {
      throw errores.conflicto(conCorreo ? `Ya hay un usuario con el correo ${datos.usuario}` : `Ya existe el usuario "${datos.usuario}"`);
    }
  }
  if (datos.dni) {
    const otro = await usuariosRepository.buscarPorDni(datos.dni);
    if (otro && otro.id !== exceptoId) throw errores.conflicto(`Ya hay un usuario con el DNI ${datos.dni}`);
  }
}

/** Permisos por usuario: solo en los clientes con esa funcionalidad. En los demás, cada uno tiene los de su rol. */
const conPermisos = tieneFuncionalidad('permisos');

/** Columnas de ajustes para guardar. Sin permisos elegidos (o para un administrador): los del rol. */
function permisosAGuardar(rol: Rol, permisos: Permiso[] | undefined) {
  const { agregados, quitados } =
    conPermisos && permisos ? ajustesParaPermisos(rol, permisos) : { agregados: [], quitados: [] };
  return { permisosAgregados: agregados, permisosQuitados: quitados };
}

export const usuariosService = {
  async listar(): Promise<Usuario[]> {
    return (await usuariosRepository.listar()).map(aUsuarioPublico);
  },

  /** Crea un usuario con contraseña temporal: la tiene que cambiar en su primer ingreso. */
  async crear(datos: DatosCrearUsuario): Promise<Usuario> {
    const dni = conCorreo ? (datos.dni ?? null) : null;
    await validarUnicos({ usuario: datos.usuario, dni });
    const fila = await usuariosRepository.crear({
      nombre: datos.nombre,
      usuario: datos.usuario,
      dni,
      rol: datos.rol,
      ...permisosAGuardar(datos.rol, datos.permisos),
      passwordHash: await hashearPassword(datos.passwordTemporal),
      debeCambiarPassword: true,
    });
    return aUsuarioPublico(fila);
  },

  async editar(id: string, cambios: DatosEditarUsuario, actor: Usuario): Promise<Usuario> {
    const actual = await usuariosRepository.buscarPorId(id);
    if (!actual) throw errores.noEncontrado('No existe el usuario');

    if (id === actor.id) {
      if (cambios.rol !== undefined && cambios.rol !== actual.rol) {
        throw errores.prohibido('No podés cambiar tu propio rol');
      }
      if (cambios.activo === false) {
        throw errores.prohibido('No podés desactivar tu propio usuario');
      }
    }

    const dejaDeSerAdministradorActivo =
      actual.rol === ROL_ADMINISTRADOR &&
      actual.activo &&
      ((cambios.rol !== undefined && cambios.rol !== ROL_ADMINISTRADOR) || cambios.activo === false);

    if (dejaDeSerAdministradorActivo && (await usuariosRepository.contarAdministradoresActivos(id)) === 0) {
      throw errores.conflicto('Tiene que quedar al menos un administrador activo');
    }

    // Los permisos se guardan como diferencia con el rol que va a quedar. Si cambia el rol y no
    // vienen permisos, arranca con los de su nuevo rol.
    const { permisos, usuario, dni, ...datos } = cambios;
    // Correo y DNI, solo con "ingreso-con-correo" (y solo si cambiaron).
    const ficha: { usuario?: string; dni?: string | null } = {};
    if (conCorreo && usuario !== undefined && usuario !== actual.usuario) ficha.usuario = usuario;
    if (conCorreo && dni !== undefined && dni !== actual.dni) ficha.dni = dni;
    await validarUnicos(ficha, id);
    const rolFinal = datos.rol ?? actual.rol;
    const cambiaRol = datos.rol !== undefined && datos.rol !== actual.rol;
    const ajustes = permisos !== undefined || cambiaRol ? permisosAGuardar(rolFinal, permisos) : {};

    const actualizado = await usuariosRepository.actualizar(id, { ...datos, ...ficha, ...ajustes });
    if (!actualizado) throw errores.noEncontrado('No existe el usuario');

    // Un usuario desactivado pierde el acceso en el momento.
    if (cambios.activo === false) await sesionesRepository.eliminarDeUsuario(id);

    return aUsuarioPublico(actualizado);
  },

  /** El administrador le pone una contraseña temporal; se cierran todas las sesiones del usuario. */
  async restablecerPassword(id: string, passwordTemporal: string, actor: Usuario): Promise<void> {
    if (id === actor.id) {
      throw errores.prohibido('Para cambiar tu propia contraseña usá "Cambiar contraseña"');
    }

    const actualizado = await usuariosRepository.actualizar(id, {
      passwordHash: await hashearPassword(passwordTemporal),
      debeCambiarPassword: true,
      intentosFallidos: 0,
      bloqueadoHasta: null,
    });
    if (!actualizado) throw errores.noEncontrado('No existe el usuario');

    await sesionesRepository.eliminarDeUsuario(id);
  },
};
