'use client';

import PriceChangeOutlinedIcon from '@mui/icons-material/PriceChangeOutlined';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import type { EstadoFiltroProductos, FiltrosActualizacionPrecios } from '@stock/shared';
import { useState } from 'react';
import { api, mensajeDeError } from '@/lib/apiClient';

interface Props {
  filtros: FiltrosActualizacionPrecios;
  cantidadCoincidente: number;
  alCerrar: () => void;
  alTerminar: (mensaje: string) => void;
}

export function DialogoActualizacionPrecios({ filtros, cantidadCoincidente, alCerrar, alTerminar }: Props) {
  const [margenLista, setMargenLista] = useState('');
  const [margenEfectivo, setMargenEfectivo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);

  function numero(valor: string): number | null {
    if (!valor.trim()) return null;
    const resultado = Number(valor.replace(',', '.'));
    return Number.isFinite(resultado) ? resultado : null;
  }

  async function actualizar() {
    const lista = numero(margenLista);
    const efectivo = numero(margenEfectivo);
    if (lista === null && efectivo === null) {
      setMensaje('Indicá al menos un porcentaje.');
      return;
    }
    if ([lista, efectivo].some((v) => v !== null && (v < -99 || v > 1000))) {
      setMensaje('Los porcentajes deben estar entre -99% y 1000%.');
      return;
    }
    setEnviando(true);
    setMensaje(null);
    try {
      const resultado = await api.post<{ actualizados: number; sinCosto: number }>('/productos/actualizar-precios', {
        filtros,
        margenLista: lista,
        margenEfectivo: efectivo,
      });
      alTerminar(`${resultado.actualizados} productos actualizados${resultado.sinCosto ? `; ${resultado.sinCosto} sin costo quedaron sin cambios` : ''}.`);
    } catch (error) {
      setMensaje(mensajeDeError(error));
      setEnviando(false);
    }
  }

  const resumenFiltros = [
    filtros.estado === 'activos' ? 'activos' : filtros.estado === 'inactivos' ? 'desactivados' : 'todos',
    filtros.buscar ? `búsqueda “${filtros.buscar}”` : null,
    filtros.categoriaId ? `categoría seleccionada` : null,
    filtros.stockBajo ? 'stock bajo' : null,
    filtros.accesoRapido ? 'acceso rápido' : null,
  ].filter(Boolean).join(' · ');

  return (
    <Dialog open onClose={enviando ? undefined : alCerrar} fullWidth maxWidth="sm">
      <DialogTitle><PriceChangeOutlinedIcon sx={{ verticalAlign: 'middle', mr: 1 }} />Actualizar precios por porcentaje</DialogTitle>
      <DialogContent>
        <Stack spacing={2.5} sx={{ pt: 1 }}>
          <Alert severity="warning">
            Se modificarán los precios actuales de los productos que coinciden con los filtros. Las ventas ya registradas no cambian.
          </Alert>
          <Typography variant="body2">
            Coinciden aproximadamente <strong>{cantidadCoincidente}</strong> productos ({resumenFiltros}). Solo se actualizan los que tienen costo cargado.
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField label="Margen precio de lista %" value={margenLista} onChange={(e) => setMargenLista(e.target.value)} type="number" fullWidth slotProps={{ htmlInput: { min: -99, max: 1000, step: 1 } }} helperText="Ejemplo: costo $10.000 + 50% = $15.000" />
            <TextField label="Margen precio efectivo %" value={margenEfectivo} onChange={(e) => setMargenEfectivo(e.target.value)} type="number" fullWidth slotProps={{ htmlInput: { min: -99, max: 1000, step: 1 } }} helperText="Dejá vacío para conservarlo" />
          </Stack>
          {mensaje && <Alert severity="error">{mensaje}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={alCerrar} disabled={enviando}>Cancelar</Button>
        <Button variant="contained" onClick={() => void actualizar()} disabled={enviando}>Actualizar precios</Button>
      </DialogActions>
    </Dialog>
  );
}

export type FiltrosPreciosUI = {
  buscar?: string;
  categoriaId?: string;
  estado: EstadoFiltroProductos;
  stockBajo: boolean;
  accesoRapido: boolean;
};
