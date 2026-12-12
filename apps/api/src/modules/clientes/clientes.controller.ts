import { esquemaAjusteCuenta, esquemaCliente, esquemaFiltrosClientes, esquemaId, esquemaPagoCuenta } from '@stock/shared';
import type { Request, Response } from 'express';
import { usuarioActual } from '../../middlewares/autenticacion';
import { responder } from '../../utils/responder';
import { clientesService } from './clientes.service';

export const clientesController = {
  async listar(req: Request, res: Response) { responder(res, await clientesService.listar(esquemaFiltrosClientes.parse(req.query))); },
  async sugerencias(req: Request, res: Response) { responder(res, await clientesService.sugerenciasNombre(String(req.query.nombre ?? ''))); },
  async crear(req: Request, res: Response) { responder(res, await clientesService.crear(esquemaCliente.parse(req.body)), 201); },
  async editar(req: Request, res: Response) { responder(res, await clientesService.editar(esquemaId.parse(req.params).id, esquemaCliente.parse(req.body))); },
  async detalle(req: Request, res: Response) { responder(res, await clientesService.detalle(esquemaId.parse(req.params).id)); },
  async pago(req: Request, res: Response) { responder(res, await clientesService.registrarPago(esquemaId.parse(req.params).id, esquemaPagoCuenta.parse(req.body), usuarioActual(req))); },
  async ajuste(req: Request, res: Response) { responder(res, await clientesService.registrarAjuste(esquemaId.parse(req.params).id, esquemaAjusteCuenta.parse(req.body), usuarioActual(req))); },
};
