'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import { formatearMoneda, MEDIO_EFECTIVO, negocio, parsearNumero, TIPOS_DOCUMENTO_ARGENTINA, type ClienteResumen, type Venta } from '@stock/shared';
import { useEffect, useState, type FormEvent } from 'react';
import { CampoDinero } from '@/components/CampoDinero';
import { useSesion } from '@/features/auth/SesionProvider';
import { api, mensajeDeError } from '@/lib/apiClient';

interface Props {
  /** Total con los precios de lista. */
  total: number;
  /** Funcionalidad "precio-efectivo": total si paga en efectivo. Sin la funcionalidad, no viene. */
  totalEfectivo?: number;
  items: { productoId: string; cantidad: number }[];
  alCerrar: () => void;
  alCobrar: (venta: Venta) => void;
}

/** Billetes habituales para cobrar rápido en efectivo. */
const BILLETES = [1000, 2000, 5000, 10000, 20000];
const ETIQUETAS_TIPO_DOCUMENTO: Record<(typeof TIPOS_DOCUMENTO_ARGENTINA)[number], string> = {
  DNI: 'DNI',
  DNI_E: 'DNI extranjero',
  CI: 'Cédula de identidad',
  PASAPORTE: 'Pasaporte',
  LE: 'Libreta de enrolamiento',
  LC: 'Libreta cívica',
  IDENTIFICACION_EXTRANJERA: 'Identificación extranjera',
};

