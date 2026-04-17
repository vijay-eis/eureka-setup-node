import { Run } from './run';
import * as constants from '../constants';
import logger from '../logger';

export async function deployManagement(run: Run): Promise<void> {
  logger.info(run.config.action.name, { text: 'DEPLOYING MANAGEMENT MODULES' });
  // Management modules are typically: mgr-applications, mgr-tenants, mgr-tenant-entitlements
  const managementModules = Object.keys(run.config.action.configBackendModules).filter((m) =>
    m.startsWith(constants.MANAGEMENT_MODULE_PATTERN),
  );

  for (const moduleName of managementModules) {
    const props = run.config.services.moduleEnv.getBackendModuleProperties(moduleName);
    if (!props || !props.deployModule) continue;

    const ports = await run.config.action.getPreReservedPortSet(1);
    const backendModule = run.config.services.moduleProps.buildBackendModule(props, ports);
    const modules = await run.config.registrySvc.getModules(false);
    run.config.registrySvc.extractModuleMetadata(modules);

    const module = [...modules.folioModules, ...modules.eurekaModules].find(
      (m) => m.metadata.name === moduleName,
    );

    if (module) {
      const containers = {
        modules,
        backendModules: { [moduleName]: backendModule },
        isManagement: true,
      };
      await run.config.moduleSvc.deployModule(containers, module, backendModule);
    }
  }

  await sleep(constants.DEPLOY_MANAGEMENT_WAIT);
}

export async function undeployManagement(run: Run): Promise<void> {
  logger.info(run.config.action.name, { text: 'UNDEPLOYING MANAGEMENT MODULES' });
  const docker = run.config.dockerClient.create();
  const pattern = constants.MANAGEMENT_CONTAINER_PATTERN;
  const containers = await run.config.dockerClient.listContainers(docker, pattern);
  for (const container of containers) {
    const name = container.Names[0].replace(/^\//, '');
    await run.config.dockerClient.undeployContainer(docker, name);
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
