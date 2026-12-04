import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import { tieneFuncionalidad } from '@stock/shared';
import type { Metadata } from 'next';
import { EncabezadoPagina } from '@/components/EncabezadoPagina';
import { PanelInicio } from '@/features/inicio/PanelInicio';
import { AlertaStockBajo } from '@/features/stock/AlertaStockBajo';

export const metadata: Metadata = { title: 'Inicio' };

/** Con "inicio-completo": caja, ventas del día, faltantes y lo más vendido. Si no, el stock bajo. */
const inicioCompleto = tieneFuncionalidad('inicio-completo');

/** El estado del sistema (web, API y base) se muestra en el pie de todas las pantallas. */
export default function PaginaInicio() {
  return (
    <Stack spacing={3}>
      <EncabezadoPagina titulo="Inicio" descripcion="Resumen del día." />

      {inicioCompleto ? (
        <PanelInicio />
      ) : (
        <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, alignItems: 'start' }}>
          <AlertaStockBajo />
        </Box>
      )}
    </Stack>
  );
}
