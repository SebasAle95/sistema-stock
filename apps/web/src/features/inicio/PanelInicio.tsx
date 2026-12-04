'use client';

import ErrorOutlineIcon from '@mui/icons-material/ErrorOutlineOutlined';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import {
  formatearMoneda,
  formatearNumero,
  negocio,
  type ListaDeFaltantes,
  type ResumenInicio,
} from '@stock/shared';
import Link from 'next/link';
import { useSesion } from '@/features/auth/SesionProvider';
import { useConsulta } from '@/hooks/useConsulta';

const fechaLarga = new Intl.DateTimeFormat(negocio.locale, {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: negocio.zonaHoraria,
});
const hora = new Intl.DateTimeFormat(negocio.locale, { hour: '2-digit', minute: '2-digit', timeZone: negocio.zonaHoraria });

/** Muestra de combinaciones por modelo; el resto se resume en "+N". */
const MAXIMO_CHIPS = 8;

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        {etiqueta}
      </Typography>
      <Typography variant="h5" component="p" sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
        {valor}
      </Typography>
    </Box>
  );
}

/** Caja abierta o cerrada y lo vendido hoy. Los montos, solo para quien puede ver los totales. */
function TarjetaHoy({ datos }: { datos: ResumenInicio }) {
  const { tienePermiso } = useSesion();
  const { caja, hoy, veCaja } = datos;
  const titulo = fechaLarga.format(new Date());

  return (
    <Card variant="outlined">
      <CardHeader title="Hoy" subheader={titulo.charAt(0).toUpperCase() + titulo.slice(1)} />
      <Divider />
      <CardContent>
        <Stack spacing={2.5}>
          {veCaja && (
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1.5}
              sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}
            >
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Box
                  aria-hidden
                  sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: caja ? 'success.main' : 'text.disabled' }}
                />
                <Typography>
                  {caja ? (
                    <>
                      Caja #{caja.numero} abierta por <strong>{caja.abiertaPor}</strong> desde las{' '}
                      {hora.format(new Date(caja.abiertaEn))}
                    </>
                  ) : (
                    'La caja está cerrada'
                  )}
                </Typography>
              </Stack>
              {caja ? (
                tienePermiso('ventas.registrar') && (
                  <Button component={Link} href="/vender" variant="contained">
                    Vender
                  </Button>
                )
              ) : (
                <Button component={Link} href="/caja" variant="outlined">
                  Abrir caja
                </Button>
              )}
            </Stack>
          )}
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))' }}>
            <Dato etiqueta="Ventas" valor={formatearNumero(hoy.ventas)} />
            <Dato etiqueta="Unidades vendidas" valor={formatearNumero(hoy.unidades)} />
            {hoy.recaudacion !== null && <Dato etiqueta="Recaudado" valor={formatearMoneda(hoy.recaudacion)} />}
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}

