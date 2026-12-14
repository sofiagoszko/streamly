import * as cuentaService from '../services/cuenta.service.js';

export function deleteInactiveAccounts() {
  return cuentaService.eliminarCuentasSinActivar();
}
