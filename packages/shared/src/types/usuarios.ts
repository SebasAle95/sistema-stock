import type { Permiso, Rol } from '../auth/roles';

/** Usuario tal como lo devuelve la API. Nunca incluye el hash de la contraseña. */
export interface Usuario {
  id: string;
  nombre: string;
  /** Con qué ingresa: un nombre de usuario o, con "ingreso-con-correo", su correo. */
  usuario: string;
  /** Funcionalidad "ingreso-con-correo": DNI sin puntos, o null. */
  dni: string | null;
  rol: Rol;
  /** Lo que puede hacer: los permisos de su rol con los ajustes que le hizo un administrador. */
  permisos: Permiso[];
  activo: boolean;
  debeCambiarPassword: boolean;
  /** Fecha ISO del último ingreso, o null si nunca entró. */
  ultimoAcceso: string | null;
  creadoEn: string;
}
