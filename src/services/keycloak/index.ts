import { Action } from '../../action';
import { HTTPClientRunner } from '../../clients/http';
import { VaultClientRunner } from '../../clients/vault';
import {
  KeycloakTokenResponse,
  KeycloakClientsResponse,
  KeycloakRolesResponse,
  KeycloakUsersResponse,
  KeycloakCapabilitySetsResponse,
  KeycloakRole,
  KeycloakCapabilitySet,
} from '../../models';
import * as constants from '../../constants';
import * as errors from '../../errors';
import {
  secureApplicationJSONHeaders,
  secureTenantApplicationJSONHeaders,
  applicationFormURLEncodedHeaders,
  applicationJSONHeaders,
} from '../../helpers';
import logger from '../../logger';
import { ManagementService } from '../management';

export interface KeycloakProcessor {
  getAccessToken(tenantName: string, tokenType: string): Promise<string>;
  getMasterAccessToken(grantType: constants.KeycloakGrantType): Promise<string>;
  createUser(tenantName: string, accessToken: string, user: Record<string, unknown>): Promise<void>;
  createRole(tenantName: string, accessToken: string, role: Record<string, unknown>): Promise<void>;
  attachCapabilitySetsToRole(tenantName: string, accessToken: string, roleId: string, capabilitySetIds: string[]): Promise<void>;
  updatePublicClients(tenantName: string, accessToken: string, platformCompleteURL: string): Promise<void>;
  getRolesWithCapabilitySets(tenantName: string, accessToken: string): Promise<{ role: KeycloakRole; capabilitySets: KeycloakCapabilitySet[] }[]>;
}

export class KeycloakService implements KeycloakProcessor {
  constructor(
    private readonly action: Action,
    private readonly httpClient: HTTPClientRunner,
    private readonly vaultClient: VaultClientRunner,
    private readonly managementSvc: ManagementService,
  ) {}

  private getKeycloakURL(): string {
    return this.action.getRequestURL(constants.KONG_PORT, '');
  }

  async getAccessToken(tenantName: string, tokenType: string): Promise<string> {
    const realm = tenantName;
    let clientId: string;
    let clientSecret: string;

    if (tokenType === constants.MASTER_CUSTOM_TOKEN) {
      clientId = 'supersystem';
      clientSecret = await this.getClientSecret(tenantName, 'supersystem');
    } else if (tokenType === constants.MASTER_ADMIN_CLI_TOKEN) {
      clientId = constants.KEYCLOAK_ADMIN_CLIENT;
      clientSecret = '';
    } else {
      clientId = await this.getLoginClientId(tenantName);
      clientSecret = await this.getClientSecret(tenantName, clientId);
    }

    return this.fetchToken(realm, clientId, clientSecret);
  }

  async getMasterAccessToken(grantType: constants.KeycloakGrantType): Promise<string> {
    const realm = constants.KEYCLOAK_MASTER_REALM;

    if (grantType === constants.CLIENT_CREDENTIALS) {
      const clientSecret = await this.getClientSecret(realm, 'supersystem');
      return this.fetchToken(realm, 'supersystem', clientSecret);
    }

    return this.fetchTokenWithPassword(
      realm,
      constants.KEYCLOAK_ADMIN_CLIENT,
      constants.KEYCLOAK_ADMIN_USERNAME,
      constants.KEYCLOAK_ADMIN_PASSWORD,
    );
  }

