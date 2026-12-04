import { z } from 'zod';
import { PERMISOS_ASIGNABLES, ROLES } from '../auth/roles';
import { esquemaPasswordNueva, esquemaUsuarioParaIngresar } from './auth';

const esquemaNombre = z
  .string()
  .trim()
  .min(2, 'Tiene que tener al menos 2 caracteres')
  .max(80, 'Puede tener hasta 80 caracteres');

const esquemaRol = z.enum(ROLES, { error: 'Elegí un rol válido' });

/**
 * Permisos elegidos para el usuario (no administrador). Se guardan como diferencia con su rol,
 * así los permisos nuevos del sistema les llegan según el rol. Sin enviar: los del rol.
 */
const esquemaPermisos = z.array(z.enum(PERMISOS_ASIGNABLES, { error: 'Permiso inválido' })).max(100);

/**
 * DNI (funcionalidad "ingreso-con-correo"): opcional, se guarda sin puntos.
 * "47.917.082" → "47917082"; vacío → null.
 */
export const esquemaDni = z
  .string()
  .transform((valor) => valor.replace(/[.\s-]/g, ''))
  .refine((valor) => valor === '' || /^\d{7,8}$/.test(valor), 'Tiene que tener 7 u 8 números')
  .transform((valor) => (valor === '' ? null : valor))
  .nullable();

export const esquemaCrearUsuario = z.object({
  nombre: esquemaNombre,
  usuario: esquemaUsuarioParaIngresar,
  dni: esquemaDni.optional(),
  rol: esquemaRol,
  permisos: esquemaPermisos.optional(),
  /** El usuario la tiene que cambiar en su primer ingreso. */
  passwordTemporal: esquemaPasswordNueva,
});

export const esquemaEditarUsuario = z
  .object({
    nombre: esquemaNombre,
    /** Solo con "ingreso-con-correo": se puede corregir el correo con el que ingresa. */
    usuario: esquemaUsuarioParaIngresar,
    dni: esquemaDni,
    rol: esquemaRol,
    activo: z.boolean(),
    permisos: esquemaPermisos,
  })
  .partial()
  .refine((datos) => Object.keys(datos).length > 0, 'No hay cambios para guardar');

export const esquemaRestablecerPassword = z.object({
  passwordTemporal: esquemaPasswordNueva,
});

export { esquemaId as esquemaIdUsuario } from './comunes';

export type DatosCrearUsuario = z.infer<typeof esquemaCrearUsuario>;
export type DatosEditarUsuario = z.infer<typeof esquemaEditarUsuario>;
export type DatosRestablecerPassword = z.infer<typeof esquemaRestablecerPassword>;
