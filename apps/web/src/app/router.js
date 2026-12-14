import { createBrowserRouter, redirect } from 'react-router';
import { MainLayout } from './MainLayout.jsx';
import { NotFoundPage } from './NotFoundPage.jsx';
import { ErrorPage } from './ErrorPage.jsx';
import { PaginaBusqueda } from '../features/busqueda/PaginaBusqueda.jsx';
import { PaginaAnimo } from '../features/animo/PaginaAnimo.jsx';
import { PaginaDetalleTitulo } from '../features/detalle/PaginaDetalleTitulo.jsx';
import { AuthLayout } from '../features/auth/AuthLayout.jsx';
import { RedireccionInicio } from '../features/auth/RedireccionInicio.jsx';
import { SoloSinSesion } from '../features/auth/SoloSinSesion.jsx';
import { PaginaInicioSesion } from '../features/auth/PaginaInicioSesion.jsx';
import { PaginaRegistro } from '../features/auth/PaginaRegistro.jsx';
import { PaginaRecuperarPassword } from '../features/auth/PaginaRecuperarPassword.jsx';
import { PaginaRestablecerPassword } from '../features/auth/PaginaRestablecerPassword.jsx';
import { PaginaActivarCuenta } from '../features/auth/PaginaActivarCuenta.jsx';
import { PaginaCuenta } from '../features/cuenta/PaginaCuenta.jsx';
import { PaginaConfirmarMail } from '../features/cuenta/PaginaConfirmarMail.jsx';
import { SoloConSesion } from '../features/auth/SoloConSesion.jsx';
import { PaginaMisPlataformas } from '../features/plataformas/PaginaMisPlataformas.jsx';
import { PaginaPerfil } from '../features/perfil/PaginaPerfil.jsx';
import { PaginaWatchlist } from '../features/watchlist/PaginaWatchlist.jsx';
import { SoloAdmin } from '../features/administracion/SoloAdmin.jsx';
import {
  PESTANA_METRICAS,
  PESTANA_USUARIOS,
} from '../features/administracion/administracion.constants.js';
import { RUTAS } from './rutas.js';

export const routes = [
  { path: RUTAS.INICIO, Component: RedireccionInicio },
  {
    Component: MainLayout,
    children: [
      {
        ErrorBoundary: ErrorPage,
        children: [
          {
            path: RUTAS.BUSQUEDA,
            Component: PaginaBusqueda,
            handle: { anchoCompleto: true },
          },
          { path: RUTAS.ANIMO, Component: PaginaAnimo },
          {
            path: RUTAS.DETALLE_TITULO,
            Component: PaginaDetalleTitulo,
            handle: { anchoCompleto: true },
          },
          { path: RUTAS.WATCHLIST, Component: PaginaWatchlist },
          {
            Component: SoloConSesion,
            children: [
              { path: RUTAS.MIS_PLATAFORMAS, Component: PaginaMisPlataformas },
              { path: RUTAS.PERFIL, Component: PaginaPerfil },
              { path: RUTAS.CUENTA, Component: PaginaCuenta },
            ],
          },
          {
            Component: SoloAdmin,
            children: [
              {
                path: RUTAS.ADMIN,
                lazy: async () => ({
                  Component: (await import('../features/administracion/PaginaAdministracion.jsx'))
                    .PaginaAdministracion,
                }),
                children: [
                  { index: true, loader: () => redirect(RUTAS.ADMIN_METRICAS) },
                  {
                    path: PESTANA_METRICAS.to,
                    lazy: async () => ({
                      Component: (await import('../features/administracion/PestanaMetricas.jsx'))
                        .PestanaMetricas,
                    }),
                    handle: { pestanaAdmin: PESTANA_METRICAS },
                  },
                  {
                    path: PESTANA_USUARIOS.to,
                    lazy: async () => ({
                      Component: (await import('../features/administracion/PestanaUsuarios.jsx'))
                        .PestanaUsuarios,
                    }),
                    handle: { pestanaAdmin: PESTANA_USUARIOS },
                  },
                ],
              },
            ],
          },
          { path: '*', Component: NotFoundPage },
        ],
      },
    ],
  },
  {
    // Pantallas de ingreso: pantalla completa, sin el header del sitio
    Component: AuthLayout,
    children: [
      {
        ErrorBoundary: ErrorPage,
        children: [
          {
            Component: SoloSinSesion,
            children: [
              { path: RUTAS.INICIAR_SESION, Component: PaginaInicioSesion },
              { path: RUTAS.REGISTRO, Component: PaginaRegistro },
              { path: RUTAS.RECUPERAR_PASSWORD, Component: PaginaRecuperarPassword },
            ],
          },
          { path: RUTAS.RESTABLECER_PASSWORD, Component: PaginaRestablecerPassword },
          { path: RUTAS.CONFIRMAR_MAIL, Component: PaginaConfirmarMail },
          { path: RUTAS.ACTIVAR_CUENTA, Component: PaginaActivarCuenta },
        ],
      },
    ],
  },
];

export const router = createBrowserRouter(routes);
