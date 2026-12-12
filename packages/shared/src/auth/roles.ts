/**
 * ROLES Y PERMISOS
 *
 * Cada pantalla o acción del sistema se protege con un permiso (no con un rol).
 * El rol es el punto de partida: trae sus permisos por defecto. A cada usuario que
 * no es administrador, el administrador le puede agregar o quitar permisos.
 *
 * Para sumar un permiso: agregarlo al catálogo de abajo con su grupo, nombre,
 * descripción y los roles que lo traen. La pantalla de Usuarios lo muestra sola y
 * los usuarios existentes lo reciben según su rol.
 *
 * La API es la que realmente controla los permisos; la web solo los usa para
 * mostrar u ocultar opciones.
 */

export const ROLES = ['administrador', 'vendedor'] as const;
export type Rol = (typeof ROLES)[number];

export const ROL_ADMINISTRADOR: Rol = 'administrador';

export const nombresDeRoles: Record<Rol, string> = {
  administrador: 'Administrador',
  vendedor: 'Vendedor',
};

export const descripcionesDeRoles: Record<Rol, string> = {
  administrador: 'Acceso total: usuarios, caja, estadísticas y configuración.',
  vendedor: 'Vende, consulta productos e ingresa mercadería. No ve costos, la caja general ni las estadísticas.',
};

export const GRUPOS_DE_PERMISOS = [
  { id: 'ventas', nombre: 'Ventas' },
  { id: 'caja', nombre: 'Caja' },
  { id: 'productos', nombre: 'Productos' },
  { id: 'stock', nombre: 'Stock' },
  { id: 'estadisticas', nombre: 'Estadísticas' },
  { id: 'usuarios', nombre: 'Usuarios' },
  { id: 'clientes', nombre: 'Clientes y cuentas corrientes' },
] as const;
export type GrupoDePermisos = (typeof GRUPOS_DE_PERMISOS)[number]['id'];

export interface DefinicionPermiso {
  grupo: GrupoDePermisos;
  /** Cómo se muestra en la pantalla de Usuarios. */
  nombre: string;
  descripcion: string;
  /** Roles que lo traen por defecto. */
  roles: readonly Rol[];
  /** false: solo lo tienen los administradores y no se le puede dar a nadie más. */
  asignable?: boolean;
}

/** Catálogo de permisos, en el orden en que se muestran. */
const catalogo = {
  'ventas.registrar': {
    grupo: 'ventas',
    nombre: 'Vender',
    descripcion: 'Usar la pantalla de venta.',
    roles: ['administrador', 'vendedor'],
  },
  'ventas.ver_todas': {
    grupo: 'ventas',
    nombre: 'Ver todas las ventas',
    descripcion: 'Las de todas las cajas. Sin este permiso, solo ve las de la caja abierta.',
    roles: ['administrador'],
  },
  'ventas.anular': {
    grupo: 'ventas',
    nombre: 'Anular ventas',
    descripcion: 'Anula la venta y devuelve las unidades al stock.',
    roles: ['administrador'],
  },
  'caja.operar': {
    grupo: 'caja',
    nombre: 'Abrir y cerrar la caja',
    descripcion: 'Abrirla, registrar entradas y salidas de efectivo y cerrarla.',
    roles: ['administrador', 'vendedor'],
  },
  'caja.ver_totales': {
    grupo: 'caja',
    nombre: 'Ver totales e historial de cajas',
    descripcion: 'Efectivo esperado, diferencias y cajas anteriores. Sin este permiso, el cierre es a ciegas.',
    roles: ['administrador'],
  },
  'productos.gestionar': {
    grupo: 'productos',
    nombre: 'Crear y editar productos',
    descripcion: 'Productos, precios y categorías.',
    roles: ['administrador'],
  },
  'productos.ver_costos': {
    grupo: 'productos',
    nombre: 'Ver costos y ganancias',
    descripcion: 'Precios de costo y márgenes.',
    roles: ['administrador'],
  },
  'stock.ingresar': {
    grupo: 'stock',
    nombre: 'Ingresar mercadería',
    descripcion: 'Sumar al stock lo que llega.',
    roles: ['administrador', 'vendedor'],
  },
  'stock.ajustar': {
    grupo: 'stock',
    nombre: 'Ajustar stock y registrar mermas',
    descripcion: 'Corregir lo contado y dar de baja lo vencido o roto.',
    roles: ['administrador'],
  },
  'stock.ver_historial': {
    grupo: 'stock',
    nombre: 'Ver movimientos de stock',
    descripcion: 'El historial de todo lo que entró y salió.',
    roles: ['administrador'],
  },
  'estadisticas.ver': {
    grupo: 'estadisticas',
    nombre: 'Ver estadísticas',
    descripcion: 'Recaudación, ganancia, productos más vendidos y horarios pico.',
    roles: ['administrador'],
  },
  'usuarios.gestionar': {
    grupo: 'usuarios',
    nombre: 'Gestionar usuarios',
    descripcion: 'Crear usuarios, darles permisos y blanquear contraseñas.',
    roles: ['administrador'],
    // Quien gestiona usuarios podría darse cualquier permiso: es solo de administradores.
    asignable: false,
  },
  'clientes.ver': {
    grupo: 'clientes',
    nombre: 'Consultar clientes y saldos',
    descripcion: 'Buscar clientes y consultar sus cuentas corrientes.',
    roles: ['administrador', 'vendedor'],
  },
  'clientes.gestionar': {
    grupo: 'clientes',
    nombre: 'Gestionar clientes',
    descripcion: 'Crear y editar clientes, CUIT y documentos.',
    roles: ['administrador'],
  },
  'cuentas_corrientes.cobrar': {
    grupo: 'clientes',
    nombre: 'Registrar pagos de cuentas corrientes',
    descripcion: 'Registrar pagos parciales o totales de clientes.',
    roles: ['administrador', 'vendedor'],
  },
  'cuentas_corrientes.ajustar': {
    grupo: 'clientes',
    nombre: 'Ajustar cuentas corrientes',
    descripcion: 'Registrar ajustes manuales con motivo.',
    roles: ['administrador'],
  },
} as const satisfies Record<string, DefinicionPermiso>;

