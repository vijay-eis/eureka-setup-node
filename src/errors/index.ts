export class EurekaError extends Error {
  constructor(message: string, public readonly cause?: Error) {
    super(message);
    this.name = 'EurekaError';
  }
}

export class NotFoundError extends EurekaError {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}

export class InvalidInputError extends EurekaError {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidInputError';
  }
}

export class TimeoutError extends EurekaError {
  constructor(message: string) {
    super(message);
    this.name = 'TimeoutError';
  }
}

export class NotReadyError extends EurekaError {
  constructor(message: string) {
    super(message);
    this.name = 'NotReadyError';
  }
}

export class UnauthorizedError extends EurekaError {
  constructor(message: string) {
    super(message);
    this.name = 'UnauthorizedError';
  }
}

export class ConfigMissingError extends EurekaError {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigMissingError';
  }
}

export class DeploymentFailedError extends EurekaError {
  constructor(message: string) {
    super(message);
    this.name = 'DeploymentFailedError';
  }
}

export class HTTPError extends EurekaError {
  constructor(
    public readonly statusCode: number,
    public readonly method: string,
    public readonly url: string,
  ) {
    super(`request failed with status ${statusCode} for URL: ${method} ${url}`);
    this.name = 'HTTPError';
  }
}

// Validation errors
export function actionNil(): Error {
  return new EurekaError('action cannot be nil');
}

export function loggerNil(): Error {
  return new EurekaError('logger cannot be nil');
}

export function requiredParameterMissing(param: string): Error {
  return new InvalidInputError(`${param} parameter required`);
}

// HTTP errors
export function pingFailed(url: string, err: Error): Error {
  return new EurekaError(`failed to ping ${url}: ${err.message}`, err);
}

export function pingFailedWithStatus(url: string, statusCode: number): Error {
  return new EurekaError(`failed to ping ${url}: received status code ${statusCode}`);
}

export function requestFailed(statusCode: number, method: string, url: string): HTTPError {
  return new HTTPError(statusCode, method, url);
}

// Action errors
export function unsupportedPlatform(platform: string, address: string): Error {
  return new EurekaError(`unsupported ${platform} platform for ${address}`);
}

export function gatewayURLConstructFailed(platform: string, err: Error): Error {
  return new EurekaError(`failed to construct a gateway url for ${platform} platform: ${err.message}`, err);
}

export function noFreeTCPPort(portStart: number, portEnd: number): Error {
  return new EurekaError(`failed to find free TCP ports in range: ${portStart}-${portEnd}`);
}

export function hostnameNotReachable(hostname: string, err: Error): Error {
  return new EurekaError(`check if hostname exists in /etc/hosts: ${hostname}: ${err.message}`, err);
}

// AWS errors
export function awsConfigLoadFailed(err: Error): Error {
  return new EurekaError(`failed to load AWS config: ${err.message}`, err);
}

export function ecrAuthFailed(err: Error): Error {
  return new UnauthorizedError(`failed to get ECR authorization token: ${err.message}`);
}

export function ecrNoAuthData(): Error {
  return new UnauthorizedError('no authorization data from ECR');
}

export function ecrTokenNil(): Error {
  return new UnauthorizedError('ECR authorization token is nil');
}

export function ecrTokenDecodeFailed(err: Error): Error {
  return new UnauthorizedError(`failed to decode ECR authorization token: ${err.message}`);
}

export function ecrInvalidTokenFormat(): Error {
  return new UnauthorizedError('invalid ECR authorization token format');
}

// Consortium errors
export function consortiumMissingCentralTenant(consortiumName: string): Error {
  return new ConfigMissingError(`consortium ${consortiumName} does not contain a central tenant`);
}

// File errors
export function notRegularFile(fileName: string): Error {
  return new InvalidInputError(`${fileName} is not a regular file`);
}

// Git errors
export function cloneFailed(repoLabel: string, err: Error): Error {
  return new EurekaError(`failed to clone repository ${repoLabel}: ${err.message}`, err);
}

// Kafka errors
export function kafkaNotReady(err: Error): Error {
  return new NotReadyError(`kafka not ready: ${err.message}`);
}

export function kafkaBrokerAPIFailed(): Error {
  return new NotReadyError('no output from Kafka broker API');
}

export function consumerGroupRebalanceTimeout(consumerGroup: string, err: Error): Error {
  return new TimeoutError(`consumer group ${consumerGroup} rebalance exceeded: ${err.message}`);
}

export function consumerGroupPollTimeout(consumerGroup: string, maxRetries: number): Error {
  return new TimeoutError(
    `consumer group ${consumerGroup} polling exceeded maximum retries (${maxRetries})`,
  );
}

export function containerCommandFailed(stderr: string): Error {
  return new EurekaError(`failed to execute container command, stderr: ${stderr}`);
}