/** Lo más vendido de la semana, en unidades, con una barra proporcional al primero. */
function TarjetaMasVendidos({ datos }: { datos: ResumenInicio }) {
  const maximo = Math.max(1, ...datos.masVendidos.map((m) => m.unidades));
  return (
    <Card variant="outlined">
      <CardHeader
        avatar={<TrendingUpIcon color="primary" />}
        title="Lo más vendido"
        subheader="Últimos 7 días, en unidades"
      />
      <Divider />
      <CardContent>
        {datos.masVendidos.length === 0 ? (
          <Typography sx={{ color: 'text.secondary' }}>Todavía no hay ventas esta semana.</Typography>
        ) : (
          <Stack component="ol" spacing={1.5} sx={{ m: 0, p: 0, listStyle: 'none' }}>
            {datos.masVendidos.map((m, i) => (
              <Box component="li" key={m.modeloId ?? `${m.nombre}-${i}`}>
                <Stack direction="row" spacing={1.5} sx={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <Typography noWrap sx={{ minWidth: 0 }}>
                    {m.nombre}
                  </Typography>
                  <Typography sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{formatearNumero(m.unidades)}</Typography>
                </Stack>
                <Box sx={{ mt: 0.5, height: 6, borderRadius: 3, bgcolor: 'action.hover' }}>
                  <Box
                    sx={{
                      height: '100%',
                      width: `${(m.unidades / maximo) * 100}%`,
                      borderRadius: 3,
                      bgcolor: 'primary.main',
                    }}
                  />
                </Box>
              </Box>
            ))}
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}

interface PropsFaltantes {
  titulo: string;
  lista: ListaDeFaltantes;
  tono: 'error' | 'warning';
  vacio: string;
  /** En "por agotarse" se muestra cuántas quedan de cada combinación. */
  conCantidad?: boolean;
}

/** Modelos y productos sin stock o por agotarse; las combinaciones de un modelo, juntas. */
function TarjetaFaltantes({ titulo, lista, tono, vacio, conCantidad }: PropsFaltantes) {
  const mostrados = lista.grupos.reduce((n, g) => n + Math.max(1, g.combinaciones.length), 0);
  const Icono = tono === 'error' ? ErrorOutlineIcon : WarningAmberOutlinedIcon;
  return (
    <Card variant="outlined">
      <CardHeader
        avatar={<Icono color={lista.total > 0 ? tono : 'disabled'} />}
        title={titulo}
        subheader={lista.total === 0 ? vacio : lista.total === 1 ? '1 artículo' : `${formatearNumero(lista.total)} artículos`}
        action={
          lista.total > 0 && (
            <Button component={Link} href="/productos?stockBajo=1" size="small">
              Ver todos
            </Button>
          )
        }
      />
      {lista.total > 0 && (
        <>
          <Divider />
          <CardContent>
            <Stack spacing={2}>
              {lista.grupos.map((grupo) => (
                <Box key={grupo.modeloId ?? grupo.nombre}>
                  <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <Typography sx={{ fontWeight: 500, minWidth: 0 }} noWrap>
                      {grupo.nombre}
                    </Typography>
                    {grupo.stock !== null && (
                      <Typography sx={{ fontWeight: 600, color: `${tono}.main`, whiteSpace: 'nowrap' }}>
                        {formatearNumero(grupo.stock)}
                      </Typography>
                    )}
                  </Stack>
                  {grupo.combinaciones.length > 0 && (
                    <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75, mt: 0.75 }}>
                      {grupo.combinaciones.slice(0, MAXIMO_CHIPS).map((c) => (
                        <Chip
                          key={c.etiqueta}
                          size="small"
                          variant="outlined"
                          color={tono}
                          label={conCantidad ? `${c.etiqueta} · quedan ${c.stock}` : c.etiqueta}
                        />
                      ))}
                      {grupo.combinaciones.length > MAXIMO_CHIPS && (
                        <Chip size="small" label={`+${grupo.combinaciones.length - MAXIMO_CHIPS}`} />
                      )}
                    </Stack>
                  )}
                </Box>
              ))}
              {lista.total > mostrados && (
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  Y {formatearNumero(lista.total - mostrados)} más en Productos.
                </Typography>
              )}
            </Stack>
          </CardContent>
        </>
      )}
    </Card>
  );
}

/** Inicio completo (funcionalidad "inicio-completo"): un panorama del día para todo el equipo. */
export function PanelInicio() {
  const { datos, error } = useConsulta<ResumenInicio>('/inicio');

  if (error) return <Alert severity="error">{error}</Alert>;

  const grilla = { display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, alignItems: 'start' };
  if (!datos) {
    return (
      <Box sx={grilla}>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} variant="rounded" height={180} />
        ))}
      </Box>
    );
  }

  return (
    <Box sx={grilla}>
      <TarjetaHoy datos={datos} />
      <TarjetaMasVendidos datos={datos} />
      <TarjetaFaltantes titulo="Sin stock" lista={datos.sinStock} tono="error" vacio="No hay nada agotado." />
      <TarjetaFaltantes
        titulo="Por agotarse"
        lista={datos.porAgotarse}
        tono="warning"
        vacio="Nada llegó al stock mínimo."
        conCantidad
      />
    </Box>
  );
}
