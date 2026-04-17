import { Action } from '../../action';
import { HTTPClientRunner } from '../../clients/http';
import { DockerClientRunner } from '../../clients/docker';
import { RegistryProcessor } from '../registry';
import {
  BackendModule,
  BackendModuleProperties,
  ProxyModule,
  Containers,
  ProxyModulesByRegistry,
} from '../../models';
import * as constants from '../../constants';
import * as fields from '../../fields';
import * as errors from '../../errors';
import {
  createPortBindings,
  createExposedPorts,
  createResources,
  getSidecarName,
  getString,
  getBool,
  getInt,
  getIntPtr,
  getBoolPtr,
  getMap,
  getStringSlice,
} from '../../helpers';
import logger from '../../logger';

export interface ModuleProcessor {
  getBackendModule(containers: Containers, moduleName: string): { backendModule: BackendModule | null; module: ProxyModule | null };
  checkModuleReadiness(moduleName: string, port: number): Promise<void>;
  deployModule(containers: Containers, module: ProxyModule, backendModule: BackendModule): Promise<void>;
  undeployModule(moduleName: string): Promise<void>;
  deployModuleSidecar(containers: Containers, module: ProxyModule, backendModule: BackendModule, sidecarImage: string): Promise<void>;
  getModuleEnv(containers: Containers, module: ProxyModule, backendModule: BackendModule): string[];
  getSidecarEnv(containers: Containers, module: ProxyModule, backendModule: BackendModule, moduleURL: string, sidecarURL: string): string[];
}

export class ModuleService implements ModuleProcessor {
  constructor(
    private readonly action: Action,
    private readonly httpClient: HTTPClientRunner,
    private readonly dockerClient: DockerClientRunner,
    private readonly registrySvc: RegistryProcessor,
  ) {}

  getBackendModule(
    containers: Containers,
    moduleName: string,
  ): { backendModule: BackendModule | null; module: ProxyModule | null } {
    const allModules = [
      ...containers.modules.folioModules,
      ...containers.modules.eurekaModules,
    ];

    for (const module of allModules) {
      const backendModule = containers.backendModules[module.metadata.name];
      if (!backendModule || !backendModule.deployModule) continue;
      if (module.metadata.name === moduleName) {
        return { backendModule, module };
      }
    }
    return { backendModule: null, module: null };
  }

  async checkModuleReadiness(moduleName: string, port: number): Promise<void> {
    const url = `${this.action.getRequestURL(String(port), '')}/admin/health`;

    for (let i = 0; i < constants.MODULE_READINESS_MAX_RETRIES; i++) {
      try {
        const statusCode = await this.httpClient.ping(url);
        if (statusCode === 200) {
          logger.info(this.action.name, { text: `Module ready: ${moduleName}` });
          return;
        }
      } catch (_) {
        // not ready yet
      }
      logger.debug(this.action.name, { text: `Waiting for module: ${moduleName}` });
      await sleep(constants.MODULE_READINESS_WAIT);
    }
    throw errors.moduleNotReady(moduleName);
  }

  async deployModule(
    containers: Containers,
    module: ProxyModule,
    backendModule: BackendModule,
  ): Promise<void> {
    const containerName = `eureka-${this.action.configProfileName}-${module.metadata.name}`;
    const namespace = this.registrySvc.getNamespace(backendModule.moduleVersion || '');
    const imageVersion = backendModule.moduleVersion || module.metadata.version || 'latest';
    const image = `${namespace}/${module.metadata.name}:${imageVersion}`;
    const docker = this.dockerClient.create();

    logger.info(this.action.name, { text: `Deploying module: ${containerName}` });

    const env = this.getModuleEnv(containers, module, backendModule);

    await this.dockerClient.deployContainer(docker, {
      name: containerName,
      config: {
        image,
        hostname: module.metadata.name,
        env,
        exposedPorts: backendModule.moduleExposedPorts,
      },
      hostConfig: {
        binds: backendModule.moduleVolumes,
        portBindings: backendModule.modulePortBindings,
        networkMode: constants.NETWORK_ID,
        resources: backendModule.moduleResources,
        restartPolicy: { name: 'always' },
        extraHosts: [`host.docker.internal:host-gateway`],
      },
      networkConfig: {
        endpointsConfig: {
          [constants.NETWORK_ID]: { aliases: [module.metadata.name, constants.NETWORK_ALIAS] },
        },
      },
      pullImage: true,
    });
  }

