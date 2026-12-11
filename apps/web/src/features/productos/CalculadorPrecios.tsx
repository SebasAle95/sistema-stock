'use client';

import CalculateOutlinedIcon from '@mui/icons-material/CalculateOutlined';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { parsearNumero } from '@stock/shared';
import { useState } from 'react';

interface Props {
  costo: number | null;
  alAplicarLista: (precio: number) => void;
  alAplicarEfectivo?: (precio: number) => void;
}

function precioCalculado(costo: number, porcentaje: string): number | null {
  const valor = parsearNumero(porcentaje);
  if (valor === null || Number.isNaN(valor)) return null;
  return Math.round(costo * (1 + valor / 100) * 100) / 100;
}

/** Calcula precios sobre el costo sin guardar nada hasta que el usuario lo aplique. */
export function CalculadorPrecios({ costo, alAplicarLista, alAplicarEfectivo }: Props) {
  const [margenLista, setMargenLista] = useState('');
  const [margenEfectivo, setMargenEfectivo] = useState('');

  if (costo === null || Number.isNaN(costo)) return null;

  return (
    <Stack spacing={1} sx={{ p: 1.5, bgcolor: 'action.hover', borderRadius: 1 }}>
      <Typography variant="body2" sx={{ fontWeight: 600 }}>
        <CalculateOutlinedIcon sx={{ fontSize: 18, verticalAlign: 'middle', mr: 0.5 }} />
        Calcular precios sobre el costo de {costo.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' })}
      </Typography>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
        <TextField label="Margen lista %" value={margenLista} onChange={(e) => setMargenLista(e.target.value)} size="small" type="text" slotProps={{ htmlInput: { inputMode: 'decimal' } }} fullWidth />
        <Button variant="outlined" onClick={() => { const precio = precioCalculado(costo, margenLista); if (precio !== null && precio > 0) alAplicarLista(precio); }} disabled={!margenLista} sx={{ whiteSpace: 'nowrap' }}>
          Aplicar lista
        </Button>
        {alAplicarEfectivo && (
          <>
            <TextField label="Margen efectivo %" value={margenEfectivo} onChange={(e) => setMargenEfectivo(e.target.value)} size="small" type="text" slotProps={{ htmlInput: { inputMode: 'decimal' } }} fullWidth />
            <Button variant="outlined" onClick={() => { const precio = precioCalculado(costo, margenEfectivo); if (precio !== null && precio > 0) alAplicarEfectivo(precio); }} disabled={!margenEfectivo} sx={{ whiteSpace: 'nowrap' }}>
              Aplicar efectivo
            </Button>
          </>
        )}
      </Stack>
      <Typography variant="caption" color="text.secondary">El porcentaje se aplica sobre el costo y solo cambia el formulario hasta guardar.</Typography>
    </Stack>
  );
}
