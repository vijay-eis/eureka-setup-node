import * as net from 'net';
import * as dns from 'dns';
import * as os from 'os';
import * as constants from '../constants';
import * as fields from '../fields';
import * as errors from '../errors';
import { isPortAvailable } from '../helpers';

// ==================== Action Names ====================

export const ATTACH_CAPABILITY_SETS = 'Attach Capability Sets';
export const BUILD_AND_PUSH_UI = 'Build and push UI';
export const BUILD_SYSTEM = 'Build System';
export const CHECK_PORTS = 'Check Ports';
export const CREATE_CONSORTIUMS = 'Create Consortiums';
export const CREATE_PORT_PROXY = 'Create Port Proxy';
export const CREATE_ROLES = 'Create Roles';
export const CREATE_TENANT_ENTITLEMENTS = 'Create Tenant Entitlements';
export const CREATE_TENANTS = 'Create Tenants';
export const CREATE_USERS = 'Create Users';
export const DEPLOY_ADDITIONAL_SYSTEM = 'Deploy Additional System';
export const DEPLOY_APPLICATION = 'Deploy Application';
export const DEPLOY_MANAGEMENT = 'Deploy Management';
export const DEPLOY_MODULE = 'Deploy Module';
export const DEPLOY_MODULES = 'Deploy Modules';
export const DEPLOY_SYSTEM = 'Deploy System';
export const DEPLOY_UI = 'Deploy UI';
export const DETACH_CAPABILITY_SETS = 'Detach Capability Sets';
export const GET_EDGE_API_KEY = 'Get Edge Api Key';
export const GET_KEYCLOAK_ACCESS_TOKEN = 'Get Keycloak Access Token';
export const GET_VAULT_ROOT_TOKEN = 'Get Vault Root Token';
export const INTERCEPT_MODULE = 'Intercept Module';
export const LIST_MODULES = 'List Modules';
export const LIST_MODULE_VERSIONS = 'List Module Versions';
export const LIST_SYSTEM = 'List System';
export const PURGE_TENANTS = 'Purge Tenants';
export const REINDEX_INDICES = 'Reindex Indices';
export const REMOVE_ROLES = 'Remove Roles';
export const REMOVE_TENANT_ENTITLEMENTS = 'Remove Tenant Entitlements';
export const REMOVE_TENANTS = 'Remove Tenants';
export const REMOVE_USERS = 'Remove Users';
export const ROOT = 'Root';
export const UNDEPLOY_ADDITIONAL_SYSTEM = 'Undeploy Additional System';
export const UNDEPLOY_APPLICATION = 'Undeploy Application';
export const UNDEPLOY_MANAGEMENT = 'Undeploy Management';
export const UNDEPLOY_MODULE = 'Undeploy Module';
export const UNDEPLOY_MODULES = 'Undeploy Modules';
export const UNDEPLOY_SYSTEM = 'Undeploy System';
export const UNDEPLOY_UI = 'Undeploy UI';
export const UPDATE_KEYCLOAK_PUBLIC_CLIENTS = 'Update Keycloak Public Clients';
export const UPDATE_MODULE_DISCOVERY = 'Update Module Discovery';
export const UPGRADE_MODULE = 'Upgrade Module';

// ==================== CLI Param ====================

export interface Param {
  all: boolean;
  applicationNames: string[];
  buildImages: boolean;
  cleanup: boolean;
  configFile: string;
  defaultGateway: boolean;
  enableDebug: boolean;
  enableECSRequests: boolean;
  gatewayHostname: string;
  gatewayURL: string;
  id: string;
  length: number;
  moduleName: string;
  modulePath: string;
  moduleType: string;
  moduleURL: string;
  moduleVersion: string;
  namespace: string;
  onlyRequired: boolean;
  overwriteFiles: boolean;
  platformCompleteURL: string;
  privatePort: number;
  profile: string;
  purgeSchemas: boolean;
  removeApplication: boolean;
  restore: boolean;
  sidecarURL: string;
  singleTenant: boolean;
  skipApplication: boolean;
  skipModuleArtifact: boolean;
  skipModuleImage: boolean;
  skipCapabilitySets: boolean;
  skipModuleDeployment: boolean;
  skipModuleDiscovery: boolean;
  skipRegistry: boolean;
  skipTenantEntitlement: boolean;
  tenant: string;
  tenantIDs: string[];
  tokenType: string;
  updateCloned: boolean;
  user: string;
  versions: number;
}

