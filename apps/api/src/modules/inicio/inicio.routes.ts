import { Router, type Request, type Response } from 'express';
import { usuarioActual } from '../../middlewares/autenticacion';
import { responder } from '../../utils/responder';
import { inicioService } from './inicio.service';

/** Panorama de Inicio (funcionalidad "inicio-completo"). Cualquier usuario con sesión; cada parte, según sus permisos. */
export const inicioRoutes = Router();

inicioRoutes.get('/', async (req: Request, res: Response) => {
  responder(res, await inicioService.resumen(usuarioActual(req)));
});
