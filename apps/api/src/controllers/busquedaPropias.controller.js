import * as busquedaPropiasService from '../services/busquedaPropias.service.js';
import * as registroBusquedaService from '../services/registroBusqueda.service.js';
import { runInBackground } from '../utils/runInBackground.js';

export async function buscar(req, res) {
  const filtros = req.validated.query;
  const data = await busquedaPropiasService.buscarTitulosEnPlataformasPropias({
    filtros,
    usuarioId: req.user.id,
    region: req.region,
  });
  res.json({ data });

  runInBackground(
    registroBusquedaService.registrarBusquedaSinFallar({
      filtros,
      usuarioId: req.user.id,
      ip: req.ip,
    }),
  );
}
