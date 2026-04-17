import { Run } from './run';
import * as constants from '../constants';
import logger from '../logger';

export async function createTenants(run: Run): Promise<void> {
  logger.info(run.config.action.name, { text: 'CREATING TENANTS' });
  await run.setVaultRootTokenIntoContext();
  await run.setKeycloakMasterAccessTokenIntoContext(constants.CLIENT_CREDENTIALS);

  for (const tenantName of Object.keys(run.config.action.configTenants)) {
    await run.config.managementSvc.createTenant(
      tenantName,
      tenantName,
      run.config.action.keycloakMasterAccessToken,
    );
  }
}

export async function removeTenants(run: Run): Promise<void> {
  logger.info(run.config.action.name, { text: 'REMOVING TENANTS' });
  await run.setVaultRootTokenIntoContext();
  await run.setKeycloakMasterAccessTokenIntoContext(constants.CLIENT_CREDENTIALS);

  for (const tenantName of Object.keys(run.config.action.configTenants)) {
    await run.config.managementSvc.removeTenant(
      tenantName,
      run.config.action.keycloakMasterAccessToken,
    );
  }
}

export async function purgeTenants(run: Run): Promise<void> {
  logger.info(run.config.action.name, { text: 'PURGING TENANTS' });
  // Purge includes removing tenant data including schemas
  await removeTenants(run);
}
