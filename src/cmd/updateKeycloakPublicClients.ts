import { Run } from './run';
import * as constants from '../constants';
import { isUIEnabled } from '../helpers';
import logger from '../logger';

export async function updateKeycloakPublicClients(
  run: Run,
  consortiumName: string,
  tenantType: constants.TenantType,
): Promise<void> {
  await run.tenantPartition(consortiumName, tenantType, async (tenantName) => {
    if (!isUIEnabled(tenantName, run.config.action.configTenants)) return;
    const platformCompleteURL = run.config.tenantSvc.getPlatformCompleteURL(tenantName);
    if (!platformCompleteURL) return;
    logger.info(run.config.action.name, { text: `Updating Keycloak public clients for tenant: ${tenantName}` });
    await run.config.keycloakSvc.updatePublicClients(
      tenantName,
      run.config.action.keycloakAccessToken,
      platformCompleteURL,
    );
  });
}
