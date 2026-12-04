import Typography from '@mui/material/Typography';
import { formatearMoneda, tieneFuncionalidad } from '@stock/shared';

/** Funcionalidad "precio-efectivo": el precio de efectivo va debajo del de lista. */
const conPrecioEfectivo = tieneFuncionalidad('precio-efectivo');

/** Precio de lista y, si corresponde, el de efectivo debajo. Sin la funcionalidad, solo el precio. */
export function Precio({ lista, efectivo }: { lista: number; efectivo: number | null }) {
  return (
    <>
      {formatearMoneda(lista)}
      {conPrecioEfectivo && efectivo !== null && (
        <Typography component="span" variant="caption" sx={{ display: 'block', color: 'text.secondary', fontWeight: 400 }}>
          Efectivo {formatearMoneda(efectivo)}
        </Typography>
      )}
    </>
  );
}
