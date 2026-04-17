import { Action } from '../../action';
import { HTTPClientRunner } from '../../clients/http';
import { AWSService } from '../aws';
import { ProxyModule, ProxyModulesByRegistry } from '../../models';
import * as constants from '../../constants';
import * as errors from '../../errors';
import logger from '../../logger';

export interface RegistryProcessor {
  getNamespace(version: string): string;
  getModules(verbose: boolean): Promise<ProxyModulesByRegistry>;
  extractModuleMetadata(modules: ProxyModulesByRegistry): void;
  getAuthorizationToken(): Promise<string>;
}

export class RegistryService implements RegistryProcessor {
  constructor(
    private readonly action: Action,
    private readonly httpClient: HTTPClientRunner,
    private readonly awsSvc: AWSService,
  ) {}

  getNamespace(version: string): string {
    const ecrNamespace = this.awsSvc.getECRNamespace();
    if (ecrNamespace) return ecrNamespace;
    if (version.includes('SNAPSHOT')) return constants.SNAPSHOT_NAMESPACE;
    return constants.RELEASE_NAMESPACE;
  }

  async getAuthorizationToken(): Promise<string> {
    return this.awsSvc.getAuthorizationToken();
  }

  async getModules(verbose: boolean): Promise<ProxyModulesByRegistry> {
    const appDescriptor = this.action.configApplication;
    const modules: ProxyModulesByRegistry = { folioModules: [], eurekaModules: [] };

    if (!appDescriptor || Object.keys(appDescriptor).length === 0) {
      await this.fetchModulesFromConfig(modules, verbose);
      return modules;
    }

    await this.fetchModulesFromApplication(modules, appDescriptor, verbose);
    return modules;
  }

  private async fetchModulesFromConfig(
    modules: ProxyModulesByRegistry,
    verbose: boolean,
  ): Promise<void> {
    const backendModules = this.action.configBackendModules;
    for (const [moduleName, moduleConfig] of Object.entries(backendModules)) {
      if (!moduleConfig || typeof moduleConfig !== 'object') continue;
      const mc = moduleConfig as Record<string, unknown>;
      const version = mc.version as string | undefined;
      const module: ProxyModule = {
        id: version ? `${moduleName}-${version}` : moduleName,
        metadata: {
          name: moduleName,
          sidecarName: `${moduleName}-sc`,
          version,
        },
      };
      modules.folioModules.push(module);
    }
    if (verbose) logger.info(this.action.name, { text: 'Loaded modules from config' });
  }

  private async fetchModulesFromApplication(
    modules: ProxyModulesByRegistry,
    appDescriptor: Record<string, unknown>,
    verbose: boolean,
  ): Promise<void> {
    const appModules = (appDescriptor.modules || []) as Array<Record<string, unknown>>;
    for (const mod of appModules) {
      const id = mod.id as string;
      const name = mod.name as string;
      const version = mod.version as string;
      const module: ProxyModule = {
        id,
        metadata: { name, sidecarName: `${name}-sc`, version },
      };
      if (name.startsWith('mgr-') || name.startsWith('edge-')) {
        modules.eurekaModules.push(module);
      } else {
        modules.folioModules.push(module);
      }
    }
    if (verbose) logger.info(this.action.name, { text: 'Loaded modules from application descriptor' });
  }

  extractModuleMetadata(modules: ProxyModulesByRegistry): void {
    const allModules = [...modules.folioModules, ...modules.eurekaModules];
    for (const module of allModules) {
      if (!module.metadata.name) {
        const lastDash = module.id.lastIndexOf('-');
        if (lastDash > 0) {
          module.metadata.name = module.id.substring(0, lastDash);
          module.metadata.version = module.id.substring(lastDash + 1);
        } else {
          module.metadata.name = module.id;
        }
        module.metadata.sidecarName = `${module.metadata.name}-sc`;
      }
    }
  }
}
