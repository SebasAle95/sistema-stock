import { Router } from 'express';
import { requierePermiso } from '../../middlewares/autenticacion';
import { clientesController } from './clientes.controller';

export const clientesRoutes = Router();
clientesRoutes.get('/', requierePermiso('clientes.ver'), clientesController.listar);
clientesRoutes.get('/sugerencias', requierePermiso('clientes.ver'), clientesController.sugerencias);
clientesRoutes.get('/:id', requierePermiso('clientes.ver'), clientesController.detalle);
clientesRoutes.post('/', requierePermiso('clientes.gestionar'), clientesController.crear);
clientesRoutes.patch('/:id', requierePermiso('clientes.gestionar'), clientesController.editar);
clientesRoutes.post('/:id/pagos', requierePermiso('cuentas_corrientes.cobrar'), clientesController.pago);
clientesRoutes.post('/:id/ajustes', requierePermiso('cuentas_corrientes.ajustar'), clientesController.ajuste);
