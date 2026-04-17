import { Run } from './run';
import * as constants from '../constants';
import * as errors from '../errors';
import logger from '../logger';

// ==================== getVaultRootToken ====================

export async function getVaultRootToken(run: Run): Promise<string> {
  logger.info(run.config.action.name, { text: 'GETTING VAULT ROOT TOKEN' });
  await run.setVaultRootTokenIntoContext();
  return run.config.action.vaultRootToken;
}

// ==================== getKeycloakAccessToken ====================

export async function getKeycloakAccessToken(run: Run): Promise<string> {
  logger.info(run.config.action.name, { text: 'GETTING KEYCLOAK ACCESS TOKEN' });
  const tokenType = run.config.action.param.tokenType || constants.DEFAULT_TOKEN;
  const tenant = run.config.action.param.tenant;

  if (!tenant) throw errors.requiredParameterMissing('tenant');

  const token = await run.config.keycloakSvc.getAccessToken(tenant, tokenType);
  run.config.action.keycloakAccessToken = token;
  return token;
}

// ==================== getEdgeApiKey ====================

export async function getEdgeApiKey(run: Run): Promise<string> {
  logger.info(run.config.action.name, { text: 'GETTING EDGE API KEY' });
  const length = run.config.action.param.length || 32;
  const { generateRandomCode } = await import('../helpers');
  return generateRandomCode(length);
}

// ==================== listModules ====================

export async function listModules(run: Run): Promise<void> {
  logger.info(run.config.action.name, { text: 'LISTING MODULES' });
  const modules = await run.config.registrySvc.getModules(false);
  run.config.registrySvc.extractModuleMetadata(modules);

  const allModules = [...modules.folioModules, ...modules.eurekaModules];
  console.log('\nDeployed modules:');
  for (const m of allModules) {
    const bm = run.config.action.configBackendModules[m.metadata.name] as Record<string, unknown> | undefined;
    const deployModule = bm?.['deploy-module'] !== false;
    if (deployModule) {
      console.log(`  ${m.id} (${m.metadata.name}:${m.metadata.version})`);
    }
  }
}

// ==================== listModuleVersions ====================

export async function listModuleVersions(run: Run): Promise<void> {
  logger.info(run.config.action.name, { text: 'LISTING MODULE VERSIONS' });
  const moduleName = run.config.action.param.moduleName;
  if (!moduleName) throw errors.requiredParameterMissing('moduleName');
  console.log(`Versions for ${moduleName}: (registry lookup not yet implemented)`);
}

// ==================== listSystem ====================

