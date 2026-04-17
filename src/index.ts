#!/usr/bin/env node

import { Command } from 'commander';
import { createLogger } from './logger';
import { loadConfig, overwriteConfigFiles } from './config';
import { Param, defaultParam, getGatewayURLTemplate, Action } from './action';
import { createRunConfig } from './runconfig';
import { Run } from './cmd/run';
import * as constants from './constants';
import * as actionNames from './action';
import {
  deployApplication,
  deployApplicationWithCleanup,
  deployApplicationWithoutCleanup,
  undeployApplication,
} from './cmd/deployApplication';
import { deploySystem, undeploySystem } from './cmd/deploySystem';
import { deployManagement, undeployManagement } from './cmd/deployManagement';
import { deployModules, undeployModules } from './cmd/deployModules';
import { deployAdditionalSystem, undeployAdditionalSystem } from './cmd/deployAdditionalSystem';
import { createTenants, removeTenants, purgeTenants } from './cmd/createTenants';
import {
  createTenantEntitlements,
  removeTenantEntitlements,
} from './cmd/createTenantEntitlements';
import { createRoles, removeRoles } from './cmd/createRoles';
import { createUsers, removeUsers } from './cmd/createUsers';
import { attachCapabilitySets, detachCapabilitySets } from './cmd/attachCapabilitySets';
import { createConsortium } from './cmd/createConsortiums';
import { deployUI, undeployUI } from './cmd/deployUi';
import { updateKeycloakPublicClients } from './cmd/updateKeycloakPublicClients';
import { reindexIndices } from './cmd/reindexIndices';
import {
  getVaultRootToken,
  getKeycloakAccessToken,
  getEdgeApiKey,
  listModules,
  listModuleVersions,
  listSystem,
  checkPorts,
  interceptModule,
  upgradeModule,
  deployModule,
  undeployModule,
  updateModuleDiscovery,
  buildSystem,
  buildAndPushUI,
  createPortProxy,
} from './cmd/miscCommands';

const VERSION = '1.0.0';
const COMMIT = process.env.GIT_COMMIT || 'unknown';
const BUILD_DATE = process.env.BUILD_DATE || new Date().toISOString();

const params: Param = defaultParam();

const program = new Command();

program
  .name('eureka-cli')
  .description('Eureka CLI orchestrates the deployment of a local Eureka-based development environment.')
  .version(`${VERSION} (commit: ${COMMIT}, built: ${BUILD_DATE})`);

// Global options
program
  .option('-p, --profile <profile>', `Use a specific profile, options: ${constants.getProfiles().join(', ')}`, constants.getDefaultProfile())
  .option('-c, --configFile <configFile>', 'Use a specific config file')
  .option('-o, --overwriteFiles', 'Overwrite files in .eureka home directory', false)
  .option('-d, --enableDebug', 'Enable debug', false);

program.hook('preAction', (thisCommand) => {
  const opts = program.opts();
  params.profile = opts.profile || constants.getDefaultProfile();
  params.configFile = opts.configFile || '';
  params.overwriteFiles = opts.overwriteFiles || false;
  params.enableDebug = opts.enableDebug || false;

  createLogger(params.enableDebug, params.profile);

  if (params.overwriteFiles) {
    overwriteConfigFiles(params.profile);
  }

  loadConfig(params.profile, params.configFile || undefined);
});

async function withRun(
  name: string,
  fn: (run: Run) => Promise<void>,
): Promise<void> {
  const config = (await import('./config')).getConfig();
  const gatewayURLTemplate = await getGatewayURLTemplate(name);
  const action = new Action(name, gatewayURLTemplate, params, config);
  const runConfig = createRunConfig(action);
  const run = new Run(runConfig);
  await fn(run);
}

// ==================== deployApplication ====================

program
  .command('deployApplication')
  .alias('deploy')
  .description('Deploy platform application.')
  .option('-b, --buildImages', 'Build Docker images', false)
  .option('-u, --updateCloned', 'Update Git cloned projects', false)
  .option('-q, --onlyRequired', 'Use only required system containers', false)
  .option('--cleanup', 'Perform a cleanup operation', false)
  .option('--skipRegistry', 'Skip retrieving module registry versions', false)
  .action(async (options) => {
    params.buildImages = options.buildImages;
    params.updateCloned = options.updateCloned;
    params.onlyRequired = options.onlyRequired;
    params.cleanup = options.cleanup;
    params.skipRegistry = options.skipRegistry;
    await withRun(actionNames.DEPLOY_APPLICATION, (run) =>
      options.cleanup
        ? deployApplicationWithCleanup(run)
        : deployApplicationWithoutCleanup(run),
    );
  });

// ==================== undeployApplication ====================

