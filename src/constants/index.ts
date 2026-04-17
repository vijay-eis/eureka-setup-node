// Command wait durations (milliseconds)
export const DEPLOY_APPLICATION_PARTITION_WAIT = 15_000;
export const DEPLOY_SYSTEM_WAIT = 15_000;
export const DEPLOY_ADDITIONAL_SYSTEM_WAIT = 15_000;
export const DEPLOY_MANAGEMENT_WAIT = 5_000;
export const DEPLOY_MODULES_WAIT = 5_000;
export const MODULE_READINESS_WAIT = 10_000;
export const KONG_READINESS_WAIT = 10_000;
export const ATTACH_CAPABILITY_SETS_POLL_WAIT = 30_000;
export const ATTACH_CAPABILITY_SETS_REBALANCE_WAIT = 30_000;
export const ATTACH_CAPABILITY_SETS_TIMEOUT_WAIT = 30_000;
export const CONSORTIUM_TENANT_STATUS_WAIT = 10_000;

// Readiness retries
export const MODULE_READINESS_MAX_RETRIES = 70;
export const KONG_ROUTE_READINESS_MAX_RETRIES = 30;
export const CONSUMER_GROUP_REBALANCE_RETRIES = 70;
export const CONSUMER_GROUP_POLL_MAX_RETRIES = 70;

// Timeout durations (milliseconds)
export const CONTEXT_TIMEOUT_DOCKER_API_VERSION = 15_000;
export const CONTEXT_TIMEOUT_DOCKER_LIST = 30_000;
export const CONTEXT_TIMEOUT_DOCKER_IMAGE_PULL = 5 * 60_000;
export const CONTEXT_TIMEOUT_DOCKER_DEPLOY = 2 * 60_000;
export const CONTEXT_TIMEOUT_DOCKER_UNDEPLOY = 60_000;
export const CONTEXT_TIMEOUT_VAULT_CLIENT = 30_000;
export const CONTEXT_TIMEOUT_VAULT_CONTAINER_LOGS = 30_000;
export const CONTEXT_TIMEOUT_AWS_CONFIG = 30_000;

// HTTP client timeouts (milliseconds)
export const HTTP_CLIENT_PING_TIMEOUT = 15_000;
export const HTTP_CLIENT_TIMEOUT = 10 * 60_000;

// Retry HTTP client properties
export const RETRY_HTTP_CLIENT_RETRY_MAX = 5;
export const RETRY_HTTP_CLIENT_RETRY_WAIT_MIN = 2_000;
export const RETRY_HTTP_CLIENT_RETRY_WAIT_MAX = 10_000;

export const SIDECAR_PROJECT_NAME = 'folio-module-sidecar';

// Folio source Git repository URLs
export const FOLIO_KONG_REPOSITORY_URL = 'https://github.com/folio-org/folio-kong';
export const FOLIO_KEYCLOAK_REPOSITORY_URL = 'https://github.com/folio-org/folio-keycloak';
export const PLATFORM_COMPLETE_REPOSITORY_URL = 'https://github.com/folio-org/platform-complete.git';

// Folio source Git repository labels
export const FOLIO_KONG_LABEL = 'folio-kong';
export const FOLIO_KEYCLOAK_LABEL = 'folio-keycloak';
export const PLATFORM_COMPLETE_LABEL = 'platform-complete';

// Folio source Git local repository output directories
export const FOLIO_KONG_OUTPUT_DIR = 'folio-kong';
export const FOLIO_KEYCLOAK_OUTPUT_DIR = 'folio-keycloak';
export const PLATFORM_COMPLETE_OUTPUT_DIR = 'platform-complete';

// Branch names
export const FOLIO_KONG_BRANCH = 'master';
export const FOLIO_KEYCLOAK_BRANCH = 'master';
export const STRIPES_BRANCH = 'snapshot';

// Module descriptor file name
export const MODULE_DESCRIPTOR = 'ModuleDescriptor.json';

// AWS ECR env var name
export const ECR_REPOSITORY_ENV = 'AWS_ECR_FOLIO_REPO';

// Container resources
export const MODULE_CPU = 1;
export const MODULE_MEMORY_RESERVATION = 120;
export const MODULE_MEMORY = 750;
export const MODULE_SWAP = -1;

// Sidecar resources
export const SIDECAR_CPU = 1;
export const SIDECAR_MEMORY_RESERVATION = 64;
export const SIDECAR_MEMORY = 450;
export const SIDECAR_SWAP = -1;

// Charset for key generation
export const CHARSET = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

