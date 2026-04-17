// ==================== Proxy Module ====================

export interface ProxyModule {
  id: string;
  action?: string;
  metadata: ProxyModuleMetadata;
}

export interface ProxyModuleMetadata {
  name: string;
  sidecarName: string;
  version?: string;
}

export interface ProxyModulesByRegistry {
  folioModules: ProxyModule[];
  eurekaModules: ProxyModule[];
}

// ==================== Backend Module ====================

export interface ContainerResources {
  cpuCount?: number;
  memoryReservation?: number;
  memory?: number;
  memorySwap?: number;
  oomKillDisable?: boolean;
  nanoCPUs?: number;
}

export interface PortBinding {
  hostIp?: string;
  hostPort: string;
}

export interface BackendModule {
  deployModule: boolean;
  useVault: boolean;
  useOkapiURL: boolean;
  disableSystemUser: boolean;
  localDescriptorPath: string;
  moduleName: string;
  moduleVersion?: string;
  moduleExposedServerPort: number;
  moduleExposedDebugPort: number;
  moduleExposedPorts: Record<string, unknown>;
  modulePortBindings: Record<string, PortBinding[]>;
  moduleEnv: Record<string, unknown>;
  sidecarEnv: Record<string, unknown>;
  moduleResources: ContainerResources;
  moduleVolumes: string[];
  deploySidecar: boolean;
  sidecarExposedServerPort: number;
  sidecarExposedDebugPort: number;
  sidecarExposedPorts: Record<string, unknown>;
  sidecarPortBindings: Record<string, PortBinding[]>;
  privatePort: number;
}

export interface BackendModuleProperties {
  deployModule: boolean;
  deploySidecar?: boolean;
  useVault: boolean;
  useOkapiURL: boolean;
  disableSystemUser: boolean;
  localDescriptorPath: string;
  name: string;
  version?: string;
  port?: number;
  privatePort?: number;
  env: Record<string, unknown>;
  sidecarEnv: Record<string, unknown>;
  resources: Record<string, unknown>;
  volumes: string[];
}

// ==================== Frontend Module ====================

export interface FrontendModule {
  deployModule: boolean;
  moduleVersion?: string;
  moduleName: string;
  localDescriptorPath: string;
}

// ==================== Container ====================

export interface ContainerConfig {
  image: string;
  hostname?: string;
  env?: string[];
  exposedPorts?: Record<string, unknown>;
  cmd?: string[];
  labels?: Record<string, string>;
  networkDisabled?: boolean;
}

export interface ContainerHostConfig {
  binds?: string[];
  portBindings?: Record<string, PortBinding[]>;
  networkMode?: string;
  resources?: ContainerResources;
  restartPolicy?: { name: string; maximumRetryCount?: number };
  extraHosts?: string[];
}

export interface ContainerNetworkConfig {
  endpointsConfig?: Record<string, { aliases?: string[] }>;
}

export interface Container {
  name: string;
  registryAuth?: string;
  config: ContainerConfig;
  hostConfig: ContainerHostConfig;
  networkConfig?: ContainerNetworkConfig;
  platform?: string;
  pullImage: boolean;
}

export interface Containers {
  modules: ProxyModulesByRegistry;
  backendModules: Record<string, BackendModule>;
  isManagement: boolean;
}

// ==================== Event ====================

export interface DockerEvent {
  status: string;
  error: string;
  progress: string;
  progressDetail: {
    current: number;
    total: number;
  };
}

// ==================== Registry Extract ====================

export interface RegistryExtract {
  modules: ProxyModulesByRegistry;
  backendModules: Record<string, BackendModule>;
  frontendModules: Record<string, FrontendModule>;
  moduleDescriptors: Record<string, unknown>;
}

// ==================== Keycloak Client ====================

export type KeycloakClientsResponse = KeycloakClientInfo[];

export interface KeycloakClientInfo {
  id: string;
  clientId: string;
}

// ==================== User Management ====================

export interface KeycloakUserCreateRequest {
  username: string;
  active: boolean;
  type: string;
  personal: KeycloakUserPersonalInfo;
}

export interface KeycloakUserPersonalInfo {
  firstName: string;
  lastName: string;
  email: string;
  preferredContactTypeId: string;
}

export interface KeycloakUserPasswordRequest {
  userId: string;
  username: string;
  password: string;
}

export interface KeycloakUserRoleRequest {
  userId: string;
  roleIds: string[];
}

export interface KeycloakUserCreateResponse {
  id: string;
}

export interface KeycloakUsersResponse {
  users: KeycloakUser[];
  totalRecords?: number;
}

export interface KeycloakUser {
  id: string;
  username: string;
  active: boolean;
  type?: string;
  personal?: Record<string, unknown>;
}

// ==================== Role Management ====================

export interface KeycloakRoleCreateRequest {
  name: string;
  description: string;
}

export interface KeycloakRolesResponse {
  roles: KeycloakRole[];
  totalRecords?: number;
}

export interface KeycloakRole {
  id: string;
  name: string;
  description?: string;
}

// ==================== Capability Set Management ====================

export interface KeycloakCapabilitySetRequest {
  roleId: string;
  capabilitySetIds: string[];
}

export interface KeycloakCapabilitySetsResponse {
  capabilitySets: KeycloakCapabilitySet[];
  totalRecords?: number;
}

