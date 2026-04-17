import { Run } from './run';
import * as constants from '../constants';
import logger from '../logger';

export async function reindexIndices(
  run: Run,
  consortiumName: string,
  tenantType: constants.TenantType,
): Promise<void> {
  logger.info(run.config.action.name, { text: 'REINDEXING INDICES' });

  await run.tenantPartition(consortiumName, tenantType, async (tenantName) => {
    await run.config.searchSvc.reindexIndices(
      tenantName,
      run.config.action.keycloakAccessToken,
    );
  });
}