// HTTP Headers
export const APPLICATION_JSON = 'application/json';
export const APPLICATION_FORM_URL_ENCODED = 'application/x-www-form-urlencoded';
export const CONTENT_TYPE_HEADER = 'Content-Type';
export const AUTHORIZATION_HEADER = 'Authorization';
export const OKAPI_TENANT_HEADER = 'X-Okapi-Tenant';
export const OKAPI_TOKEN_HEADER = 'X-Okapi-Token';

// Consortium properties
export const NONE_CONSORTIUM = 'nop';

// Configs
export const CONFIG_PREFIX = 'config';
export const CONFIG_DIR = '.eureka';
export const CONFIG_TYPE = 'yaml';

// Logs
export const LOG_DIR = 'logs';
export const LOG_TIMESTAMP_FORMAT = 'YYYYMMDDHHmmss';

// Module registries
export const FOLIO_REGISTRY = 'folio';
export const EUREKA_REGISTRY = 'eureka';

// Docker compose properties
export const DOCKER_COMPOSE_WORK_DIR = './misc';

// Container network properties
export const NETWORK_ID = 'eureka';
export const NETWORK_ALIAS = 'eureka-net';
export const DOCKER_HOSTNAME = 'host.docker.internal';
export const DOCKER_GATEWAY_IP = '172.17.0.1';
export const HOST_IP = '0.0.0.0';
export const PRIVATE_SERVER_PORT = '8081';
export const PRIVATE_DEBUG_PORT = '5005';

// Container regexp patterns
export const MANAGEMENT_MODULE_PATTERN = 'mgr-';
export const EDGE_MODULE_PATTERN = 'edge-';
export const ALL_CONTAINER_PATTERN = /^eureka-/;
export const PROFILE_CONTAINER_PATTERN = (profile: string) => new RegExp(`^eureka-${profile}`);
export const MANAGEMENT_CONTAINER_PATTERN = /^eureka-mgr-/;
export const MODULE_CONTAINER_PATTERN = (profile: string) =>
  new RegExp(`^eureka-${profile}-[a-z]+-[a-z]+(-[a-z]{3,})?$`);
export const SIDECAR_CONTAINER_PATTERN = (profile: string) =>
  new RegExp(`^eureka-${profile}-[a-z]+-[a-z]+(-[a-z]{3,})?-sc$`);
export const SINGLE_MODULE_OR_SIDECAR_CONTAINER_PATTERN = (profile: string, moduleName: string) =>
  new RegExp(`^(eureka-${profile}-)(${moduleName}|${moduleName}-sc)$`);
export const SINGLE_UI_CONTAINER_PATTERN = (tenant: string) => `eureka-platform-complete-ui-${tenant}`;

// Other regexp patterns
export const VAULT_ROOT_TOKEN_PATTERN = 'init.sh: Root VAULT TOKEN is:';
export const COLON_DELIMITED_PATTERN = /.*:/;
export const MODULE_ID_PATTERN = /^([a-z_-]+)([\d_.-]+)([-\w.]+)$/;
export const NEW_LINE_PATTERN = /[\r\n\s-]+/;
export const PROTOCOL_PATTERN = /^[a-zA-Z]+:\/\//;

// System container names
export const DOZZLE_CONTAINER = 'dozzle';
export const POSTGRESQL_CONTAINER = 'postgres';
export const KAFKA_CONTAINER = 'kafka';
export const KAFKA_TOOLS_CONTAINER = 'kafka-tools';
export const KEYCLOAK_PROXY_CONTAINER = 'keycloak';
export const KEYCLOAK_CONTAINER = 'keycloak-internal';
export const KONG_CONTAINER = 'kong';
export const VAULT_CONTAINER = 'vault';
export const OPENSEARCH_CONTAINER = 'opensearch';
export const MINIO_CONTAINER = 'minio';
export const CREATE_BUCKETS_CONTAINER = 'createbuckets';
export const FTP_SERVER_CONTAINER = 'ftp-server';

// Keycloak properties
export const KEYCLOAK_ADMIN_CLIENT = 'admin-cli';
export const KEYCLOAK_ADMIN_USERNAME = 'admin';
export const KEYCLOAK_ADMIN_PASSWORD = 'admin';
export const KEYCLOAK_MASTER_REALM = 'master';
export const KEYCLOAK_MASTER_REALM_ACCESS_TOKEN_LIFESPAN = 3600;
export const KEYCLOAK_TENANT_REALM_ACCESS_TOKEN_LIFESPAN = 3600;

