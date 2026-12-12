'use client';

import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControlLabel from '@mui/material/FormControlLabel';
import InputAdornment from '@mui/material/InputAdornment';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TablePagination from '@mui/material/TablePagination';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import {
  erroresDeCamposDeApi,
  formatearFecha,
  formatearFechaHora,
  formatearMoneda,
  MEDIO_CUENTA_CORRIENTE,
  MEDIO_EFECTIVO,
  negocio,
  TIPOS_DOCUMENTO_ARGENTINA,
  type ClienteDetalle,
  type ClienteResumen,
} from '@stock/shared';
import { useState } from 'react';
import { EncabezadoPagina } from '@/components/EncabezadoPagina';
import { useSesion } from '@/features/auth/SesionProvider';
import { useConsulta } from '@/hooks/useConsulta';
import { api, ErrorDeApi, mensajeDeError } from '@/lib/apiClient';

const ETIQUETAS_TIPO_DOCUMENTO: Record<(typeof TIPOS_DOCUMENTO_ARGENTINA)[number], string> = {
  DNI: 'DNI',
  DNI_E: 'DNI extranjero',
  CI: 'Cédula de identidad',
  PASAPORTE: 'Pasaporte',
  LE: 'Libreta de enrolamiento',
  LC: 'Libreta cívica',
  IDENTIFICACION_EXTRANJERA: 'Identificación extranjera',
};

const SOLO_ESCRITORIO = { display: { xs: 'none', sm: 'table-cell' } } as const;
const SOLO_CELULAR = { display: { xs: 'block', sm: 'none' } } as const;

/** CUIT o tipo y número de documento; null si no cargaron ninguno. */
function identificador(cliente: ClienteResumen): string | null {
  return cliente.cuit ?? ([cliente.tipoDocumento, cliente.numeroDocumento].filter(Boolean).join(' ') || null);
}

const NOMBRES_MOVIMIENTO: Record<ClienteDetalle['movimientos'][number]['tipo'], string> = {
  venta: 'Venta',
  pago: 'Pago',
  ajuste_debito: 'Ajuste (suma)',
  ajuste_credito: 'Ajuste (resta)',
  anulacion_venta: 'Venta anulada',
  devolucion: 'Devolución',
};
/** Movimientos que bajan la deuda: se muestran en negativo. */
const RESTAN = new Set(['pago', 'ajuste_credito', 'anulacion_venta', 'devolucion']);

/** Con qué se puede pagar una cuenta: los medios del negocio, menos la cuenta corriente. */
const MEDIOS_PAGO_CUENTA = negocio.mediosDePago.filter((m) => m.id !== MEDIO_CUENTA_CORRIENTE);

/** El primer error de un campo ("Tiene que ser mayor que cero") o, si no hay, el mensaje general. */
function mensajeDetallado(error: unknown): string {
  const campos = error instanceof ErrorDeApi ? erroresDeCamposDeApi(error.detalles) : {};
  return Object.values(campos).find(Boolean) ?? mensajeDeError(error);
}