  private async fetchToken(realm: string, clientId: string, clientSecret: string): Promise<string> {
    const url = `${this.getKeycloakURL()}/realms/${realm}/protocol/openid-connect/token`;
    const body = new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret,
    }).toString();

    const response = await this.httpClient.post<KeycloakTokenResponse>(
      url,
      applicationFormURLEncodedHeaders(),
      body,
    );

    if (!response.access_token) throw errors.accessTokenNotFound(url);
    return response.access_token;
  }

  private async fetchTokenWithPassword(
    realm: string,
    clientId: string,
    username: string,
    password: string,
  ): Promise<string> {
    const url = `${this.getKeycloakURL()}/realms/${realm}/protocol/openid-connect/token`;
    const body = new URLSearchParams({
      grant_type: 'password',
      client_id: clientId,
      username,
      password,
    }).toString();

    const response = await this.httpClient.post<KeycloakTokenResponse>(
      url,
      applicationFormURLEncodedHeaders(),
      body,
    );

    if (!response.access_token) throw errors.accessTokenNotFound(url);
    return response.access_token;
  }

  private async getLoginClientId(tenantName: string): Promise<string> {
    return `${tenantName}-login-application`;
  }

  private async getClientSecret(tenantName: string, clientId: string): Promise<string> {
    // Get client secret from vault
    if (this.action.vaultRootToken) {
      try {
        const vaultURL = this.action.getRequestURL(constants.VAULT_SERVER_PORT, '');
        const secretData = await this.vaultClient.getSecretKey(
          vaultURL,
          this.action.vaultRootToken,
          `${tenantName}/${clientId}`,
        );
        const secret = secretData['client.secret'];
        if (typeof secret === 'string') return secret;
      } catch (_) {
        // fallback
      }
    }
    return '';
  }

  async createUser(
    tenantName: string,
    accessToken: string,
    userConfig: Record<string, unknown>,
  ): Promise<void> {
    const url = `${this.getKeycloakURL()}/users`;
    const headers = secureTenantApplicationJSONHeaders(tenantName, accessToken);

    const username = String(userConfig.username || '');
    const password = String(userConfig.password || 'admin');
    const firstName = String(userConfig['first-name'] || '');
    const lastName = String(userConfig['last-name'] || '');

    const createReq = {
      username,
      active: true,
      type: 'patron',
      personal: {
        firstName,
        lastName,
        email: `${username}@example.com`,
        preferredContactTypeId: '001',
      },
    };

    logger.info(this.action.name, { text: `Creating user: ${username}` });
    const createResponse = await this.httpClient.post<{ id: string }>(url, headers, createReq);

    const setPasswordURL = `${this.getKeycloakURL()}/users-keycloak/auth/password`;
    await this.httpClient.post(setPasswordURL, headers, {
      userId: createResponse.id,
      username,
      password,
    });

    const roleNames = (userConfig.roles as string[]) || [];
    if (roleNames.length > 0) {
      const roleIds = await this.getRoleIdsByNames(tenantName, accessToken, roleNames);
      await this.httpClient.post(`${this.getKeycloakURL()}/roles-keycloak/users/${createResponse.id}/roles`, headers, {
        userId: createResponse.id,
        roleIds,
      });
    }
  }

  async createRole(
    tenantName: string,
    accessToken: string,
    roleConfig: Record<string, unknown>,
  ): Promise<void> {
    const url = `${this.getKeycloakURL()}/roles`;
    const headers = secureTenantApplicationJSONHeaders(tenantName, accessToken);

    const name = String(roleConfig.name || '');
    const description = String(roleConfig.description || name);

    logger.info(this.action.name, { text: `Creating role: ${name}` });
    await this.httpClient.post(url, headers, { name, description });
  }

  async attachCapabilitySetsToRole(
    tenantName: string,
    accessToken: string,
    roleId: string,
    capabilitySetIds: string[],
  ): Promise<void> {
    const url = `${this.getKeycloakURL()}/roles-keycloak/roles/${roleId}/capability-sets`;
    const headers = secureTenantApplicationJSONHeaders(tenantName, accessToken);
    await this.httpClient.post(url, headers, { roleId, capabilitySetIds });
  }

  async updatePublicClients(
    tenantName: string,
    accessToken: string,
    platformCompleteURL: string,
  ): Promise<void> {
    const clientsURL = `${this.getKeycloakURL()}/realms/${tenantName}/clients?clientId=${tenantName}-login-application`;
    const headers = secureApplicationJSONHeaders(accessToken);

    const clients = await this.httpClient.get<KeycloakClientsResponse>(clientsURL, headers);
    if (!clients || clients.length === 0) {
      logger.warn(this.action.name, { text: `No login client found for tenant ${tenantName}` });
      return;
    }

    const clientId = clients[0].id;
    const updateURL = `${this.getKeycloakURL()}/realms/${tenantName}/clients/${clientId}`;
    await this.httpClient.put(updateURL, headers, {
      rootUrl: platformCompleteURL,
      baseUrl: platformCompleteURL,
      adminUrl: platformCompleteURL,
      redirectUris: [`${platformCompleteURL}/*`],
      webOrigins: [platformCompleteURL],
      authorizationServicesEnabled: false,
      serviceAccountsEnabled: false,
      attributes: {},
    });
  }

  private async getRoleIdsByNames(
    tenantName: string,
    accessToken: string,
    roleNames: string[],
  ): Promise<string[]> {
    const url = `${this.getKeycloakURL()}/roles?limit=1000`;
    const headers = secureTenantApplicationJSONHeaders(tenantName, accessToken);
    const response = await this.httpClient.get<KeycloakRolesResponse>(url, headers);
    const roles = response.roles || [];

    return roleNames.map((name) => {
      const role = roles.find((r) => r.name === name);
      if (!role) throw errors.roleNotFound(name);
      return role.id;
    });
  }

  async getRolesWithCapabilitySets(
    tenantName: string,
    accessToken: string,
  ): Promise<{ role: KeycloakRole; capabilitySets: KeycloakCapabilitySet[] }[]> {
    const rolesURL = `${this.getKeycloakURL()}/roles?limit=1000`;
    const headers = secureTenantApplicationJSONHeaders(tenantName, accessToken);
    const rolesResponse = await this.httpClient.get<KeycloakRolesResponse>(rolesURL, headers);
    const roles = rolesResponse.roles || [];

    const result = [];
    for (const role of roles) {
      const csURL = `${this.getKeycloakURL()}/roles-keycloak/roles/${role.id}/capability-sets?limit=1000`;
      const csResponse = await this.httpClient.get<KeycloakCapabilitySetsResponse>(csURL, headers);
      result.push({ role, capabilitySets: csResponse.capabilitySets || [] });
    }
    return result;
  }
}
