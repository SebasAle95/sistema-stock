import type { SvgIconComponent } from '@mui/icons-material';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import InsightsOutlinedIcon from '@mui/icons-material/InsightsOutlined';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import LocalMallOutlinedIcon from '@mui/icons-material/LocalMallOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import ManageAccountsOutlinedIcon from '@mui/icons-material/ManageAccountsOutlined';
import PointOfSaleOutlinedIcon from '@mui/icons-material/PointOfSaleOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import SavingsOutlinedIcon from '@mui/icons-material/SavingsOutlined';
import type { Funcionalidad, Permiso } from '@stock/shared';

export interface ItemNavegacion {
  titulo: string;
  ruta: string;
  Icono: SvgIconComponent;
  /** Si se indica, el ítem solo aparece para los roles que tienen este permiso. */
  permiso?: Permiso;
  /** Si se indica, el ítem solo aparece en los clientes que tienen prendida esta funcionalidad. */
  funcionalidad?: Funcionalidad;
}

/**
 * Menú lateral en dos bloques. Cada módulo nuevo suma una entrada en el que corresponda.
 * Íconos disponibles: https://mui.com/material-ui/material-icons/
 */

/** Lo del día a día: lo puede usar cualquier usuario (vendedor incluido). */
export const navegacionPrincipal: ItemNavegacion[] = [
  { titulo: 'Inicio', ruta: '/', Icono: HomeOutlinedIcon },
  { titulo: 'Vender', ruta: '/vender', Icono: PointOfSaleOutlinedIcon, permiso: 'ventas.registrar' },
  { titulo: 'Ventas', ruta: '/ventas', Icono: ReceiptLongOutlinedIcon, permiso: 'ventas.registrar' },
  { titulo: 'Caja', ruta: '/caja', Icono: AccountBalanceWalletOutlinedIcon, permiso: 'caja.operar' },
  { titulo: 'Productos', ruta: '/productos', Icono: LocalMallOutlinedIcon },
  { titulo: 'Clientes', ruta: '/clientes', Icono: PeopleAltOutlinedIcon, permiso: 'clientes.ver', funcionalidad: 'cuenta-corriente' },
  {
    titulo: 'Etiquetas',
    ruta: '/etiquetas',
    Icono: LocalOfferOutlinedIcon,
    permiso: 'stock.ingresar',
    funcionalidad: 'etiquetas',
  },
  { titulo: 'Ingreso de mercadería', ruta: '/stock/ingreso', Icono: LocalShippingOutlinedIcon, permiso: 'stock.ingresar' },
];

/** Administración: solo la ven los roles con permiso (por defecto, el administrador). Usuarios va último. */
export const navegacionAdministracion: ItemNavegacion[] = [
  { titulo: 'Estadísticas', ruta: '/estadisticas', Icono: InsightsOutlinedIcon, permiso: 'estadisticas.ver' },
  { titulo: 'Historial de cajas', ruta: '/caja/historial', Icono: SavingsOutlinedIcon, permiso: 'caja.ver_totales' },
  { titulo: 'Movimientos de stock', ruta: '/stock/movimientos', Icono: HistoryOutlinedIcon, permiso: 'stock.ver_historial' },
  { titulo: 'Usuarios', ruta: '/usuarios', Icono: ManageAccountsOutlinedIcon, permiso: 'usuarios.gestionar' },
];
