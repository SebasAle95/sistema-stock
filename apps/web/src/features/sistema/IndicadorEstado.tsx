'use client';

import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Tooltip from '@mui/material/Tooltip';
import { formatearFechaHora, type EstadoBaseDeDatos, type EstadoSistema } from '@stock/shared';
import { useEffect, useState } from 'react';
import { api, ErrorDeApi } from '@/lib/apiClient';

/** Cada cuánto se vuelve a comprobar, para enterarse si se corta la conexión. */
const CADA_MS = 60_000;

type Consulta =
  | { tipo: 'cargando' }
  | { tipo: 'ok'; datos: EstadoSistema }
  | { tipo: 'error'; mensaje: string };

type Nivel = 'success' | 'warning' | 'error' | 'cargando';

const baseDeDatos: Record<EstadoBaseDeDatos, { nivel: Nivel; resumen: string; detalle: string }> = {
  conectada: { nivel: 'success', resumen: 'Sistema funcionando', detalle: 'Conectada' },
  sin_configurar: { nivel: 'warning', resumen: 'Base de datos sin configurar', detalle: 'Sin configurar' },
  error: { nivel: 'error', resumen: 'Sin conexión con la base de datos', detalle: 'Error de conexión' },
};

function describir(consulta: Consulta): { nivel: Nivel; resumen: string; detalle: string[] } {
  if (consulta.tipo === 'cargando') return { nivel: 'cargando', resumen: 'Comprobando conexión…', detalle: [] };
  if (consulta.tipo === 'error') {
    return {
      nivel: 'error',
      resumen: 'Sin conexión con el servidor',
      detalle: [`API: sin conexión (${consulta.mensaje})`],
    };
  }
  const { datos } = consulta;
  const base = baseDeDatos[datos.baseDeDatos];
  return {
    nivel: base.nivel,
    resumen: base.resumen,
    detalle: [
      'API: funcionando',
      `Base de datos: ${base.detalle.toLowerCase()}`,
      `Versión: ${datos.version} · ${datos.entorno}`,
      `Hora del servidor: ${formatearFechaHora(datos.hora)}`,
    ],
  };
}

/**
 * Indicador discreto del pie de página: verifica que la web llega a la API y la API a la base.
 * Un punto de color y una frase; los detalles, al pasar el mouse. Si algo falla, se pone en rojo.
 */
export function IndicadorEstado() {
  const [consulta, setConsulta] = useState<Consulta>({ tipo: 'cargando' });
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let cancelado = false;
    const consultar = () =>
      api
        .get<EstadoSistema>('/health')
        .then((datos) => {
          if (!cancelado) setConsulta({ tipo: 'ok', datos });
        })
        .catch((error: unknown) => {
          const mensaje = error instanceof ErrorDeApi ? error.message : 'error desconocido';
          if (!cancelado) setConsulta({ tipo: 'error', mensaje });
        });

    void consultar();
    const reloj = setInterval(() => void consultar(), CADA_MS);
    return () => {
      cancelado = true;
      clearInterval(reloj);
    };
  }, [intento]);

  function reintentar() {
    setConsulta({ tipo: 'cargando' });
    setIntento((n) => n + 1);
  }

  const { nivel, resumen, detalle } = describir(consulta);

  return (
    <Tooltip
      placement="top-start"
      title={
        <Box sx={{ py: 0.5 }}>
          {detalle.map((linea) => (
            <div key={linea}>{linea}</div>
          ))}
          <Box sx={{ mt: detalle.length ? 0.75 : 0, opacity: 0.8 }}>Tocá para volver a comprobar</Box>
        </Box>
      }
    >
      <ButtonBase
        onClick={reintentar}
        aria-label={`${resumen}. Volver a comprobar`}
        sx={{
          gap: 1,
          px: 1,
          py: 0.5,
          ml: -1,
          borderRadius: 1,
          typography: 'body2',
          color: nivel === 'error' ? 'error.main' : 'text.secondary',
          fontWeight: nivel === 'error' ? 600 : 400,
          '&:hover': { bgcolor: 'action.hover' },
        }}
      >
        <Box
          component="span"
          aria-hidden
          sx={{
            width: 8,
            height: 8,
            flexShrink: 0,
            borderRadius: '50%',
            bgcolor: nivel === 'cargando' ? 'text.disabled' : `${nivel}.main`,
          }}
        />
        <span aria-live="polite">{resumen}</span>
        {consulta.tipo === 'ok' && (
          <Box component="span" sx={{ color: 'text.disabled' }}>
            · v{consulta.datos.version}
          </Box>
        )}
      </ButtonBase>
    </Tooltip>
  );
}