export function defaultParam(): Param {
  return {
    all: false,
    applicationNames: [],
    buildImages: false,
    cleanup: false,
    configFile: '',
    defaultGateway: false,
    enableDebug: false,
    enableECSRequests: false,
    gatewayHostname: '',
    gatewayURL: '',
    id: '',
    length: 0,
    moduleName: '',
    modulePath: '',
    moduleType: '',
    moduleURL: '',
    moduleVersion: '',
    namespace: '',
    onlyRequired: false,
    overwriteFiles: false,
    platformCompleteURL: '',
    privatePort: 0,
    profile: constants.COMBINED_PROFILE,
    purgeSchemas: false,
    removeApplication: false,
    restore: false,
    sidecarURL: '',
    singleTenant: false,
    skipApplication: false,
    skipModuleArtifact: false,
    skipModuleImage: false,
    skipCapabilitySets: false,
    skipModuleDeployment: false,
    skipModuleDiscovery: false,
    skipRegistry: false,
    skipTenantEntitlement: false,
    tenant: '',
    tenantIDs: [],
    tokenType: '',
    updateCloned: false,
    user: '',
    versions: 5,
  };
}

// ==================== Flag Definition ====================

export interface Flag {
  long: string;
  short: string;
  description: string;
}

export const ALL_FLAG: Flag = { long: 'all', short: 'a', description: 'All modules for all profiles' };
export const APPLICATION_NAMES_FLAG: Flag = { long: 'apps', short: '', description: 'Application names' };
export const BUILD_IMAGES_FLAG: Flag = { long: 'buildImages', short: 'b', description: 'Build Docker images' };
export const CLEANUP_FLAG: Flag = { long: 'cleanup', short: '', description: 'Perform a cleanup operation' };
export const CONFIG_FILE_FLAG: Flag = { long: 'configFile', short: 'c', description: 'Use a specific config file' };
export const DEFAULT_GATEWAY_FLAG: Flag = { long: 'defaultGateway', short: 'g', description: 'Use default gateway in URLs' };
export const ENABLE_DEBUG_FLAG: Flag = { long: 'enableDebug', short: 'd', description: 'Enable debug' };
export const ENABLE_ECS_REQUESTS_FLAG: Flag = { long: 'enableEcsRequests', short: '', description: 'Enable ECS requests' };
export const GATEWAY_HOSTNAME_FLAG: Flag = { long: 'gatewayHostname', short: '', description: 'Gateway hostname' };
export const GATEWAY_URL_FLAG: Flag = { long: 'gatewayURL', short: '', description: 'Gateway URL' };
export const ID_FLAG: Flag = { long: 'id', short: 'i', description: 'Module id' };
export const LENGTH_FLAG: Flag = { long: 'length', short: 'l', description: 'Salt length' };
export const MODULE_NAME_FLAG: Flag = { long: 'moduleName', short: 'n', description: 'Module name' };
export const MODULE_PATH_FLAG: Flag = { long: 'modulePath', short: '', description: 'Module path' };
export const MODULE_TYPE_FLAG: Flag = { long: 'moduleType', short: 'y', description: 'Module type' };
export const MODULE_URL_FLAG: Flag = { long: 'moduleUrl', short: 'm', description: 'Module URL' };
export const MODULE_VERSION_FLAG: Flag = { long: 'moduleVersion', short: '', description: 'Module version' };
export const NAMESPACE_FLAG: Flag = { long: 'namespace', short: '', description: 'DockerHub namespace' };
export const ONLY_REQUIRED_FLAG: Flag = { long: 'onlyRequired', short: 'q', description: 'Use only required system containers' };
export const OVERWRITE_FILES_FLAG: Flag = { long: 'overwriteFiles', short: 'o', description: 'Overwrite files in home directory' };
export const PLATFORM_COMPLETE_URL_FLAG: Flag = { long: 'platformCompleteURL', short: '', description: 'Platform Complete UI url' };
export const PRIVATE_PORT_FLAG: Flag = { long: 'privatePort', short: '', description: 'Private port' };
export const PROFILE_FLAG: Flag = { long: 'profile', short: 'p', description: 'Use a specific profile' };
export const PURGE_SCHEMAS_FLAG: Flag = { long: 'purgeSchemas', short: '', description: 'Purge schemas in PostgreSQL' };
export const REMOVE_APPLICATION_FLAG: Flag = { long: 'removeApplication', short: '', description: 'Remove application from the DB' };
export const RESTORE_FLAG: Flag = { long: 'restore', short: 'r', description: 'Restore module & sidecar' };
export const SIDECAR_URL_FLAG: Flag = { long: 'sidecarUrl', short: 's', description: 'Sidecar URL' };
export const SINGLE_TENANT_FLAG: Flag = { long: 'singleTenant', short: '', description: 'Use for Single Tenant workflow' };
export const SKIP_APPLICATION_FLAG: Flag = { long: 'skipApplication', short: '', description: 'Skip application operations' };
export const SKIP_MODULE_ARTIFACT_FLAG: Flag = { long: 'skipModuleArtifact', short: '', description: 'Skip building module artifact' };
export const SKIP_MODULE_IMAGE_FLAG: Flag = { long: 'skipModuleImage', short: '', description: 'Skip building module image' };
export const SKIP_CAPABILITY_SETS_FLAG: Flag = { long: 'skipCapabilitySets', short: '', description: 'Skip refreshing capability sets' };
export const SKIP_MODULE_DEPLOYMENT_FLAG: Flag = { long: 'skipModuleDeployment', short: '', description: 'Skip module & sidecar deployment' };
export const SKIP_MODULE_DISCOVERY_FLAG: Flag = { long: 'skipModuleDiscovery', short: '', description: 'Skip module discovery update' };
export const SKIP_REGISTRY_FLAG: Flag = { long: 'skipRegistry', short: '', description: 'Skip retrieving module registry versions' };
export const SKIP_TENANT_ENTITLEMENT_FLAG: Flag = { long: 'skipTenantEntitlement', short: '', description: 'Skip tenant entitlement operations' };
export const TENANT_FLAG: Flag = { long: 'tenant', short: 't', description: 'Tenant' };
export const TENANT_IDS_FLAG: Flag = { long: 'ids', short: '', description: 'Tenant ids' };
export const TOKEN_TYPE_FLAG: Flag = { long: 'tokenType', short: '', description: 'Token type' };
export const UPDATE_CLONED_FLAG: Flag = { long: 'updateCloned', short: 'u', description: 'Update Git cloned projects' };
export const USER_FLAG: Flag = { long: 'user', short: 'x', description: 'User' };
export const VERSIONS_FLAG: Flag = { long: 'versions', short: 'v', description: 'Number of versions' };