export function PantallaClientes() {
  const { tienePermiso } = useSesion();
  const puedeGestionar = tienePermiso('clientes.gestionar');
  const puedeCobrar = tienePermiso('cuentas_corrientes.cobrar');
  const [buscar, setBuscar] = useState('');
  const [dialogo, setDialogo] = useState<'nuevo' | 'pago' | null>(null);
  const [seleccionado, setSeleccionado] = useState<ClienteDetalle | null>(null);
  const [error, setError] = useState('');
  // Los errores de un diálogo se muestran adentro del diálogo, no detrás.
  const [errorDialogo, setErrorDialogo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const tema = useTheme();
  const pantallaChica = useMediaQuery(tema.breakpoints.down('sm'));

  function abrir(cual: 'nuevo' | 'pago' | null) {
    setErrorDialogo('');
    setDialogo(cual);
  }
  const [soloConSaldo, setSoloConSaldo] = useState(false);
  const [pagina, setPagina] = useState(0);
  const [porPagina, setPorPagina] = useState(25);
  const parametros = new URLSearchParams({ pagina: String(pagina + 1), porPagina: String(porPagina), buscar });
  if (soloConSaldo) parametros.set('soloConSaldo', 'true');
  const clientes = useConsulta<{ items: ClienteResumen[]; total: number }>(`/clientes?${parametros}`);

  async function verDetalle(id: string) {
    try { setSeleccionado(await api.get<ClienteDetalle>(`/clientes/${id}`)); } catch (e) { setError(mensajeDeError(e)); }
  }

  async function guardarCliente(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const datos = Object.fromEntries(new FormData(evento.currentTarget).entries());
    setEnviando(true);
    try { await api.post('/clientes', datos); abrir(null); clientes.recargar(); }
    catch (e) { setErrorDialogo(mensajeDetallado(e)); }
    finally { setEnviando(false); }
  }

  async function registrarPago(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!seleccionado) return;
    const datos = Object.fromEntries(new FormData(evento.currentTarget).entries());
    setEnviando(true);
    try { setSeleccionado(await api.post<ClienteDetalle>(`/clientes/${seleccionado.id}/pagos`, { ...datos, monto: Number(datos.monto) })); abrir(null); clientes.recargar(); }
    catch (e) { setErrorDialogo(mensajeDetallado(e)); }
    finally { setEnviando(false); }
  }

  return <Stack spacing={3}>
    <EncabezadoPagina titulo="Clientes" descripcion="Identificá cada cliente por CUIT o documento y consultá su cuenta corriente." accion={puedeGestionar ? <Button variant="contained" startIcon={<AddIcon />} onClick={() => abrir('nuevo')}>Nuevo cliente</Button> : undefined} />
    {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}
    <Card variant="outlined">
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ p: 2, alignItems: { sm: 'center' } }}>
        <TextField fullWidth size="small" placeholder="Buscar por nombre, DNI o CUIT" value={buscar} onChange={(e) => { setBuscar(e.target.value); setPagina(0); }} slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> } }} />
        <FormControlLabel control={<Switch checked={soloConSaldo} onChange={(e) => { setSoloConSaldo(e.target.checked); setPagina(0); }} />} label="Solo con saldo pendiente" sx={{ flexShrink: 0, mr: 0 }} />
      </Stack>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Cliente</TableCell>
            <TableCell sx={SOLO_ESCRITORIO}>Identificador</TableCell>
            <TableCell align="right">
              <Box component="span" sx={SOLO_ESCRITORIO}>Saldo pendiente</Box>
              <Box component="span" sx={SOLO_CELULAR}>Saldo</Box>
            </TableCell>
            <TableCell sx={SOLO_ESCRITORIO} />
          </TableRow>
        </TableHead>
        <TableBody>
          {(clientes.datos?.items ?? []).map((cliente) => (
            <TableRow key={cliente.id} hover onClick={() => void verDetalle(cliente.id)} sx={{ cursor: 'pointer' }}>
              <TableCell>
                <Typography sx={{ fontWeight: 600 }}>{cliente.nombre}</Typography>
                {/* En el celular no hay columna de identificador: va abajo del nombre, junto al teléfono. */}
                <Typography variant="body2" color="text.secondary" sx={SOLO_CELULAR}>
                  {[identificador(cliente), cliente.telefono].filter(Boolean).join(' · ')}
                </Typography>
                {cliente.telefono && (
                  <Typography variant="body2" color="text.secondary" sx={SOLO_ESCRITORIO}>
                    {cliente.telefono}
                  </Typography>
                )}
              </TableCell>
              <TableCell sx={SOLO_ESCRITORIO}>{identificador(cliente) ?? 'Sin documento'}</TableCell>
              <TableCell align="right" sx={{ color: cliente.saldo > 0 ? 'error.main' : 'success.main', fontWeight: 700, whiteSpace: 'nowrap' }}>
                {formatearMoneda(cliente.saldo)}
              </TableCell>
              <TableCell align="right" sx={SOLO_ESCRITORIO}>
                <Button size="small" onClick={(e) => { e.stopPropagation(); void verDetalle(cliente.id); }}>Ver cuenta</Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {!clientes.cargando && (clientes.datos?.items.length ?? 0) === 0 && <Box sx={{ p: 4, textAlign: 'center' }}><Typography color="text.secondary">No hay clientes para mostrar.</Typography></Box>}
      <TablePagination
        component="div"
        count={clientes.datos?.total ?? 0}
        page={pagina}
        rowsPerPage={porPagina}
        rowsPerPageOptions={[25, 50, 100]}
        // En el celular no entra "Filas por página": queda solo "1–25 de 80" y las flechas.
        sx={{ '& .MuiTablePagination-selectLabel, & .MuiTablePagination-input': { display: { xs: 'none', sm: 'flex' } } }}
        onPageChange={(_, nueva) => setPagina(nueva)}
        onRowsPerPageChange={(e) => {
          setPorPagina(Number(e.target.value));
          setPagina(0);
        }}
      />
    </Card>

    <Dialog open={Boolean(seleccionado)} onClose={() => setSeleccionado(null)} fullWidth maxWidth="md" fullScreen={pantallaChica}>
      {seleccionado && (
        <>
          <DialogTitle>{seleccionado.nombre}</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              <Typography>Saldo: <strong>{formatearMoneda(seleccionado.saldo)}</strong></Typography>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Fecha</TableCell>
                    <TableCell>Movimiento</TableCell>
                    <TableCell sx={SOLO_ESCRITORIO}>Nota</TableCell>
                    <TableCell align="right">Monto</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {seleccionado.movimientos.map((movimiento) => (
                    <TableRow key={movimiento.id}>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>
                        {/* Mismo formato que Ventas y Caja, en la hora del negocio. En el celular, más corto: "11/12, 21:13". */}
                        <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>{formatearFechaHora(movimiento.creadoEn)}</Box>
                        <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>
                          {formatearFecha(movimiento.creadoEn, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}
                        </Box>
                      </TableCell>
                      <TableCell>
                        {NOMBRES_MOVIMIENTO[movimiento.tipo]}
                        {/* En el celular la nota va abajo del movimiento. */}
                        {movimiento.nota && (
                          <Typography variant="body2" color="text.secondary" sx={SOLO_CELULAR}>
                            {movimiento.nota}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell sx={SOLO_ESCRITORIO}>{movimiento.nota ?? '—'}</TableCell>
                      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                        {formatearMoneda(RESTAN.has(movimiento.tipo) ? -movimiento.monto : movimiento.monto)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setSeleccionado(null)}>Cerrar</Button>
            {puedeCobrar && seleccionado.saldo > 0 && <Button variant="contained" onClick={() => abrir('pago')}>Registrar pago</Button>}
          </DialogActions>
        </>
      )}
    </Dialog>

    <Dialog open={dialogo === 'nuevo'} onClose={enviando ? undefined : () => abrir(null)} fullWidth maxWidth="sm"><Box component="form" onSubmit={guardarCliente}><DialogTitle>Nuevo cliente</DialogTitle><DialogContent><Stack spacing={2} sx={{ pt: 1 }}>{errorDialogo && <Alert severity="error">{errorDialogo}</Alert>}<TextField name="nombre" label="Nombre completo" required autoFocus /><TextField name="cuit" label="CUIT (opcional)" placeholder="20-12345678-3" /><Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}><TextField select name="tipoDocumento" label="Tipo de documento" defaultValue="" fullWidth><MenuItem value="">Sin especificar</MenuItem>{TIPOS_DOCUMENTO_ARGENTINA.map((tipo) => <MenuItem key={tipo} value={tipo}>{ETIQUETAS_TIPO_DOCUMENTO[tipo]}</MenuItem>)}</TextField><TextField name="numeroDocumento" label="Número" fullWidth /></Stack><TextField name="telefono" label="Teléfono" /><TextField name="notas" label="Notas" multiline minRows={2} /></Stack></DialogContent><DialogActions><Button onClick={() => abrir(null)} disabled={enviando}>Cancelar</Button><Button type="submit" variant="contained" loading={enviando}>Guardar</Button></DialogActions></Box></Dialog>
    <Dialog open={dialogo === 'pago'} onClose={enviando ? undefined : () => abrir(null)} fullWidth maxWidth="xs">
      <Box component="form" noValidate onSubmit={registrarPago}>
        <DialogTitle>Registrar pago</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Typography color="text.secondary">Saldo pendiente: {seleccionado && formatearMoneda(seleccionado.saldo)}</Typography>
            {errorDialogo && <Alert severity="error">{errorDialogo}</Alert>}
            <TextField name="monto" label="Monto" type="number" slotProps={{ htmlInput: { min: 0.01, step: 0.01 } }} required autoFocus />
            <TextField select name="medioPago" label="Medio de pago" defaultValue={MEDIO_EFECTIVO} helperText="En efectivo, el pago entra a la caja abierta.">
              {MEDIOS_PAGO_CUENTA.map((medio) => (
                <MenuItem key={medio.id} value={medio.id}>
                  {medio.nombre}
                </MenuItem>
              ))}
            </TextField>
            <TextField name="nota" label="Nota (opcional)" />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => abrir(null)} disabled={enviando}>Cancelar</Button>
          <Button type="submit" variant="contained" loading={enviando}>Confirmar pago</Button>
        </DialogActions>
      </Box>
    </Dialog>
  </Stack>;
}