program
  .command('undeployApplication')
  .alias('undeploy')
  .description('Undeploy platform application.')
  .action(async () => {
    await withRun(actionNames.UNDEPLOY_APPLICATION, undeployApplication);
  });

// ==================== deploySystem ====================

program
  .command('deploySystem')
  .description('Deploy system containers.')
  .option('-q, --onlyRequired', 'Use only required system containers', false)
  .action(async (options) => {
    params.onlyRequired = options.onlyRequired;
    await withRun(actionNames.DEPLOY_SYSTEM, deploySystem);
  });

// ==================== undeploySystem ====================

program
  .command('undeploySystem')
  .description('Undeploy system containers.')
  .action(async () => {
    await withRun(actionNames.UNDEPLOY_SYSTEM, undeploySystem);
  });

// ==================== deployManagement ====================

program
  .command('deployManagement')
  .description('Deploy management modules.')
  .action(async () => {
    await withRun(actionNames.DEPLOY_MANAGEMENT, deployManagement);
  });

// ==================== undeployManagement ====================

program
  .command('undeployManagement')
  .description('Undeploy management modules.')
  .action(async () => {
    await withRun(actionNames.UNDEPLOY_MANAGEMENT, undeployManagement);
  });

// ==================== deployModules ====================

program
  .command('deployModules')
  .description('Deploy backend modules.')
  .option('--skipRegistry', 'Skip retrieving module registry versions', false)
  .action(async (options) => {
    params.skipRegistry = options.skipRegistry;
    await withRun(actionNames.DEPLOY_MODULES, deployModules);
  });

// ==================== undeployModules ====================

program
  .command('undeployModules')
  .description('Undeploy backend modules.')
  .action(async () => {
    await withRun(actionNames.UNDEPLOY_MODULES, undeployModules);
  });

// ==================== deployModule ====================

program
  .command('deployModule')
  .description('Deploy a single backend module.')
  .option('-n, --moduleName <moduleName>', 'Module name')
  .option('--moduleVersion <moduleVersion>', 'Module version')
  .action(async (options) => {
    params.moduleName = options.moduleName;
    params.moduleVersion = options.moduleVersion;
    await withRun(actionNames.DEPLOY_MODULE, deployModule);
  });

// ==================== undeployModule ====================

program
  .command('undeployModule')
  .description('Undeploy a single backend module.')
  .option('-n, --moduleName <moduleName>', 'Module name')
  .action(async (options) => {
    params.moduleName = options.moduleName;
    await withRun(actionNames.UNDEPLOY_MODULE, undeployModule);
  });

// ==================== deployAdditionalSystem ====================

program
  .command('deployAdditionalSystem')
  .description('Deploy additional system containers.')
  .action(async () => {
    await withRun(actionNames.DEPLOY_ADDITIONAL_SYSTEM, deployAdditionalSystem);
  });

// ==================== undeployAdditionalSystem ====================

program
  .command('undeployAdditionalSystem')
  .description('Undeploy additional system containers.')
  .action(async () => {
    await withRun(actionNames.UNDEPLOY_ADDITIONAL_SYSTEM, undeployAdditionalSystem);
  });

// ==================== createTenants ====================

program
  .command('createTenants')
  .description('Create tenants.')
  .action(async () => {
    await withRun(actionNames.CREATE_TENANTS, createTenants);
  });

// ==================== removeTenants ====================

program
  .command('removeTenants')
  .description('Remove tenants.')
  .action(async () => {
    await withRun(actionNames.REMOVE_TENANTS, removeTenants);
  });

// ==================== purgeTenants ====================

program
  .command('purgeTenants')
  .description('Purge tenants.')
  .action(async () => {
    await withRun(actionNames.PURGE_TENANTS, purgeTenants);
  });

// ==================== createTenantEntitlements ====================

program
  .command('createTenantEntitlements')
  .description('Create tenant entitlements.')
  .action(async () => {
    await withRun(actionNames.CREATE_TENANT_ENTITLEMENTS, async (run) => {
      await run.consortiumPartition((consortiumName, tenantType) =>
        createTenantEntitlements(run, consortiumName, tenantType),
      );
    });
  });

// ==================== removeTenantEntitlements ====================

program
  .command('removeTenantEntitlements')
  .description('Remove tenant entitlements.')
  .action(async () => {
    await withRun(actionNames.REMOVE_TENANT_ENTITLEMENTS, async (run) => {
      await run.consortiumPartition((consortiumName, tenantType) =>
        removeTenantEntitlements(run, consortiumName, tenantType),
      );
    });
  });

// ==================== createRoles ====================

program
  .command('createRoles')
  .description('Create roles.')
  .action(async () => {
    await withRun(actionNames.CREATE_ROLES, async (run) => {
      await run.consortiumPartition((consortiumName, tenantType) =>
        createRoles(run, consortiumName, tenantType),
      );
    });
  });