// ==================== Action ====================

export class Action {
  name: string;
  gatewayURLTemplate: string;
  reservedPorts: number[] = [];
  param: Param;
  vaultRootToken = '';
  keycloakAccessToken = '';
  keycloakMasterAccessToken = '';

  // Config fields loaded from YAML
  configProfileName = '';
  configLspURL = '';
  configFarURL = '';
  configRegistryURL = '';
  configPortStart = 0;
  configPortEnd = 0;
  configManagementTopicSharing = false;
  configTopicSharingTenant = '';
  configApplication: Record<string, unknown> = {};
  configApplicationName = '';
  configApplicationVersion = '';
  configApplicationID = '';
  configApplicationFetchDescriptors = false;
  configApplicationPortStart = 0;
  configApplicationPortEnd = 0;
  configApplicationDependencies: Record<string, unknown> = {};
  configApplicationStripesBranch = '';
  configApplicationGatewayHostname = '';
  configNamespacePlatformCompleteUI = '';
  configGlobalEnv: Record<string, string> = {};
  configEnvFolio = '';
  configSidecarModule: Record<string, unknown> = {};
  configSidecarModuleResources: Record<string, unknown> = {};
  configSidecarModuleNativeBinaryCmd: string[] = [];
  configBackendModules: Record<string, unknown> = {};
  configFrontendModules: Record<string, unknown> = {};
  configCustomFrontendModules: Record<string, unknown> = {};
  configTenants: Record<string, unknown> = {};
  configRoles: Record<string, unknown> = {};
  configUsers: Record<string, unknown> = {};
  configRolesCapabilitySets: Record<string, unknown> = {};
  configConsortiums: Record<string, unknown> = {};
  configExtraVolumes: string[] = [];

