import { Run } from './run';
import * as constants from '../constants';
import { isUIEnabled } from '../helpers';
import logger from '../logger';

export async function deployUI(
  run: Run,
  consortiumName: string,
  tenantType: constants.TenantType,
): Promise<void> {
  await run.tenantPartition(consortiumName, tenantType, async (tenantName) => {
    if (!isUIEnabled(tenantName, run.config.action.configTenants)) return;
    const platformCompleteURL = run.config.tenantSvc.getPlatformCompleteURL(tenantName);
    logger.info(run.config.action.name, { text: `Deploying UI for tenant: ${tenantName}` });
    await run.config.uiSvc.deployUI(tenantName, platformCompleteURL);
  });
}

export async function undeployUI(
  run: Run,
  consortiumName: string,
  tenantType: constants.TenantType,
): Promise<void> {
  await run.tenantPartition(consortiumName, tenantType, async (tenantName) => {
    if (!isUIEnabled(tenantName, run.config.action.configTenants)) return;
    logger.info(run.config.action.name, { text: `Undeploying UI for tenant: ${tenantName}` });
    await run.config.uiSvc.undeployUI(tenantName);
  });
}