// Keycloak errors
export function accessTokenNotFound(requestURL: string): Error {
  return new NotFoundError(`access token from response: ${requestURL}`);
}

export function clientNotFound(clientID: string): Error {
  return new NotFoundError(`expected exactly 1 client with id ${clientID}`);
}

export function roleNotFound(roleName: string): Error {
  return new NotFoundError(`expected exactly 1 role with name ${roleName}`);
}

export function userNotFound(username: string, tenantName: string): Error {
  return new NotFoundError(`user ${username} in tenant ${tenantName}`);
}

// Kong errors
export function kongRoutesNotReady(expected: number): Error {
  return new NotReadyError(`kong routes ${expected}`);
}

export function kongAdminAPIFailed(statusCode: number, status: string): Error {
  return new EurekaError(`kong admin API failed: ${statusCode} ${status}`);
}

// Application errors
export function applicationNotFound(applicationName: string): Error {
  return new NotFoundError(`failed to find the latest application for ${applicationName} profile`);
}

// Module errors
export function modulesNotDeployed(expectedModules: number): Error {
  return new EurekaError(`${expectedModules} modules not deployed`);
}

export function moduleNotReady(moduleName: string): Error {
  return new NotReadyError(`module ${moduleName}`);
}

export function modulePullFailed(imageName: string, err: Error): Error {
  return new DeploymentFailedError(`failed to pull module image ${imageName}: ${err.message}`);
}

export function sidecarDeployFailed(sidecarName: string, err: Error): Error {
  return new DeploymentFailedError(`failed to deploy sidecar ${sidecarName}: ${err.message}`);
}

export function sidecarVersionNotFound(): Error {
  return new NotFoundError('sidecar version in registry');
}

export function sidecarImageBlank(): Error {
  return new ConfigMissingError('sidecar image is blank');
}

export function localDescriptorNotFound(path: string, moduleName: string): Error {
  return new NotFoundError(`local descriptor ${path} for module ${moduleName}`);
}

export function imageKeyNotSet(imageName: string, fieldName: string): Error {
  return new ConfigMissingError(`cannot run image ${imageName}, key ${fieldName} not set in config`);
}

export function moduleDiscoveryNotFound(moduleName: string): Error {
  return new NotFoundError(`module discovery ${moduleName} in application`);
}

export function moduleDescriptorNotFound(
  moduleName: string,
  moduleVersion: string,
  descriptorPath: string,
): Error {
  return new NotFoundError(
    `module descriptor for ${moduleName}-${moduleVersion} at path ${descriptorPath}`,
  );
}

export function modulePathNotFound(modulePath: string): Error {
  return new EurekaError(`module path does not exist: ${modulePath}`);
}

export function modulePathAccessFailed(modulePath: string, err: Error): Error {
  return new EurekaError(`failed to access module path ${modulePath}: ${err.message}`, err);
}

export function modulePathNotDirectory(modulePath: string): Error {
  return new EurekaError(`module path is not a directory: ${modulePath}`);
}

// Tenant errors
export function tenantNotFound(tenantName: string): Error {
  return new NotFoundError(`tenant ${tenantName} in config`);
}

export function centralTenantNotFound(consortiumName: string): Error {
  return new NotFoundError(`central tenant in consortium ${consortiumName}`);
}

export function tenantNotCreated(tenantName: string): Error {
  return new DeploymentFailedError(`consortium tenant ${tenantName} not created`);
}

// Search errors
export function reindexJobHasErrors(jobErrors: unknown[]): Error {
  return new EurekaError(`reindex job has ${jobErrors.length} error(s): ${JSON.stringify(jobErrors)}`);
}

export function reindexJobIDBlank(): Error {
  return new EurekaError('reindex job id is blank');
}

// Registry errors
export function localInstallFileNotFound(err: Error): Error {
  return new NotFoundError(`failed to find local install file: ${err.message}`);
}

export function farFetchFailed(appID: string, err: Error): Error {
  return new NotFoundError(`failed to fetch application ${appID} from FAR: ${err.message}`);
}

// Version errors
export function versionEmpty(): Error {
  return new InvalidInputError('version cannot be empty');
}

export function notSnapshotVersion(version: string): Error {
  return new InvalidInputError(`${version} is not a SNAPSHOT version with build number`);
}

export function invalidSnapshotFormat(version: string): Error {
  return new InvalidInputError(`${version} has invalid SNAPSHOT version format`);
}

export function invalidBuildNumber(version: string, err: Error): Error {
  return new InvalidInputError(`invalid build number in version ${version}: ${err.message}`);
}

export function accessTokenBlank(): Error {
  return new EurekaError('access token cannot be blank');
}

export function tenantNameBlank(): Error {
  return new EurekaError('tenant name cannot be blank');
}
