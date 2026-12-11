import type { Metadata } from 'next';
import { PantallaClientes } from '@/features/clientes/PantallaClientes';

export const metadata: Metadata = { title: 'Clientes' };

export default function PaginaClientes() {
  return <PantallaClientes />;
}