  constructor(name: string, gatewayURLTemplate: string, param: Param, config: Record<string, unknown>) {
    this.name = name;
    this.gatewayURLTemplate = gatewayURLTemplate;
    this.param = param;
    this.loadFromConfig(config);
  }

  private loadFromConfig(config: Record<string, unknown>): void {
    const getStr = (key: string): string => {
      const parts = key.split('.');
      let obj: unknown = config;
      for (const part of parts) {
        if (obj == null || typeof obj !== 'object') return '';
        obj = (obj as Record<string, unknown>)[part];
      }
      return typeof obj === 'string' ? obj : '';
    };

    const getBool = (key: string): boolean => {
      const parts = key.split('.');
      let obj: unknown = config;
      for (const part of parts) {
        if (obj == null || typeof obj !== 'object') return false;
        obj = (obj as Record<string, unknown>)[part];
      }
      return typeof obj === 'boolean' ? obj : false;
    };

    const getNum = (key: string): number => {
      const parts = key.split('.');
      let obj: unknown = config;
      for (const part of parts) {
        if (obj == null || typeof obj !== 'object') return 0;
        obj = (obj as Record<string, unknown>)[part];
      }
      return typeof obj === 'number' ? obj : 0;
    };

    const getMap = (key: string): Record<string, unknown> => {
      const parts = key.split('.');
      let obj: unknown = config;
      for (const part of parts) {
        if (obj == null || typeof obj !== 'object') return {};
        obj = (obj as Record<string, unknown>)[part];
      }
      return obj != null && typeof obj === 'object' && !Array.isArray(obj)
        ? (obj as Record<string, unknown>)
        : {};
    };

    const getArr = (key: string): string[] => {
      const parts = key.split('.');
      let obj: unknown = config;
      for (const part of parts) {
        if (obj == null || typeof obj !== 'object') return [];
        obj = (obj as Record<string, unknown>)[part];
      }
      return Array.isArray(obj) ? (obj as string[]) : [];
    };

    const appName = getStr(fields.APPLICATION_NAME);
    const appVersion = getStr(fields.APPLICATION_VERSION);

    this.configProfileName = getStr(fields.PROFILE_NAME);
    this.configLspURL = getStr(fields.LSP_URL);
    this.configFarURL = getStr(fields.FAR_URL);
    this.configRegistryURL = getStr(fields.REGISTRY_URL);
    this.configApplicationName = appName;
    this.configApplicationVersion = appVersion;
    this.configApplicationID = `${appName}-${appVersion}`;
    this.configApplicationFetchDescriptors = getBool(fields.APPLICATION_FETCH_DESCRIPTORS);
    this.configApplicationPortStart = getNum(fields.APPLICATION_PORT_START);
    this.configApplicationPortEnd = getNum(fields.APPLICATION_PORT_END);
    this.configApplicationStripesBranch = getStr(fields.APPLICATION_STRIPES_BRANCH);
    this.configApplicationGatewayHostname = getStr(fields.APPLICATION_GATEWAY_HOSTNAME);
    this.configApplicationDependencies = getMap(fields.APPLICATION_DEPENDENCIES);
    this.configNamespacePlatformCompleteUI = getStr(fields.NAMESPACES_PLATFORM_COMPLETE_UI);
    this.configEnvFolio = getStr(fields.ENV_FOLIO);
    this.configTopicSharingTenant = getStr(fields.ENV_TOPIC_SHARING_TENANT);
    this.configManagementTopicSharing = getBool(fields.BACKEND_MODULES_MANAGEMENT_TOPIC_SHARING);
    this.configSidecarModule = getMap(fields.SIDECAR_MODULE);
    this.configSidecarModuleResources = getMap(fields.SIDECAR_MODULE_RESOURCES);
    this.configSidecarModuleNativeBinaryCmd =
      getArr(fields.SIDECAR_MODULE_NATIVE_BINARY_CMD).length > 0
        ? getArr(fields.SIDECAR_MODULE_NATIVE_BINARY_CMD)
        : getArr(fields.SIDECAR_MODULE_CMD);
    this.configBackendModules = getMap(fields.BACKEND_MODULES);
    this.configFrontendModules = getMap(fields.FRONTEND_MODULES);
    this.configCustomFrontendModules = getMap(fields.CUSTOM_FRONTEND_MODULES);
    this.configTenants = getMap(fields.TENANTS);
    this.configRoles = getMap(fields.ROLES);
    this.configUsers = getMap(fields.USERS);
    this.configConsortiums = getMap(fields.CONSORTIUMS);
    this.configExtraVolumes = getArr(fields.EXTRA_VOLUMES);

    const envMap = getMap(fields.ENV);
    this.configGlobalEnv = Object.fromEntries(
      Object.entries(envMap).map(([k, v]) => [k.toUpperCase(), String(v)]),
    );
  }

