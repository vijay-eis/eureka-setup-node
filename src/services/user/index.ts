import { Action } from '../../action';
import { HTTPClientRunner } from '../../clients/http';
import * as constants from '../../constants';
import * as fields from '../../fields';
import { secureApplicationJSONHeaders, secureTenantApplicationJSONHeaders, getString, getStringSlice } from '../../helpers';
import logger from '../../logger';

export interface UserProcessor {
  createUsers(tenantName: string, consortiumName: string, accessToken: string): Promise<void>;
  removeUsers(tenantName: string, accessToken: string): Promise<void>;
}

export class UserService implements UserProcessor {
  constructor(
    private readonly action: Action,
    private readonly httpClient: HTTPClientRunner,
  ) {}

  private getURL(): string {
    return this.action.getRequestURL(constants.KONG_PORT, '');
  }

  async createUsers(
    tenantName: string,
    consortiumName: string,
    accessToken: string,
  ): Promise<void> {
    const users = this.action.configUsers;
    for (const [username, userConfig] of Object.entries(users)) {
      const uc = userConfig as Record<string, unknown>;
      const userTenant = getString(uc, fields.USERS_TENANT_ENTRY);
      const userConsortium = getString(uc, fields.USERS_CONSORTIUM_ENTRY);

      if (userTenant && userTenant !== tenantName) continue;
      if (userConsortium && userConsortium !== consortiumName) continue;

      await this.createUser(tenantName, username, uc, accessToken);
    }
  }

  private async createUser(
    tenantName: string,
    username: string,
    userConfig: Record<string, unknown>,
    accessToken: string,
  ): Promise<void> {
    const url = `${this.getURL()}/users`;
    const headers = secureTenantApplicationJSONHeaders(tenantName, accessToken);
    const password = getString(userConfig, fields.USERS_PASSWORD_ENTRY) || 'admin';
    const firstName = getString(userConfig, fields.USERS_FIRST_NAME_ENTRY);
    const lastName = getString(userConfig, fields.USERS_LAST_NAME_ENTRY);

    logger.info(this.action.name, { text: `Creating user: ${username} in tenant: ${tenantName}` });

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

    const createResponse = await this.httpClient.post<{ id: string }>(url, headers, createReq);

    const setPasswordURL = `${this.getURL()}/authn/credentials`;
    await this.httpClient.post(setPasswordURL, headers, {
      userId: createResponse.id,
      username,
      password,
    });
  }

  async removeUsers(tenantName: string, accessToken: string): Promise<void> {
    const url = `${this.getURL()}/users?limit=1000&query=type==patron`;
    const headers = secureTenantApplicationJSONHeaders(tenantName, accessToken);

    const response = await this.httpClient.get<{ users: Array<{ id: string; username: string }> }>(
      url,
      headers,
    );
    const users = response.users || [];

    for (const user of users) {
      logger.info(this.action.name, { text: `Removing user: ${user.username}` });
      await this.httpClient.delete(`${this.getURL()}/users/${user.id}`, headers);
    }
  }
}