export type Permiso = keyof typeof catalogo;

export const definicionesDePermisos: Record<Permiso, DefinicionPermiso> = catalogo;
export const PERMISOS = Object.keys(catalogo) as Permiso[];
/** Los que el administrador le puede dar o quitar a un usuario. */
export const PERMISOS_ASIGNABLES = PERMISOS.filter((p) => definicionesDePermisos[p].asignable !== false);

const esPermiso = (valor: string): valor is Permiso => valor in catalogo;
const esAsignable = (permiso: Permiso) => definicionesDePermisos[permiso].asignable !== false;

/** Lo que el rol trae por defecto. */
export function permisosDelRol(rol: Rol): Permiso[] {
  return PERMISOS.filter((p) => definicionesDePermisos[p].roles.includes(rol));
}

/** Lo que se le agregó o quitó a un usuario respecto de su rol. */
export interface AjustesDePermisos {
  agregados: readonly string[];
  quitados: readonly string[];
}

/**
 * Permisos de un usuario: los de su rol, más los agregados y menos los quitados.
 * El administrador tiene siempre todos. Lo que no existe en el catálogo se ignora.
 */
export function calcularPermisos(rol: Rol, ajustes?: AjustesDePermisos): Permiso[] {
  if (rol === ROL_ADMINISTRADOR) return [...PERMISOS];
  const efectivos = new Set(permisosDelRol(rol));
  for (const p of ajustes?.agregados ?? []) if (esPermiso(p) && esAsignable(p)) efectivos.add(p);
  for (const p of ajustes?.quitados ?? []) if (esPermiso(p) && esAsignable(p)) efectivos.delete(p);
  return PERMISOS.filter((p) => efectivos.has(p));
}

/** Al revés: a partir de los permisos elegidos para alguien, qué hay que agregarle y quitarle a su rol. */
export function ajustesParaPermisos(rol: Rol, elegidos: readonly Permiso[]): { agregados: Permiso[]; quitados: Permiso[] } {
  if (rol === ROL_ADMINISTRADOR) return { agregados: [], quitados: [] };
  const delRol = new Set(permisosDelRol(rol));
  const quiere = new Set(elegidos.filter(esAsignable));
  return {
    agregados: PERMISOS_ASIGNABLES.filter((p) => quiere.has(p) && !delRol.has(p)),
    quitados: PERMISOS_ASIGNABLES.filter((p) => !quiere.has(p) && delRol.has(p)),
  };
}

export function tienePermiso(usuario: { permisos: readonly Permiso[] }, permiso: Permiso): boolean {
  return usuario.permisos.includes(permiso);
}