  async undeployModule(moduleName: string): Promise<void> {
    const pattern = constants.SINGLE_MODULE_OR_SIDECAR_CONTAINER_PATTERN(
      this.action.configProfileName,
      moduleName,
    );
    const docker = this.dockerClient.create();
    const containers = await this.dockerClient.listContainers(docker, pattern);
    for (const container of containers) {
      const name = container.Names[0].replace(/^\//, '');
      logger.info(this.action.name, { text: `Undeploying container: ${name}` });
      await this.dockerClient.undeployContainer(docker, name);
    }
  }

  async deployModuleSidecar(
    containers: Containers,
    module: ProxyModule,
    backendModule: BackendModule,
    sidecarImage: string,
  ): Promise<void> {
    const sidecarName = getSidecarName(module.metadata.name);
    const containerName = `eureka-${this.action.configProfileName}-${sidecarName}`;
    const docker = this.dockerClient.create();

    const moduleURL = `http://${module.metadata.name}:${constants.PRIVATE_SERVER_PORT}`;
    const sidecarURL = `http://${sidecarName}:${constants.PRIVATE_SERVER_PORT}`;
    const env = this.getSidecarEnv(containers, module, backendModule, moduleURL, sidecarURL);

    logger.info(this.action.name, { text: `Deploying sidecar: ${containerName}` });

    await this.dockerClient.deployContainer(docker, {
      name: containerName,
      config: {
        image: sidecarImage,
        hostname: sidecarName,
        env,
        exposedPorts: backendModule.sidecarExposedPorts,
      },
      hostConfig: {
        portBindings: backendModule.sidecarPortBindings,
        networkMode: constants.NETWORK_ID,
        resources: createResources(false, {}),
        restartPolicy: { name: 'always' },
        extraHosts: ['host.docker.internal:host-gateway'],
      },
      networkConfig: {
        endpointsConfig: {
          [constants.NETWORK_ID]: { aliases: [sidecarName, constants.NETWORK_ALIAS] },
        },
      },
      pullImage: true,
    });
  }

  getModuleEnv(
    containers: Containers,
    module: ProxyModule,
    backendModule: BackendModule,
  ): string[] {
    const env: string[] = [];

    // Global env
    for (const [k, v] of Object.entries(this.action.configGlobalEnv)) {
      env.push(`${k.toUpperCase()}=${v}`);
    }

    // Module-specific env
    const moduleEnv = backendModule.moduleEnv || {};
    for (const [k, v] of Object.entries(moduleEnv)) {
      env.push(`${k.toUpperCase()}=${v}`);
    }

    // Add standard env vars
    env.push(`ENV=${this.action.configEnvFolio}`);
    env.push(`OKAPI_URL=${constants.KEYCLOAK_HTTP}`);
    env.push(`OKAPI_SERVICE_URL=http://${module.metadata.name}:${constants.PRIVATE_SERVER_PORT}`);
    env.push(`JAVA_TOOL_OPTIONS=-agentlib:jdwp=transport=dt_socket,server=y,suspend=n,address=*:5005`);

    if (backendModule.useVault) {
      env.push(`SECRET_STORE_TYPE=VAULT`);
      env.push(`SECRET_STORE_VAULT_TOKEN=${this.action.vaultRootToken}`);
      env.push(`SECRET_STORE_VAULT_ADDRESS=${constants.VAULT_HTTP}`);
    }

    return env;
  }

  getSidecarEnv(
    containers: Containers,
    module: ProxyModule,
    backendModule: BackendModule,
    moduleURL: string,
    sidecarURL: string,
  ): string[] {
    const env: string[] = [];

    env.push(`ENV=${this.action.configEnvFolio}`);
    env.push(`MODULE_URL=${moduleURL}`);
    env.push(`MODULE_PORT=${constants.PRIVATE_SERVER_PORT}`);
    env.push(`OKAPI_URL=${constants.KEYCLOAK_HTTP}`);
    env.push(`SIDECAR_URL=${sidecarURL}`);
    env.push(`AM_CLIENT_URL=http://mgr-applications:${constants.PRIVATE_SERVER_PORT}`);
    env.push(`TE_CLIENT_URL=http://mgr-tenant-entitlements:${constants.PRIVATE_SERVER_PORT}`);
    env.push(`KC_URL=${constants.KEYCLOAK_HTTP}`);
    env.push(`KC_SERVICE_CLIENT_ID=${module.metadata.name}`);
    env.push(`JAVA_TOOL_OPTIONS=-agentlib:jdwp=transport=dt_socket,server=y,suspend=n,address=*:5005`);

    if (backendModule.useVault) {
      env.push(`SECRET_STORE_TYPE=VAULT`);
      env.push(`SECRET_STORE_VAULT_TOKEN=${this.action.vaultRootToken}`);
      env.push(`SECRET_STORE_VAULT_ADDRESS=${constants.VAULT_HTTP}`);
    }

    const sidecarEnv = backendModule.sidecarEnv || {};
    for (const [k, v] of Object.entries(sidecarEnv)) {
      env.push(`${k.toUpperCase()}=${v}`);
    }

    return env;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
