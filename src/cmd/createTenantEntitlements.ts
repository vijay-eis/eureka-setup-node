import { Run } from './run';
import * as constants from '../constants';
import logger from '../logger';

export async function createTenantEntitlements(
  run: Run,
  consortiumName: string,
  tenantType: constants.TenantType,
): Promise<void> {
  logger.info(run.config.action.name, { text: 'CREATING TENANT ENTITLEMENTS' });
  await run.setVaultRootTokenIntoContext();
  await run.setKeycloakMasterAccessTokenIntoContext(constants.CLIENT_CREDENTIALS);

  const applicationId = run.config.action.configApplicationID;

  await run.tenantPartition(consortiumName, tenantType, async (tenantName) => {
    await run.config.managementSvc.createTenantEntitlement(
      tenantName,
      [applicationId],
      run.config.action.keycloakMasterAccessToken,
    );
  });
}

export async function removeTenantEntitlements(
  run: Run,
  consortiumName: string,
  tenantType: constants.TenantType,
): Promise<void> {
  logger.info(run.config.action.name, { text: 'REMOVING TENANT ENTITLEMENTS' });
  await run.setVaultRootTokenIntoContext();
  await run.setKeycloakMasterAccessTokenIntoContext(constants.CLIENT_CREDENTIALS);

  const applicationId = run.config.action.configApplicationID;

  await run.tenantPartition(consortiumName, tenantType, async (tenantName) => {
    await run.config.managementSvc.removeTenantEntitlement(
      tenantName,
      [applicationId],
      run.config.action.keycloakMasterAccessToken,
    );
  });
}
