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
import InputAdornment from '@mui/material/InputAdornment';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { formatearMoneda, TIPOS_DOCUMENTO_ARGENTINA, type ClienteDetalle, type ClienteResumen } from '@stock/shared';
import { useState } from 'react';
import { EncabezadoPagina } from '@/components/EncabezadoPagina';
import { useSesion } from '@/features/auth/SesionProvider';
import { useConsulta } from '@/hooks/useConsulta';
import { api, mensajeDeError } from '@/lib/apiClient';

const ETIQUETAS_TIPO_DOCUMENTO: Record<(typeof TIPOS_DOCUMENTO_ARGENTINA)[number], string> = {
  DNI: 'DNI',
  DNI_E: 'DNI extranjero',
  CI: 'Cédula de identidad',
  PASAPORTE: 'Pasaporte',
  LE: 'Libreta de enrolamiento',
  LC: 'Libreta cívica',
  IDENTIFICACION_EXTRANJERA: 'Identificación extranjera',
};

export function PantallaClientes() {
  const { tienePermiso } = useSesion();
  const puedeGestionar = tienePermiso('clientes.gestionar');
  const puedeCobrar = tienePermiso('cuentas_corrientes.cobrar');
  const [buscar, setBuscar] = useState('');
  const [dialogo, setDialogo] = useState<'nuevo' | 'pago' | null>(null);
  const [seleccionado, setSeleccionado] = useState<ClienteDetalle | null>(null);
  const [error, setError] = useState('');
  const clientes = useConsulta<{ items: ClienteResumen[]; total: number }>(`/clientes?porPagina=100&buscar=${encodeURIComponent(buscar)}`);

  async function verDetalle(id: string) {
    try { setSeleccionado(await api.get<ClienteDetalle>(`/clientes/${id}`)); } catch (e) { setError(mensajeDeError(e)); }
  }

  async function guardarCliente(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const datos = Object.fromEntries(new FormData(evento.currentTarget).entries());
    try { await api.post('/clientes', datos); setDialogo(null); clientes.recargar(); setError(''); }
    catch (e) { setError(mensajeDeError(e)); }
  }

  async function registrarPago(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!seleccionado) return;
    const datos = Object.fromEntries(new FormData(evento.currentTarget).entries());
    try { setSeleccionado(await api.post<ClienteDetalle>(`/clientes/${seleccionado.id}/pagos`, { ...datos, monto: Number(datos.monto) })); setDialogo(null); clientes.recargar(); }
    catch (e) { setError(mensajeDeError(e)); }
  }

  return <Stack spacing={3}>
    <EncabezadoPagina titulo="Clientes" descripcion="Identificá cada cliente por CUIT o documento y consultá su cuenta corriente." accion={puedeGestionar ? <Button variant="contained" startIcon={<AddIcon />} onClick={() => setDialogo('nuevo')}>Nuevo cliente</Button> : undefined} />
    {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}
    <Card variant="outlined">
      <TextField fullWidth size="small" placeholder="Buscar por nombre, DNI o CUIT" value={buscar} onChange={(e) => setBuscar(e.target.value)} sx={{ p: 2 }} slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> } }} />
      <Table size="small">
        <TableHead><TableRow><TableCell>Cliente</TableCell><TableCell>Identificador</TableCell><TableCell align="right">Saldo pendiente</TableCell><TableCell /></TableRow></TableHead>
        <TableBody>{(clientes.datos?.items ?? []).map((cliente) => <TableRow key={cliente.id} hover onClick={() => void verDetalle(cliente.id)} sx={{ cursor: 'pointer' }}>
          <TableCell><Typography sx={{ fontWeight: 600 }}>{cliente.nombre}</Typography>{cliente.telefono && <Typography variant="body2" color="text.secondary">{cliente.telefono}</Typography>}</TableCell>
          <TableCell>{cliente.cuit ?? ([cliente.tipoDocumento, cliente.numeroDocumento].filter(Boolean).join(' ') || 'Sin documento')}</TableCell>
          <TableCell align="right" sx={{ color: cliente.saldo > 0 ? 'error.main' : 'success.main', fontWeight: 700 }}>{formatearMoneda(cliente.saldo)}</TableCell>
          <TableCell align="right"><Button size="small" onClick={(e) => { e.stopPropagation(); void verDetalle(cliente.id); }}>Ver cuenta</Button></TableCell>
        </TableRow>)}</TableBody>
      </Table>
      {!clientes.cargando && (clientes.datos?.items.length ?? 0) === 0 && <Box sx={{ p: 4, textAlign: 'center' }}><Typography color="text.secondary">No hay clientes para mostrar.</Typography></Box>}
    </Card>

    <Dialog open={Boolean(seleccionado)} onClose={() => setSeleccionado(null)} fullWidth maxWidth="md">
      {seleccionado && <><DialogTitle>{seleccionado.nombre}</DialogTitle><DialogContent><Stack spacing={2} sx={{ pt: 1 }}><Typography>Saldo: <strong>{formatearMoneda(seleccionado.saldo)}</strong></Typography><Table size="small"><TableHead><TableRow><TableCell>Fecha</TableCell><TableCell>Movimiento</TableCell><TableCell>Nota</TableCell><TableCell align="right">Monto</TableCell></TableRow></TableHead><TableBody>{seleccionado.movimientos.map((movimiento) => <TableRow key={movimiento.id}><TableCell>{new Date(movimiento.creadoEn).toLocaleString('es-AR')}</TableCell><TableCell>{movimiento.tipo.replaceAll('_', ' ')}</TableCell><TableCell>{movimiento.nota ?? '—'}</TableCell><TableCell align="right">{formatearMoneda(['pago', 'ajuste_credito', 'anulacion_venta', 'devolucion'].includes(movimiento.tipo) ? -movimiento.monto : movimiento.monto)}</TableCell></TableRow>)}</TableBody></Table></Stack></DialogContent><DialogActions><Button onClick={() => setSeleccionado(null)}>Cerrar</Button>{puedeCobrar && seleccionado.saldo > 0 && <Button variant="contained" onClick={() => setDialogo('pago')}>Registrar pago</Button>}</DialogActions></>}
    </Dialog>

    <Dialog open={dialogo === 'nuevo'} onClose={() => setDialogo(null)} fullWidth maxWidth="sm"><Box component="form" onSubmit={guardarCliente}><DialogTitle>Nuevo cliente</DialogTitle><DialogContent><Stack spacing={2} sx={{ pt: 1 }}><TextField name="nombre" label="Nombre completo" required autoFocus /><TextField name="cuit" label="CUIT (opcional)" placeholder="20-12345678-3" /><Stack direction="row" spacing={2}><TextField select name="tipoDocumento" label="Tipo de documento" defaultValue="" fullWidth><MenuItem value="">Sin especificar</MenuItem>{TIPOS_DOCUMENTO_ARGENTINA.map((tipo) => <MenuItem key={tipo} value={tipo}>{ETIQUETAS_TIPO_DOCUMENTO[tipo]}</MenuItem>)}</TextField><TextField name="numeroDocumento" label="Número" fullWidth /></Stack><TextField name="telefono" label="Teléfono" /><TextField name="notas" label="Notas" multiline minRows={2} /></Stack></DialogContent><DialogActions><Button onClick={() => setDialogo(null)}>Cancelar</Button><Button type="submit" variant="contained">Guardar</Button></DialogActions></Box></Dialog>
    <Dialog open={dialogo === 'pago'} onClose={() => setDialogo(null)} fullWidth maxWidth="xs"><Box component="form" onSubmit={registrarPago}><DialogTitle>Registrar pago</DialogTitle><DialogContent><Stack spacing={2} sx={{ pt: 1 }}><Typography color="text.secondary">Saldo pendiente: {seleccionado && formatearMoneda(seleccionado.saldo)}</Typography><TextField name="monto" label="Monto" type="number" slotProps={{ htmlInput: { min: 0.01, step: 0.01 } }} required autoFocus /><TextField name="medioPago" label="Medio de pago" defaultValue="efectivo" /><TextField name="nota" label="Nota" /></Stack></DialogContent><DialogActions><Button onClick={() => setDialogo(null)}>Cancelar</Button><Button type="submit" variant="contained">Confirmar pago</Button></DialogActions></Box></Dialog>
  </Stack>;
}