export function DialogoCobro({ total, totalEfectivo, items, alCerrar, alCobrar }: Props) {
  const { tienePermiso } = useSesion();
  const puedeGestionarClientes = tienePermiso('clientes.gestionar');
  const [medioPago, setMedioPago] = useState<string>(MEDIO_EFECTIVO);
  const [recibido, setRecibido] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [clienteId, setClienteId] = useState('');
  const [busquedaCliente, setBusquedaCliente] = useState('');
  const [clientes, setClientes] = useState<ClienteResumen[]>([]);
  const [altaCliente, setAltaCliente] = useState(false);
  const [guardandoCliente, setGuardandoCliente] = useState(false);
  const [nuevoCliente, setNuevoCliente] = useState({ nombre: '', cuit: '', tipoDocumento: '', numeroDocumento: '' });

  const montoRecibido = parsearNumero(recibido);
  const esEfectivo = medioPago === MEDIO_EFECTIVO;
  const esCuentaCorriente = medioPago === 'cuenta_corriente';
  // Lo que se cobra: en efectivo, con los precios de efectivo (si los hay).
  const aCobrar = esEfectivo && totalEfectivo !== undefined ? totalEfectivo : total;
  const hayDosTotales = totalEfectivo !== undefined && totalEfectivo !== total;
  const recibidoValido = montoRecibido !== null && !Number.isNaN(montoRecibido);
  const vuelto = esEfectivo && recibidoValido ? montoRecibido - aCobrar : null;
  const sugeridos = BILLETES.filter((b) => b >= aCobrar).slice(0, 3);

  function elegirMedio(id: string) {
    setMedioPago(id);
    setError(null);
    if (id !== 'cuenta_corriente') setClienteId('');
  }

  useEffect(() => {
    if (!esCuentaCorriente) return;
    const timer = window.setTimeout(() => {
      api.get<{ items: ClienteResumen[] }>(`/clientes?porPagina=8&buscar=${encodeURIComponent(busquedaCliente)}`)
        .then((respuesta) => setClientes(respuesta.items))
        .catch(() => setClientes([]));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [busquedaCliente, esCuentaCorriente]);

  async function cobrar(evento?: FormEvent) {
    evento?.preventDefault();
    if (esEfectivo && recibido !== '' && !recibidoValido) return setError('El monto recibido no es un número válido');
    if (vuelto !== null && vuelto < 0) return setError('El monto recibido es menor que el total');
    if (esCuentaCorriente && !clienteId) return setError('Seleccioná un cliente para vender en cuenta corriente');

    setEnviando(true);
    try {
      const venta = await api.post<Venta>('/ventas', {
        items,
        medioPago,
        clienteId: esCuentaCorriente ? clienteId : null,
        montoRecibido: esEfectivo && recibidoValido ? montoRecibido : null,
      });
      alCobrar(venta);
    } catch (e) {
      setError(mensajeDeError(e));
      setEnviando(false);
    }
  }

  async function crearClienteRapido() {
    if (!nuevoCliente.nombre.trim()) return setError('Ingresá el nombre del cliente');
    setGuardandoCliente(true);
    try {
      const cliente = await api.post<ClienteResumen>('/clientes', nuevoCliente);
      setClienteId(cliente.id);
      setBusquedaCliente(cliente.nombre);
      setAltaCliente(false);
      setClientes([cliente]);
      setError(null);
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      setGuardandoCliente(false);
    }
  }

  return (
    <Dialog open onClose={enviando ? undefined : alCerrar} fullWidth maxWidth="xs">
      <Box component="form" noValidate onSubmit={cobrar}>
        <DialogTitle>Cobrar</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            <Box sx={{ textAlign: 'center' }}>
              <Typography sx={{ color: 'text.secondary' }}>
                {hayDosTotales ? (esEfectivo ? 'Total en efectivo' : 'Total de lista') : 'Total'}
              </Typography>
              <Typography variant="h3" component="p" sx={{ fontWeight: 800 }}>
                {formatearMoneda(aCobrar)}
              </Typography>
              {hayDosTotales && totalEfectivo !== undefined && (
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {esEfectivo ? `Lista: ${formatearMoneda(total)}` : `En efectivo: ${formatearMoneda(totalEfectivo)}`}
                </Typography>
              )}
            </Box>
            {error && <Alert severity="error">{error}</Alert>}

            {negocio.mediosDePago.length <= 3 ? (
              // Hasta 3 medios entran en una fila.
              <ToggleButtonGroup
                exclusive
                fullWidth
                color="primary"
                value={medioPago}
                onChange={(_, nuevo: string | null) => nuevo && elegirMedio(nuevo)}
              >
                {negocio.mediosDePago.map((m) => (
                  <ToggleButton key={m.id} value={m.id} sx={{ py: 1.25 }}>
                    {m.nombre}
                  </ToggleButton>
                ))}
              </ToggleButtonGroup>
            ) : (
              // Con más (débito, crédito…), una grilla que se acomoda al ancho.
              <Box
                role="group"
                aria-label="Medio de pago"
                sx={{ display: 'grid', gap: 1, gridTemplateColumns: 'repeat(auto-fill, minmax(118px, 1fr))' }}
              >
                {negocio.mediosDePago.map((m) => (
                  <ToggleButton
                    key={m.id}
                    value={m.id}
                    color="primary"
                    selected={medioPago === m.id}
                    onChange={() => elegirMedio(m.id)}
                    // Sin mayúsculas forzadas: "Mercado Pago" entra en un renglón.
                    sx={{ py: 1.25, textTransform: 'none', fontWeight: 600, fontSize: '0.95rem' }}
                  >
                    {m.nombre}
                  </ToggleButton>
                ))}
              </Box>
            )}

            {esEfectivo && (
              <Stack spacing={1.5}>
                <CampoDinero
                  label="¿Con cuánto paga?"
                  autoFocus
                  valor={recibido}
                  alCambiar={(v) => {
                    setRecibido(v);
                    setError(null);
                  }}
                  helperText="Opcional: para calcular el vuelto."
                />
                <Stack direction="row" spacing={1}>
                  <Button variant="outlined" size="small" onClick={() => setRecibido(String(aCobrar))}>
                    Justo
                  </Button>
                  {sugeridos.map((b) => (
                    <Button key={b} variant="outlined" size="small" onClick={() => setRecibido(String(b))}>
                      {formatearMoneda(b)}
                    </Button>
                  ))}
                </Stack>
                {vuelto !== null && (
                  <Alert severity={vuelto < 0 ? 'error' : 'success'} icon={false}>
                    <Typography sx={{ fontWeight: 700, fontSize: '1.2rem' }}>
                      {vuelto < 0 ? `Faltan ${formatearMoneda(-vuelto)}` : `Vuelto: ${formatearMoneda(vuelto)}`}
                    </Typography>
                  </Alert>
                )}
              </Stack>
            )}
            {esCuentaCorriente && (
              <Stack spacing={1}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
                  <TextField
                    label="Cliente"
                    value={busquedaCliente}
                    onChange={(e) => { setBusquedaCliente(e.target.value); setClienteId(''); }}
                    placeholder="Buscar por nombre, DNI o CUIT"
                    required
                    fullWidth
                    helperText={clienteId ? 'Cliente seleccionado' : 'Elegí un cliente existente'}
                  />
                  {puedeGestionarClientes && <Button type="button" variant="outlined" onClick={() => setAltaCliente((visible) => !visible)} sx={{ minHeight: 56, whiteSpace: 'nowrap' }}>
                    {altaCliente ? 'Cancelar' : 'Nuevo cliente'}
                  </Button>}
                </Stack>
                {!clienteId && clientes.map((cliente) => (
                  <Button key={cliente.id} variant="outlined" sx={{ justifyContent: 'flex-start', textTransform: 'none' }} onClick={() => { setClienteId(cliente.id); setBusquedaCliente(cliente.nombre); }}>
                    {cliente.nombre}{cliente.cuit ? ` · CUIT ${cliente.cuit}` : ''}
                  </Button>
                ))}
                {altaCliente && puedeGestionarClientes && <Box sx={{ p: 1.5, border: 1, borderColor: 'divider', borderRadius: 1 }}>
                  <Stack spacing={1.5}>
                    <Typography variant="subtitle2">Cargar cliente sin salir de la venta</Typography>
                    <TextField label="Nombre completo" value={nuevoCliente.nombre} onChange={(e) => setNuevoCliente({ ...nuevoCliente, nombre: e.target.value })} required autoFocus />
                    <TextField label="CUIT (opcional)" placeholder="20-12345678-3" value={nuevoCliente.cuit} onChange={(e) => setNuevoCliente({ ...nuevoCliente, cuit: e.target.value })} />
                    <Stack direction="row" spacing={1}>
                      <TextField select label="Tipo de documento" value={nuevoCliente.tipoDocumento} onChange={(e) => setNuevoCliente({ ...nuevoCliente, tipoDocumento: e.target.value })} fullWidth>
                        <MenuItem value="">Sin especificar</MenuItem>
                        {TIPOS_DOCUMENTO_ARGENTINA.map((tipo) => <MenuItem key={tipo} value={tipo}>{ETIQUETAS_TIPO_DOCUMENTO[tipo]}</MenuItem>)}
                      </TextField>
                      <TextField label="Número" value={nuevoCliente.numeroDocumento} onChange={(e) => setNuevoCliente({ ...nuevoCliente, numeroDocumento: e.target.value })} fullWidth />
                    </Stack>
                    <Button type="button" variant="contained" onClick={() => void crearClienteRapido()} loading={guardandoCliente}>
                      Guardar y seleccionar
                    </Button>
                  </Stack>
                </Box>}
              </Stack>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button color="inherit" onClick={alCerrar} disabled={enviando}>
            Volver
          </Button>
          <Button type="submit" variant="contained" size="large" loading={enviando}>
            Confirmar venta
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