  getRequestURL(port: string, route: string): string {
    return `${this.gatewayURLTemplate.replace('%s', port)}${route}`;
  }

  isChildApp(): boolean {
    return Object.keys(this.configApplicationDependencies).length > 0;
  }

  getConfigEnvVars(envMap: Record<string, unknown>): string[] {
    return Object.entries(envMap).map(([k, v]) => `${k.toUpperCase()}=${v}`);
  }

  getTemplateEnvVars(envMap: Record<string, unknown>, moduleName: string): string[] {
    return Object.entries(envMap).map(
      ([k, v]) => `${k.toUpperCase()}=${String(v).replace(/\{\{\.ModuleName\}\}/g, moduleName)}`,
    );
  }

  async getPreReservedPortSet(n: number): Promise<number[]> {
    const ports: number[] = [];
    for (let i = 0; i < n; i++) {
      ports.push(await this.getPreReservedPort());
    }
    return ports;
  }

  async getPreReservedPort(): Promise<number> {
    for (
      let port = this.configApplicationPortStart;
      port <= this.configApplicationPortEnd;
      port++
    ) {
      if (!this.reservedPorts.includes(port) && (await isPortAvailable(port))) {
        this.reservedPorts.push(port);
        return port;
      }
    }
    throw errors.noFreeTCPPort(this.configApplicationPortStart, this.configApplicationPortEnd);
  }

  getModuleURL(moduleID: string): string {
    return `${this.configRegistryURL}/_/proxy/modules/${moduleID}`;
  }

  getKafkaTopicConfigTenant(configTenant: string): string {
    if (this.configManagementTopicSharing) {
      return this.configTopicSharingTenant;
    }
    return configTenant;
  }
}

export async function getGatewayURLTemplate(actionName: string): Promise<string> {
  const gatewayURL = await getGatewayURL(actionName);
  return `${gatewayURL}:%s`;
}

export async function getGatewayURL(_actionName: string): Promise<string> {
  // Try docker hostname first
  try {
    await new Promise<void>((resolve, reject) => {
      dns.lookup(constants.DOCKER_HOSTNAME, (err) => (err ? reject(err) : resolve()));
    });
    return `http://${constants.DOCKER_HOSTNAME}`;
  } catch (_) {
    // fallback to docker gateway IP on Linux/Mac
    const platform = os.platform();
    if (platform === 'linux' || platform === 'darwin') {
      return `http://${constants.DOCKER_GATEWAY_IP}`;
    }
    throw errors.unsupportedPlatform(platform, constants.DOCKER_GATEWAY_IP);
  }
}
