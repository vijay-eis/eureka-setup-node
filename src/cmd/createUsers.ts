import { Run } from './run';
import * as constants from '../constants';
import logger from '../logger';

export async function createUsers(
  run: Run,
  consortiumName: string,
  tenantType: constants.TenantType,
): Promise<void> {
  logger.info(run.config.action.name, { text: 'CREATING USERS' });

  await run.tenantPartition(consortiumName, tenantType, async (tenantName) => {
    await run.config.userSvc.createUsers(
      tenantName,
      consortiumName,
      run.config.action.keycloakAccessToken,
    );
  });
}

export async function removeUsers(
  run: Run,
  consortiumName: string,
  tenantType: constants.TenantType,
): Promise<void> {
  logger.info(run.config.action.name, { text: 'REMOVING USERS' });

  await run.tenantPartition(consortiumName, tenantType, async (tenantName) => {
    await run.config.userSvc.removeUsers(
      tenantName,
      run.config.action.keycloakAccessToken,
    );
  });
}
