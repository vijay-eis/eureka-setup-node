import { Run } from './run';
import * as constants from '../constants';
import * as fields from '../fields';
import { getString, getBool } from '../helpers';
import logger from '../logger';

export async function createConsortium(run: Run): Promise<void> {
  const consortiums = run.config.action.configConsortiums;
  if (!consortiums || Object.keys(consortiums).length === 0) return;

  logger.info(run.config.action.name, { text: 'CREATING CONSORTIUMS' });
  await run.setVaultRootTokenIntoContext();
  await run.setKeycloakMasterAccessTokenIntoContext(constants.CLIENT_CREDENTIALS);

  for (const consortiumName of Object.keys(consortiums)) {
    await run.config.consortiumSvc.createConsortium(
      consortiumName,
      run.config.action.keycloakMasterAccessToken,
    );

    const centralTenant = await run.config.consortiumSvc.getCentralTenant(consortiumName);

    for (const tenantName of Object.keys(run.config.action.configTenants)) {
      const tc = run.config.action.configTenants[tenantName] as Record<string, unknown>;
      const consortium = getString(tc, fields.TENANTS_CONSORTIUM_ENTRY);
      if (consortium !== consortiumName) continue;
      const isCentral = getBool(tc, fields.TENANTS_CENTRAL_TENANT_ENTRY);
      await run.config.consortiumSvc.addTenantToConsortium(
        consortiumName,
        tenantName,
        isCentral,
        run.config.action.keycloakMasterAccessToken,
      );
    }

    await run.config.consortiumSvc.enableCentralOrdering(
      consortiumName,
      centralTenant,
      run.config.action.keycloakMasterAccessToken,
    );
  }
}