// ==================== removeRoles ====================

program
  .command('removeRoles')
  .description('Remove roles.')
  .action(async () => {
    await withRun(actionNames.REMOVE_ROLES, async (run) => {
      await run.consortiumPartition((consortiumName, tenantType) =>
        removeRoles(run, consortiumName, tenantType),
      );
    });
  });

// ==================== createUsers ====================

program
  .command('createUsers')
  .description('Create users.')
  .action(async () => {
    await withRun(actionNames.CREATE_USERS, async (run) => {
      await run.consortiumPartition((consortiumName, tenantType) =>
        createUsers(run, consortiumName, tenantType),
      );
    });
  });

// ==================== removeUsers ====================

program
  .command('removeUsers')
  .description('Remove users.')
  .action(async () => {
    await withRun(actionNames.REMOVE_USERS, async (run) => {
      await run.consortiumPartition((consortiumName, tenantType) =>
        removeUsers(run, consortiumName, tenantType),
      );
    });
  });

// ==================== attachCapabilitySets ====================

program
  .command('attachCapabilitySets')
  .description('Attach capability sets to roles.')
  .option('--skipCapabilitySets', 'Skip refreshing capability sets', false)
  .action(async (options) => {
    params.skipCapabilitySets = options.skipCapabilitySets;
    await withRun(actionNames.ATTACH_CAPABILITY_SETS, async (run) => {
      await run.consortiumPartition((consortiumName, tenantType) =>
        attachCapabilitySets(run, consortiumName, tenantType, 0),
      );
    });
  });

// ==================== detachCapabilitySets ====================

program
  .command('detachCapabilitySets')
  .description('Detach capability sets from roles.')
  .action(async () => {
    await withRun(actionNames.DETACH_CAPABILITY_SETS, async (run) => {
      await run.consortiumPartition((consortiumName, tenantType) =>
        detachCapabilitySets(run, consortiumName, tenantType),
      );
    });
  });

// ==================== createConsortiums ====================

program
  .command('createConsortiums')
  .description('Create consortiums.')
  .action(async () => {
    await withRun(actionNames.CREATE_CONSORTIUMS, createConsortium);
  });

// ==================== deployUi ====================

program
  .command('deployUi')
  .description('Deploy UI containers.')
  .option('--platformCompleteURL <url>', 'Platform Complete UI url')
  .action(async (options) => {
    params.platformCompleteURL = options.platformCompleteURL;
    await withRun(actionNames.DEPLOY_UI, async (run) => {
      await run.consortiumPartition((consortiumName, tenantType) =>
        deployUI(run, consortiumName, tenantType),
      );
    });
  });

// ==================== undeployUi ====================

program
  .command('undeployUi')
  .description('Undeploy UI containers.')
  .action(async () => {
    await withRun(actionNames.UNDEPLOY_UI, async (run) => {
      await run.consortiumPartition((consortiumName, tenantType) =>
        undeployUI(run, consortiumName, tenantType),
      );
    });
  });

// ==================== updateKeycloakPublicClients ====================

program
  .command('updateKeycloakPublicClients')
  .description('Update Keycloak public clients.')
  .action(async () => {
    await withRun(actionNames.UPDATE_KEYCLOAK_PUBLIC_CLIENTS, async (run) => {
      await run.consortiumPartition((consortiumName, tenantType) =>
        updateKeycloakPublicClients(run, consortiumName, tenantType),
      );
    });
  });

// ==================== reindexIndices ====================

program
  .command('reindexIndices')
  .description('Reindex OpenSearch indices.')
  .action(async () => {
    await withRun(actionNames.REINDEX_INDICES, async (run) => {
      await run.consortiumPartition((consortiumName, tenantType) =>
        reindexIndices(run, consortiumName, tenantType),
      );
    });
  });

// ==================== getVaultRootToken ====================

program
  .command('getVaultRootToken')
  .description('Get the Vault root token.')
  .action(async () => {
    await withRun(actionNames.GET_VAULT_ROOT_TOKEN, async (run) => {
      const token = await getVaultRootToken(run);
      console.log(`Vault Root Token: ${token}`);
    });
  });

// ==================== getKeycloakAccessToken ====================

program
  .command('getKeycloakAccessToken')
  .description('Get a Keycloak access token.')
  .option('-t, --tenant <tenant>', 'Tenant name')
  .option('--tokenType <tokenType>', 'Token type', constants.DEFAULT_TOKEN)
  .action(async (options) => {
    params.tenant = options.tenant;
    params.tokenType = options.tokenType;
    await withRun(actionNames.GET_KEYCLOAK_ACCESS_TOKEN, async (run) => {
      const token = await getKeycloakAccessToken(run);
      console.log(`Access Token: ${token}`);
    });
  });

