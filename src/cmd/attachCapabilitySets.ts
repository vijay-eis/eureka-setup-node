import { Run } from './run';
import * as constants from '../constants';
import logger from '../logger';

export async function attachCapabilitySets(
  run: Run,
  consortiumName: string,
  tenantType: constants.TenantType,
  waitMs: number,
): Promise<void> {
  logger.info(run.config.action.name, { text: 'ATTACHING CAPABILITY SETS' });

  if (!run.config.action.param.skipCapabilitySets) {
    const consumerGroup = `folio-${constants.CONSUMER_GROUP_SUFFIX}`;
    await run.config.kafkaSvc.waitForConsumerGroupReady(consumerGroup);
  }

  await run.tenantPartition(consortiumName, tenantType, async (tenantName) => {
    const roles = await run.config.keycloakSvc.getRolesWithCapabilitySets(
      tenantName,
      run.config.action.keycloakAccessToken,
    );

    for (const { role, capabilitySets } of roles) {
      if (capabilitySets.length === 0) continue;
      const capabilitySetIds = capabilitySets.map((cs) => cs.id);
      await run.config.keycloakSvc.attachCapabilitySetsToRole(
        tenantName,
        run.config.action.keycloakAccessToken,
        role.id,
        capabilitySetIds,
      );
    }
  });

  if (waitMs > 0) await sleep(waitMs);
}

export async function detachCapabilitySets(
  run: Run,
  consortiumName: string,
  tenantType: constants.TenantType,
): Promise<void> {
  logger.info(run.config.action.name, { text: 'DETACHING CAPABILITY SETS' });
  // Implementation depends on keycloak API
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