export interface KeycloakCapabilitySet {
  id: string;
  name: string;
  description?: string;
  applicationId?: string;
  resource?: string;
  action?: string;
}

// ==================== Client Configuration ====================

export interface KeycloakClientUpdateRequest {
  rootUrl: string;
  baseUrl: string;
  adminUrl: string;
  redirectUris: string[];
  webOrigins: string[];
  authorizationServicesEnabled: boolean;
  serviceAccountsEnabled: boolean;
  attributes: Record<string, string>;
}

// ==================== OAuth Token Responses ====================

export interface KeycloakTokenResponse {
  access_token: string;
  expires_in?: number;
  refresh_expires_in?: number;
  token_type?: string;
  refresh_token?: string;
}

// ==================== Kong ====================

export interface KongRoute {
  id: string;
  name: string;
  protocols: string[];
  methods: string[];
  paths: string[];
  expression: string;
  tags: string[];
  service: { id: string };
}

export interface KongRoutesResponse {
  data: KongRoute[];
  next?: string;
}

// ==================== Tenant Management ====================

export interface TenantCreateRequest {
  name: string;
  description: string;
}

export interface TenantsResponse {
  tenants: Tenant[];
}

export interface Tenant {
  id: string;
  name: string;
  description: string;
}

// ==================== Tenant Entitlement ====================

export interface TenantEntitlementRequest {
  tenantId: string;
  applications: string[];
}

export interface TenantEntitlementResponse {
  totalRecords: number;
  flowId: string;
  entitlements: TenantEntitlementDTO[];
}

export interface TenantEntitlementDTO {
  applicationId: string;
  tenantId: string;
}

// ==================== Application Management ====================

export interface ApplicationCreateRequest {
  id: string;
  name: string;
  version: string;
  description: string;
  platform: string;
  dependencies: Record<string, unknown>;
  modules: ApplicationModule[];
  uiModules: ApplicationModule[];
  moduleDescriptors: unknown[];
  uiModuleDescriptors: unknown[];
}

export interface ApplicationModule {
  id: string;
  name: string;
  version: string;
  url?: string;
}

export interface ApplicationDescriptor {
  id: string;
  name: string;
  version: string;
  description?: string;
  platform?: string;
  metadata?: Record<string, unknown>;
}

export interface ApplicationsResponse {
  applicationDescriptors: Record<string, unknown>[];
  totalRecords: number;
}

export interface ApplicationUpgradeRequest {
  applicationName: string;
  newApplicationID: string;
  newApplicationVersion: string;
  newDependencies: Record<string, unknown>;
  newBackendModules: Record<string, unknown>[];
  newFrontendModules: Record<string, unknown>[];
  newBackendModuleDescriptors: unknown[];
  newFrontendModuleDescriptors: unknown[];
  shouldBuild: boolean;
}

export interface ModuleDiscoveryRequest {
  discovery: ModuleDiscovery[];
}

export interface ModuleDiscoveryResponse {
  discovery: ModuleDiscovery[];
  totalRecords: number;
}

export interface ModuleDiscovery {
  id: string;
  name: string;
  version: string;
  location: string;
}

// ==================== LSP Platform Descriptor ====================

export interface PlatformDescriptor {
  name: string;
  version: string;
  description: string;
  'eureka-components': PlatformApplication[];
  applications: PlatformApplications;
}

export interface PlatformApplications {
  required: PlatformApplication[];
  optional: PlatformApplication[];
  experimental: PlatformApplication[];
}

export interface PlatformApplication {
  name: string;
  version: string;
}

// ==================== Consortium ====================

export interface ConsortiumCreateRequest {
  id: string;
  name: string;
}

export interface ConsortiumModel {
  id: string;
  name: string;
}

export interface ConsortiumResponse {
  consortia: ConsortiumModel[];
}

export interface ConsortiumTenantCreateRequest {
  id: string;
  code: string;
  name: string;
  isCentral: number;
}

export interface ConsortiumTenantsResponse {
  tenants: ConsortiumTenant[];
}

export interface ConsortiumTenant {
  id: string;
  code: string;
  name: string;
  isCentral: boolean;
}

export interface ConsortiumTenantStatus {
  id: string;
  name: string;
  isCentral: boolean;
  setupStatus: string;
}

export interface SortedConsortiumTenant {
  consortium: string;
  name: string;
  isCentral: number;
}

export interface CentralOrderingSettingRequest {
  key: string;
  value: string;
}

export interface CentralOrderingSettingsResponse {
  settings: CentralOrderingSetting[];
}

export interface CentralOrderingSetting {
  key: string;
  value: string;
}

export interface SettingsResponse {
  settings: Setting[];
  totalRecords?: number;
}

export interface Setting {
  id?: string;
  key: string;
  value: string;
}

// ==================== Search ====================

export interface ReindexJobResponse {
  id: string;
  jobStatus: string;
  errors?: ReindexJobError[];
}

export interface ReindexJobError {
  type: string;
  message?: string;
}

// ==================== User ====================

export interface UserResponse {
  users: UserModel[];
  totalRecords: number;
}

export interface UserModel {
  id: string;
  username: string;
  active: boolean;
  type: string;
  personal?: {
    firstName: string;
    lastName: string;
    email: string;
    preferredContactTypeId: string;
  };
}