export async function listSystem(run: Run): Promise<void> {
  logger.info(run.config.action.name, { text: 'LISTING SYSTEM CONTAINERS' });
  const docker = run.config.dockerClient.create();
  const containers = await run.config.dockerClient.listContainers(docker, constants.ALL_CONTAINER_PATTERN);

  console.log('\nSystem containers:');
  for (const c of containers) {
    const name = c.Names[0].replace(/^\//, '');
    console.log(`  ${name} [${c.State}] - ${c.Image}`);
  }
}

// ==================== checkPorts ====================

export async function checkPorts(run: Run): Promise<void> {
  logger.info(run.config.action.name, { text: 'CHECKING PORTS' });
  const modules = await run.config.registrySvc.getModules(false);
  run.config.registrySvc.extractModuleMetadata(modules);

  const { isPortAvailable } = await import('../helpers');
  const portStart = run.config.action.configApplicationPortStart;
  const portEnd = run.config.action.configApplicationPortEnd;

  console.log(`\nChecking ports ${portStart}-${portEnd}:`);
  for (let port = portStart; port <= Math.min(portEnd, portStart + 20); port++) {
    const available = await isPortAvailable(port);
    console.log(`  ${port}: ${available ? 'available' : 'in use'}`);
  }
}

// ==================== interceptModule ====================

export async function interceptModule(run: Run): Promise<void> {
  const moduleName = run.config.action.param.moduleName;
  const moduleURL = run.config.action.param.moduleURL;
  const sidecarURL = run.config.action.param.sidecarURL;

  if (!moduleName) throw errors.requiredParameterMissing('moduleName');
  if (!moduleURL) throw errors.requiredParameterMissing('moduleUrl');

  logger.info(run.config.action.name, { text: `INTERCEPTING MODULE: ${moduleName}` });
  await run.setVaultRootTokenIntoContext();
  await run.setKeycloakMasterAccessTokenIntoContext(constants.CLIENT_CREDENTIALS);

  await run.config.interceptModuleSvc.interceptModule(moduleName, moduleURL, sidecarURL);
}

// ==================== upgradeModule ====================

export async function upgradeModule(run: Run): Promise<void> {
  const moduleName = run.config.action.param.moduleName;
  const modulePath = run.config.action.param.modulePath;

  if (!moduleName) throw errors.requiredParameterMissing('moduleName');
  if (!modulePath) throw errors.requiredParameterMissing('modulePath');

  logger.info(run.config.action.name, { text: `UPGRADING MODULE: ${moduleName}` });
  await run.setVaultRootTokenIntoContext();
  await run.setKeycloakMasterAccessTokenIntoContext(constants.CLIENT_CREDENTIALS);

  await run.config.upgradeModuleSvc.upgradeModule(moduleName, modulePath);
}

// ==================== deployModule / undeployModule ====================

export async function deployModule(run: Run): Promise<void> {
  const moduleName = run.config.action.param.moduleName;
  if (!moduleName) throw errors.requiredParameterMissing('moduleName');

  logger.info(run.config.action.name, { text: `DEPLOYING MODULE: ${moduleName}` });

  const props = run.config.services.moduleEnv.getBackendModuleProperties(moduleName);
  if (!props) throw new Error(`Module not found in config: ${moduleName}`);

  const ports = await run.config.action.getPreReservedPortSet(props.deploySidecar ? 3 : 1);
  const backendModule = run.config.services.moduleProps.buildBackendModule(props, ports);
  const modules = await run.config.registrySvc.getModules(false);
  run.config.registrySvc.extractModuleMetadata(modules);

  const module = [...modules.folioModules, ...modules.eurekaModules].find(
    (m) => m.metadata.name === moduleName,
  );

  if (!module) throw new Error(`Module not found in registry: ${moduleName}`);

  const containers = {
    modules,
    backendModules: { [moduleName]: backendModule },
    isManagement: false,
  };

  await run.config.moduleSvc.deployModule(containers, module, backendModule);
}

export async function undeployModule(run: Run): Promise<void> {
  const moduleName = run.config.action.param.moduleName;
  if (!moduleName) throw errors.requiredParameterMissing('moduleName');

  logger.info(run.config.action.name, { text: `UNDEPLOYING MODULE: ${moduleName}` });
  await run.config.moduleSvc.undeployModule(moduleName);
}

// ==================== updateModuleDiscovery ====================

export async function updateModuleDiscovery(run: Run): Promise<void> {
  const moduleName = run.config.action.param.moduleName;
  if (!moduleName) throw errors.requiredParameterMissing('moduleName');

  logger.info(run.config.action.name, { text: `UPDATING MODULE DISCOVERY: ${moduleName}` });
  await run.setVaultRootTokenIntoContext();
  await run.setKeycloakMasterAccessTokenIntoContext(constants.CLIENT_CREDENTIALS);

  const moduleURL = `http://${moduleName}:${constants.PRIVATE_SERVER_PORT}`;
  await run.config.managementSvc.updateModuleDiscovery(
    moduleName,
    run.config.action.configApplicationVersion,
    moduleURL,
    run.config.action.keycloakMasterAccessToken,
  );
}

// ==================== buildSystem ====================

export async function buildSystem(run: Run): Promise<void> {
  logger.info(run.config.action.name, { text: 'BUILDING SYSTEM IMAGES' });
  // Builds system component images locally
  const miscDir = require('path').join(process.env.HOME || '', constants.CONFIG_DIR, 'misc');
  await run.config.execSvc.execFromDir('docker', ['compose', '-f', 'docker-compose.yaml', 'build'], miscDir);
}

// ==================== buildAndPushUi ====================

export async function buildAndPushUI(run: Run): Promise<void> {
  const namespace = run.config.action.param.namespace;
  if (!namespace) throw errors.requiredParameterMissing('namespace');
  await run.config.uiSvc.buildAndPushUI(namespace);
}

// ==================== createPortProxy ====================

export async function createPortProxy(run: Run): Promise<void> {
  logger.info(run.config.action.name, { text: 'CREATING PORT PROXY (Windows only)' });
  console.log('Port proxy creation is Windows-specific. Use netsh portproxy on Windows.');
}
