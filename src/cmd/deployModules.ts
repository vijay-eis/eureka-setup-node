import { Run } from './run';
import { Containers, ProxyModulesByRegistry } from '../models';
import * as constants from '../constants';
import logger from '../logger';

export async function deployModules(run: Run): Promise<void> {
  logger.info(run.config.action.name, { text: 'DEPLOYING MODULES' });

  const modules = await run.config.registrySvc.getModules(true);
  run.config.registrySvc.extractModuleMetadata(modules);

  const backendModules: Record<string, import('../models').BackendModule> = {};
  const allModuleList = [...modules.folioModules, ...modules.eurekaModules];

  for (const module of allModuleList) {
    const props = run.config.services.moduleEnv.getBackendModuleProperties(module.metadata.name);
    if (!props || !props.deployModule) continue;

    const ports = await run.config.action.getPreReservedPortSet(props.deploySidecar ? 3 : 1);
    const backendModule = run.config.services.moduleProps.buildBackendModule(props, ports);
    backendModules[module.metadata.name] = backendModule;
  }

  const containers: Containers = {
    modules,
    backendModules,
    isManagement: false,
  };

  const moduleReadiness: Record<string, number> = {};

  for (const module of allModuleList) {
    const backendModule = backendModules[module.metadata.name];
    if (!backendModule || !backendModule.deployModule) continue;

    await run.config.moduleSvc.deployModule(containers, module, backendModule);
    moduleReadiness[module.metadata.name] = backendModule.moduleExposedServerPort;

    if (backendModule.deploySidecar) {
      const sidecarImageResult = await getSidecarImage(run, modules.eurekaModules);
      if (sidecarImageResult) {
        await run.config.moduleSvc.deployModuleSidecar(
          containers,
          module,
          backendModule,
          sidecarImageResult,
        );
      }
    }
  }

  await sleep(constants.DEPLOY_MODULES_WAIT);
  await run.checkDeployedModuleReadiness(constants.MODULE, moduleReadiness);
}

export async function undeployModules(run: Run): Promise<void> {
  logger.info(run.config.action.name, { text: 'UNDEPLOYING MODULES' });
  const docker = run.config.dockerClient.create();
  const pattern = constants.MODULE_CONTAINER_PATTERN(run.config.action.configProfileName);
  const containers = await run.config.dockerClient.listContainers(docker, pattern);
  for (const container of containers) {
    const name = container.Names[0].replace(/^\//, '');
    await run.config.dockerClient.undeployContainer(docker, name);
  }
}

async function getSidecarImage(
  run: Run,
  eurekaModules: import('../models').ProxyModule[],
): Promise<string | null> {
  try {
    const configSidecarVersion = run.config.action.configSidecarModule['version'] as string | undefined;
    if (!configSidecarVersion) return null;

    const image = run.config.action.configSidecarModule['image'] as string;
    if (!image) return null;

    const namespace = run.config.registrySvc.getNamespace(configSidecarVersion);
    const customNamespace = run.config.action.configSidecarModule['custom-namespace'] as boolean | undefined;

    if (customNamespace) return `${image}:${configSidecarVersion}`;
    return `${namespace}/${image}:${configSidecarVersion}`;
  } catch (_) {
    return null;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