// System container ports
export const KONG_PORT = '8000';
export const KONG_ADMIN_PORT = '8001';
export const VAULT_SERVER_PORT = '8200';

// System container internal endpoints
export const KAFKA_TCP = 'kafka.eureka:9092';
export const VAULT_HTTP = 'http://vault.eureka:8200';
export const KEYCLOAK_HTTP = 'http://keycloak.eureka:8080';

// System container external endpoints
export const KONG_EXTERNAL_HTTP = 'http://localhost:8000';
export const KEYCLOAK_EXTERNAL_HTTP = 'http://keycloak.eureka:8080';

// Backend modules
export const MOD_SEARCH_MODULE = 'mod-search';
export const MOD_DATA_EXPORT_WORKER_MODULE = 'mod-data-export-worker';

// Kafka consumer group properties
export const CONSUMER_GROUP_SUFFIX = 'mod-roles-keycloak-capability-group';
export const ERR_NO_ACTIVE_MEMBERS =
  "Consumer group 'folio-mod-roles-keycloak-capability-group' has no active members.";
export const ERR_REBALANCING =
  "Consumer group 'folio-mod-roles-keycloak-capability-group' is rebalancing.";
export const ERR_TIMEOUT_EXCEPTION = 'TimeoutException';

// Container Types
export const MANAGEMENT = 'management';
export const MODULE = 'module';
export const SIDECAR = 'sidecar';

export function getContainerTypes(): string[] {
  return [MODULE, SIDECAR, MANAGEMENT];
}

// Tenant Types
export type TenantType = '' | 'default' | 'central' | 'member';
export const ALL: TenantType = '';
export const DEFAULT: TenantType = 'default';
export const CENTRAL: TenantType = 'central';
export const MEMBER: TenantType = 'member';

export function getTenantTypes(): TenantType[] {
  return [CENTRAL, MEMBER];
}

// Keycloak Grant Types
export type KeycloakGrantType = 'client_credentials' | 'password';
export const CLIENT_CREDENTIALS: KeycloakGrantType = 'client_credentials';
export const PASSWORD: KeycloakGrantType = 'password';

// Token Types
export const DEFAULT_TOKEN = 'tenant';
export const MASTER_CUSTOM_TOKEN = 'master-custom';
export const MASTER_ADMIN_CLI_TOKEN = 'master-admin-cli';

export function getTokenTypes(): string[] {
  return [DEFAULT_TOKEN, MASTER_CUSTOM_TOKEN, MASTER_ADMIN_CLI_TOKEN];
}

// Docker Hub & local namespaces
export const SNAPSHOT_NAMESPACE = 'folioci';
export const RELEASE_NAMESPACE = 'folioorg';
export const LOCAL_NAMESPACE = 'foliolocal';

export function getNamespaces(): string[] {
  return [SNAPSHOT_NAMESPACE, RELEASE_NAMESPACE, LOCAL_NAMESPACE];
}

// Required Containers
export function getInitialRequiredContainers(): string[] {
  return [
    DOZZLE_CONTAINER,
    POSTGRESQL_CONTAINER,
    KAFKA_CONTAINER,
    KAFKA_TOOLS_CONTAINER,
    VAULT_CONTAINER,
    KEYCLOAK_PROXY_CONTAINER,
    KEYCLOAK_CONTAINER,
    KONG_CONTAINER,
  ];
}

// Profiles
export const COMBINED_PROFILE = 'combined';
export const COMBINED_NATIVE_PROFILE = 'combined-native';
export const COMBINED_NATIVE_OTEL_PROFILE = 'combined-native-otel';
export const EXPORT_PROFILE = 'export';
export const SEARCH_PROFILE = 'search';
export const EDGE_PROFILE = 'edge';
export const ECS_PROFILE = 'ecs';
export const ECS_SINGLE_PROFILE = 'ecs-single';
export const ECS_MIGRATION_PROFILE = 'ecs-migration';
export const IMPORT_PROFILE = 'import';

export function getProfiles(): string[] {
  return [
    COMBINED_PROFILE,
    COMBINED_NATIVE_PROFILE,
    COMBINED_NATIVE_OTEL_PROFILE,
    EXPORT_PROFILE,
    SEARCH_PROFILE,
    EDGE_PROFILE,
    ECS_PROFILE,
    ECS_SINGLE_PROFILE,
    ECS_MIGRATION_PROFILE,
    IMPORT_PROFILE,
  ];
}

export function getDefaultProfile(): string {
  return COMBINED_PROFILE;
}
