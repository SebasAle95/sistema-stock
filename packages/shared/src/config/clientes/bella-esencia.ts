import type { ConfigNegocio } from '../tipos';

/** Bella Esencia: local de indumentaria (Tucumán). */
export const bellaEsencia: ConfigNegocio = {
  id: 'bella-esencia',
  nombre: 'Bella Esencia',
  nombreCorto: 'Bella Esencia',
  lema: 'Moda que nace de vos',
  moneda: 'ARS',
  locale: 'es-AR',
  zonaHoraria: 'America/Argentina/Tucuman',
  mediosDePago: [
    { id: 'efectivo', nombre: 'Efectivo' },
    { id: 'debito', nombre: 'Débito' },
    { id: 'credito', nombre: 'Crédito' },
    { id: 'transferencia', nombre: 'Transferencia' },
    { id: 'mercado_pago', nombre: 'Mercado Pago' },
    { id: 'cuenta_corriente', nombre: 'Cuenta corriente' },
  ],
  // Provisorio: foto de perfil de Instagram (150 px). Reemplazar por el archivo original de la marca.
  logo: { src: '/clientes/bella-esencia/logo.png', alt: 'Bella Esencia, moda que nace de vos' },
  // Rosa del logo (#f88086) como acento; el principal es un rosa más profundo para que el texto blanco se lea.
  tema: {
    primario: '#c74552',
    secundario: '#f88086',
  },
  estilo: 'boutique',
  ejemplos: {
    producto: 'Cinturón de cuero negro',
    categoria: 'Remeras',
    sinStock: 'Para lo que no se cuenta por unidades (un arreglo, un envoltorio de regalo): no lleva stock.',
    botonRapido: 'Para lo que se cobra seguido y no lleva etiqueta: bolsas de regalo, arreglos.',
  },
  funcionalidades: ['variantes', 'etiquetas', 'devoluciones', 'permisos', 'logo-a-inicio', 'precio-efectivo', 'ingreso-con-correo', 'inicio-completo', 'cuenta-corriente'],
};
