import { Action } from '../../action';
import * as fields from '../../fields';
import { getMap, getString, getBool, getInt, getIntPtr, getBoolPtr, getStringSlice } from '../../helpers';
import { BackendModuleProperties } from '../../models';

export interface ModuleEnvProcessor {
  getBackendModuleProperties(moduleName: string): BackendModuleProperties | null;
}

export class ModuleEnvService implements ModuleEnvProcessor {
  constructor(private readonly action: Action) {}

  getBackendModuleProperties(moduleName: string): BackendModuleProperties | null {
    const moduleConfig = this.action.configBackendModules[moduleName];
    if (!moduleConfig || typeof moduleConfig !== 'object') return null;

    const mc = moduleConfig as Record<string, unknown>;

    const deployModule = getBool(mc, fields.MODULE_DEPLOY_MODULE_ENTRY);
    const deploySidecar = getBoolPtr(mc, fields.MODULE_DEPLOY_SIDECAR_ENTRY) ?? true;
    const useVault = getBool(mc, fields.MODULE_USE_VAULT_ENTRY);
    const useOkapiURL = getBool(mc, fields.MODULE_USE_OKAPI_URL_ENTRY);
    const disableSystemUser = getBool(mc, fields.MODULE_DISABLE_SYSTEM_USER_ENTRY);
    const localDescriptorPath = getString(mc, fields.MODULE_LOCAL_DESCRIPTOR_PATH_ENTRY);
    const version = getString(mc, fields.MODULE_VERSION_ENTRY) || undefined;

    let port = getIntPtr(mc, fields.MODULE_PORT_ENTRY);
    let privatePort = getIntPtr(mc, fields.MODULE_PRIVATE_PORT_ENTRY)
      ?? getIntPtr(mc, fields.MODULE_PORT_SERVER_ENTRY);

    if (!port) port = 0;
    if (!privatePort) privatePort = parseInt(process.env.DEFAULT_PRIVATE_PORT || '8081', 10);

    const env = getMap(mc, fields.MODULE_ENV_ENTRY);
    const sidecarEnv = getMap(mc, fields.MODULE_SIDECAR_ENV_ENTRY);
    const resources = getMap(mc, fields.MODULE_RESOURCE_ENTRY);
    const volumes = getStringSlice(mc, fields.MODULE_VOLUMES_ENTRY);

    return {
      deployModule,
      deploySidecar,
      useVault,
      useOkapiURL,
      disableSystemUser,
      localDescriptorPath,
      name: moduleName,
      version,
      port,
      privatePort,
      env,
      sidecarEnv,
      resources,
      volumes,
    };
  }
}