// ==================== getEdgeApiKey ====================

program
  .command('getEdgeApiKey')
  .description('Generate an Edge API key.')
  .option('-l, --length <length>', 'Key length', '32')
  .action(async (options) => {
    params.length = parseInt(options.length, 10);
    await withRun(actionNames.GET_EDGE_API_KEY, async (run) => {
      const key = await getEdgeApiKey(run);
      console.log(`Edge API Key: ${key}`);
    });
  });

// ==================== listModules ====================

program
  .command('listModules')
  .description('List deployed modules.')
  .action(async () => {
    await withRun(actionNames.LIST_MODULES, listModules);
  });

// ==================== listModuleVersions ====================

program
  .command('listModuleVersions')
  .description('List available module versions.')
  .option('-n, --moduleName <moduleName>', 'Module name')
  .option('-v, --versions <count>', 'Number of versions', '5')
  .action(async (options) => {
    params.moduleName = options.moduleName;
    params.versions = parseInt(options.versions, 10);
    await withRun(actionNames.LIST_MODULE_VERSIONS, listModuleVersions);
  });

// ==================== listSystem ====================

program
  .command('listSystem')
  .description('List system containers.')
  .action(async () => {
    await withRun(actionNames.LIST_SYSTEM, listSystem);
  });

// ==================== checkPorts ====================

program
  .command('checkPorts')
  .description('Check port accessibility.')
  .action(async () => {
    await withRun(actionNames.CHECK_PORTS, checkPorts);
  });

// ==================== interceptModule ====================

program
  .command('interceptModule')
  .description('Intercept a module (route traffic to local IntelliJ).')
  .option('-n, --moduleName <moduleName>', 'Module name')
  .option('-m, --moduleUrl <url>', 'Module URL')
  .option('-s, --sidecarUrl <url>', 'Sidecar URL')
  .option('-r, --restore', 'Restore module & sidecar', false)
  .action(async (options) => {
    params.moduleName = options.moduleName;
    params.moduleURL = options.moduleUrl;
    params.sidecarURL = options.sidecarUrl;
    params.restore = options.restore;
    await withRun(actionNames.INTERCEPT_MODULE, interceptModule);
  });

// ==================== upgradeModule ====================

program
  .command('upgradeModule')
  .description('Upgrade a module (build new version and deploy).')
  .option('-n, --moduleName <moduleName>', 'Module name')
  .option('--modulePath <path>', 'Module path')
  .option('--skipModuleArtifact', 'Skip building module artifact', false)
  .option('--skipModuleImage', 'Skip building module image', false)
  .option('--skipModuleDeployment', 'Skip module deployment', false)
  .option('--skipModuleDiscovery', 'Skip module discovery update', false)
  .action(async (options) => {
    params.moduleName = options.moduleName;
    params.modulePath = options.modulePath;
    params.skipModuleArtifact = options.skipModuleArtifact;
    params.skipModuleImage = options.skipModuleImage;
    params.skipModuleDeployment = options.skipModuleDeployment;
    params.skipModuleDiscovery = options.skipModuleDiscovery;
    await withRun(actionNames.UPGRADE_MODULE, upgradeModule);
  });

// ==================== updateModuleDiscovery ====================

program
  .command('updateModuleDiscovery')
  .description('Update module discovery information.')
  .option('-n, --moduleName <moduleName>', 'Module name')
  .action(async (options) => {
    params.moduleName = options.moduleName;
    await withRun(actionNames.UPDATE_MODULE_DISCOVERY, updateModuleDiscovery);
  });

// ==================== buildSystem ====================

program
  .command('buildSystem')
  .description('Build system Docker images.')
  .action(async () => {
    await withRun(actionNames.BUILD_SYSTEM, buildSystem);
  });

// ==================== buildAndPushUi ====================

program
  .command('buildAndPushUi')
  .description('Build and push the platform-complete UI image.')
  .option('--namespace <namespace>', 'DockerHub namespace')
  .action(async (options) => {
    params.namespace = options.namespace;
    await withRun(actionNames.BUILD_AND_PUSH_UI, buildAndPushUI);
  });

// ==================== createPortProxy ====================

program
  .command('createPortProxy')
  .description('Create a port proxy (Windows debugging).')
  .action(async () => {
    await withRun(actionNames.CREATE_PORT_PROXY, createPortProxy);
  });

// ==================== version ====================

program
  .command('version')
  .description('Show CLI version information.')
  .action(() => {
    console.log(`eureka-cli ${VERSION} (commit: ${COMMIT}, built: ${BUILD_DATE})`);
  });

program.parseAsync(process.argv).catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});
