import * as puntuacionService from '../services/puntuacion.service.js';
import * as tituloService from '../services/titulo.service.js';

export async function listarDestacados(_req, res) {
  const data = await tituloService.listarPostersDestacados();
  res.json({ data });
}

export async function obtenerDetalle(req, res) {
  const data = await tituloService.obtenerFichaTitulo(req.validated.params);
  res.json({ data });
}

export async function obtenerPuntuaciones(req, res) {
  const data = await puntuacionService.obtenerPuntuacionesExternas(req.validated.params);
  res.json({ data });
}

export async function listarSimilares(req, res) {
  const { tipo, tmdbId } = req.validated.params;
  const { region } = req.validated.query;
  const data = await tituloService.listarTitulosSimilares({ tipo, tmdbId, region });
  res.json({ data });
}

export async function obtenerDisponibilidad(req, res) {
  const { tipo, tmdbId } = req.validated.params;
  const { region } = req.validated.query;
  const data = await tituloService.obtenerDisponibilidad({ tipo, tmdbId, region });
  res.json({ data });
}

export async function compararDisponibilidad(req, res) {
  const { tipo, tmdbId } = req.validated.params;
  const { regiones } = req.validated.query;
  const data = await tituloService.compararDisponibilidad({ tipo, tmdbId, regiones });
  res.json({ data });
}
