import { Run } from './run';
import { deploySystem, undeploySystem } from './deploySystem';
import { deployManagement, undeployManagement } from './deployManagement';
import { deployModules, undeployModules } from './deployModules';
import { createTenants, removeTenants } from './createTenants';
import { createTenantEntitlements, removeTenantEntitlements } from './createTenantEntitlements';
import { createRoles } from './createRoles';
import { createUsers } from './createUsers';
import { attachCapabilitySets, detachCapabilitySets } from './attachCapabilitySets';
import { createConsortium } from './createConsortiums';
import { deployUI, undeployUI } from './deployUi';
import { updateKeycloakPublicClients } from './updateKeycloakPublicClients';
import { reindexIndices } from './reindexIndices';
import { deployAdditionalSystem, undeployAdditionalSystem } from './deployAdditionalSystem';
import * as constants from '../constants';
import logger from '../logger';

export async function deployApplication(run: Run): Promise<void> {
  await deploySystem(run);
  await run.pingKongStatus();
  await deployManagement(run);
  await deployModules(run);
  await createTenants(run);
  await run.consortiumPartition(async (consortiumName, tenantType) => {
    await createTenantEntitlements(run, consortiumName, tenantType);
    await createRoles(run, consortiumName, tenantType);
    await createUsers(run, consortiumName, tenantType);
    await attachCapabilitySets(run, consortiumName, tenantType, constants.DEPLOY_APPLICATION_PARTITION_WAIT);
    if (consortiumName !== constants.NONE_CONSORTIUM) {
      await sleep(constants.DEPLOY_APPLICATION_PARTITION_WAIT);
    }
  });
  await createConsortium(run);
  await run.consortiumPartition(async (consortiumName, tenantType) => {
    await deployUI(run, consortiumName, tenantType);
    await updateKeycloakPublicClients(run, consortiumName, tenantType);
    const { isModuleEnabled } = await import('../helpers');
    if (isModuleEnabled(constants.MOD_SEARCH_MODULE, run.config.action.configBackendModules)) {
      await reindexIndices(run, consortiumName, tenantType);
    }
  });
}

export async function undeployApplication(run: Run): Promise<void> {
  await undeployModules(run);
  await undeployManagement(run);
  await undeploySystem(run);
}

export async function deployApplicationWithCleanup(run: Run): Promise<void> {
  if (run.config.action.isChildApp()) {
    await undeployChildApplication(run);
    await deployChildApplication(run);
    return;
  }
  await undeployApplication(run);
  await deployApplication(run);
}

export async function deployApplicationWithoutCleanup(run: Run): Promise<void> {
  if (run.config.action.isChildApp()) {
    await deployChildApplication(run);
    return;
  }
  await deployApplication(run);
}

export async function deployChildApplication(run: Run): Promise<void> {
  await deployAdditionalSystem(run);
  await deployModules(run);
  await run.consortiumPartition(async (consortiumName, tenantType) => {
    await createTenantEntitlements(run, consortiumName, tenantType);
    await detachCapabilitySets(run, consortiumName, tenantType);
    await attachCapabilitySets(run, consortiumName, tenantType, 0);
  });
}

export async function undeployChildApplication(run: Run): Promise<void> {
  await undeployAdditionalSystem(run);
  await undeployModules(run);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
