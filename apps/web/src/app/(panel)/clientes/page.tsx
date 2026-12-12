import { tieneFuncionalidad } from '@stock/shared';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PantallaClientes } from '@/features/clientes/PantallaClientes';

export const metadata: Metadata = { title: 'Clientes' };

export default function PaginaClientes() {
  if (!tieneFuncionalidad('cuenta-corriente')) notFound();
  return <PantallaClientes />;
}
