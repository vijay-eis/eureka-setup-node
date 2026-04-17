import Dockerode from 'dockerode';
import { Action, getGatewayURLTemplate, Param, defaultParam } from '../action';
import { RunConfig, createRunConfig } from '../runconfig';
import { loadConfig, isSet } from '../config';
import * as constants from '../constants';
import * as fields from '../fields';
import { getString, hasTenant } from '../helpers';
import logger from '../logger';

export class Run {
  readonly config: RunConfig;

  constructor(config: RunConfig) {
    this.config = config;
  }

  async pingKongStatus(): Promise<void> {
    const url = this.config.action.getRequestURL(constants.KONG_ADMIN_PORT, '/status');
    await this.config.httpClient.pingRetry(url);
  }

  async consortiumPartition(
    fn: (consortiumName: string, tenantType: constants.TenantType) => Promise<void>,
  ): Promise<void> {
    if (!isSet(fields.CONSORTIUMS)) {
      await fn(constants.NONE_CONSORTIUM, constants.DEFAULT);
      return;
    }
    for (const consortiumName of Object.keys(this.config.action.configConsortiums)) {
      for (const tenantType of constants.getTenantTypes()) {
        await fn(consortiumName, tenantType);
      }
    }
  }

  async tenantPartition(
    consortiumName: string,
    tenantType: constants.TenantType,
    fn: (tenantName: string, tenantDescription: string) => Promise<void>,
  ): Promise<void> {
    await this.setVaultRootTokenIntoContext();
    await this.setKeycloakMasterAccessTokenIntoContext(constants.CLIENT_CREDENTIALS);

    const tenants = await this.config.managementSvc.getTenants(consortiumName, tenantType);

    for (const value of tenants) {
      const entry = value as Record<string, unknown>;
      const configTenant = getString(entry, 'name');
      if (!hasTenant(configTenant, this.config.action.configTenants)) continue;
      await this.setKeycloakAccessTokenIntoContext(configTenant);
      const configDescription = getString(entry, 'description');
      await fn(configTenant, configDescription);
    }
  }

  async checkDeployedModuleReadiness(
    moduleType: string,
    modules: Record<string, number>,
  ): Promise<void> {
    const promises = Object.entries(modules).map(([moduleName, port]) =>
      this.config.moduleSvc.checkModuleReadiness(moduleName, port),
    );
    await Promise.all(promises);
    logger.info(this.config.action.name, { text: 'All modules are ready', type: moduleType });
  }

  async setVaultRootTokenIntoContext(): Promise<void> {
    if (this.config.action.vaultRootToken) return;
    const token = await this.getVaultRootToken();
    this.config.action.vaultRootToken = token;
  }

  async setKeycloakMasterAccessTokenIntoContext(
    grantType: constants.KeycloakGrantType,
  ): Promise<void> {
    const token = await this.config.keycloakSvc.getMasterAccessToken(grantType);
    this.config.action.keycloakMasterAccessToken = token;
  }

  async setKeycloakAccessTokenIntoContext(tenantName: string): Promise<void> {
    const tokenType = this.config.action.param.tokenType || constants.DEFAULT_TOKEN;
    const token = await this.config.keycloakSvc.getAccessToken(tenantName, tokenType);
    this.config.action.keycloakAccessToken = token;
  }

  async getVaultRootToken(): Promise<string> {
    const docker = this.config.dockerClient.create();
    const logs = await this.config.dockerClient.getContainerLogs(
      docker,
      constants.VAULT_CONTAINER,
    );
    const lines = logs.split('\n');
    for (const line of lines) {
      if (line.includes(constants.VAULT_ROOT_TOKEN_PATTERN)) {
        const parts = line.split(constants.VAULT_ROOT_TOKEN_PATTERN);
        if (parts.length >= 2) {
          return parts[parts.length - 1].trim();
        }
      }
    }
    throw new Error('Vault root token not found in container logs');
  }
}

export async function createRun(name: string, params: Param, config: Record<string, unknown>): Promise<Run> {
  const gatewayURLTemplate = await getGatewayURLTemplate(name);
  const action = new Action(name, gatewayURLTemplate, params, config);
  const runConfig = createRunConfig(action);
  return new Run(runConfig);
}
