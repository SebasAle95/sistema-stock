/**
 * Funcionalidades opcionales. Cada cliente prende las suyas en su configuración;
 * apagadas, no aparecen en el menú y la API no registra sus rutas.
 */
export const FUNCIONALIDADES = [
  /** Productos con talles y colores, cada combinación con su stock y su código (indumentaria). */
  'variantes',
  /** Impresión de etiquetas con código de barras, y códigos internos para lo que no trae. */
  'etiquetas',
  /** Cambios y devoluciones de productos vendidos, con vuelta al stock. */
  'devoluciones',
  /**
   * Permisos por usuario: el administrador le da o le quita permisos a cada vendedor.
   * Incluye "Blanquear contraseña" también desde Editar usuario.
   */
  'permisos',
  /** El logo y el nombre del negocio, en la barra superior, llevan a Inicio. */
  'logo-a-inicio',
  /** Precio en efectivo además del de lista: si el cliente paga en efectivo, se cobra ese. */
  'precio-efectivo',
  /** Los usuarios nuevos ingresan con su correo, y la ficha tiene DNI. */
  'ingreso-con-correo',
  /** Inicio con la caja y las ventas del día, lo que falta de stock y lo más vendido de la semana. */
  'inicio-completo',
  'cuenta-corriente',
] as const;

export type Funcionalidad = (typeof FUNCIONALIDADES)[number];

export interface MedioDePago {
  id: string;
  nombre: string;
}

export interface ConfigNegocio {
  /** Identificador del cliente: es el valor de la variable CLIENTE al compilar y desplegar. */
  id: string;
  /** Nombre completo que se muestra en el título y en la barra superior. */
  nombre: string;
  /** Versión corta para espacios chicos (pestaña del navegador). */
  nombreCorto: string;
  /** Frase debajo del nombre en el login. */
  lema?: string;
  /** Código ISO 4217 de la moneda. */
  moneda: string;
  /** Idioma y formato regional para números y fechas. */
  locale: string;
  /** Zona horaria en la que se cuentan los días (cierres de caja, estadísticas). */
  zonaHoraria: string;
  /** Tiene que incluir "efectivo": la caja calcula el efectivo esperado con ese medio. */
  mediosDePago: readonly MedioDePago[];
  /** Logo opcional (archivo dentro de apps/web/public). Si no hay, se muestra un ícono. */
  logo?: {
    src: string;
    /** Texto alternativo: lo que dice el logo, para lectores de pantalla. */
    alt: string;
  };
  /** Imagen opcional del fondo del login (dentro de apps/web/public), sobre los colores de la marca. */
  fondoLogin?: string;
  tema: {
    /** Color principal: barra superior, botones, elementos activos. Con texto blanco tiene que leerse bien. */
    primario: string;
    /** Color de acento. */
    secundario: string;
  };
  /**
   * Estética general, con los mismos componentes y pantallas:
   * - "clasico" (por defecto): barra de color, login con fondo de la marca.
   * - "boutique": fondos claros y planos, títulos con serifa y login a pantalla partida (moda, tiendas).
   */
  estilo?: 'clasico' | 'boutique';
  /** Ejemplos que se muestran al cargar productos, para que suenen al rubro del negocio. */
  ejemplos: {
    /** Nombre de producto de ejemplo, debajo del campo Nombre. */
    producto: string;
    /** Categoría de ejemplo, en el alta de categorías. */
    categoria: string;
    /** Explicación de los productos sin control de stock. */
    sinStock: string;
    /** Explicación del botón rápido en la pantalla de venta. */
    botonRapido: string;
  };
  funcionalidades: readonly Funcionalidad[];
}
