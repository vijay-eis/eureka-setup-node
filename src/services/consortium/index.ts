import { Action } from '../../action';
import { HTTPClientRunner } from '../../clients/http';
import {
  ConsortiumCreateRequest,
  ConsortiumResponse,
  ConsortiumTenantCreateRequest,
  ConsortiumTenantsResponse,
  ConsortiumTenantStatus,
  CentralOrderingSettingRequest,
} from '../../models';
import * as constants from '../../constants';
import * as fields from '../../fields';
import { secureApplicationJSONHeaders, secureTenantApplicationJSONHeaders, getBool, getString } from '../../helpers';
import logger from '../../logger';
import { UserService } from '../user';

export interface ConsortiumProcessor {
  createConsortium(consortiumName: string, accessToken: string): Promise<void>;
  addTenantToConsortium(consortiumId: string, tenantName: string, isCentral: boolean, accessToken: string): Promise<void>;
  enableCentralOrdering(consortiumId: string, tenantName: string, accessToken: string): Promise<void>;
  getCentralTenant(consortiumName: string): Promise<string>;
}

export class ConsortiumService implements ConsortiumProcessor {
  constructor(
    private readonly action: Action,
    private readonly httpClient: HTTPClientRunner,
    private readonly userSvc: UserService,
  ) {}

  private getURL(): string {
    return this.action.getRequestURL(constants.KONG_PORT, '');
  }

  async createConsortium(consortiumName: string, accessToken: string): Promise<void> {
    const config = this.action.configConsortiums[consortiumName] as Record<string, unknown>;
    if (!config) return;

    const shouldCreate = getBool(config, fields.CONSORTIUM_CREATE_CONSORTIUM_ENTRY);
    if (!shouldCreate) return;

    const url = `${this.getURL()}/consortia`;
    const headers = secureApplicationJSONHeaders(accessToken);
    const req: ConsortiumCreateRequest = { id: consortiumName, name: consortiumName };

    logger.info(this.action.name, { text: `Creating consortium: ${consortiumName}` });
    await this.httpClient.post(url, headers, req);
  }

  async addTenantToConsortium(
    consortiumId: string,
    tenantName: string,
    isCentral: boolean,
    accessToken: string,
  ): Promise<void> {
    const url = `${this.getURL()}/consortia/${consortiumId}/tenants`;
    const headers = secureApplicationJSONHeaders(accessToken);

    const req: ConsortiumTenantCreateRequest = {
      id: tenantName,
      code: tenantName,
      name: tenantName,
      isCentral: isCentral ? 1 : 0,
    };

    logger.info(this.action.name, { text: `Adding tenant ${tenantName} to consortium ${consortiumId}` });
    await this.httpClient.post(url, headers, req);
  }

  async enableCentralOrdering(
    consortiumId: string,
    tenantName: string,
    accessToken: string,
  ): Promise<void> {
    const config = this.action.configConsortiums[consortiumId] as Record<string, unknown>;
    if (!config) return;

    const shouldEnable = getBool(config, fields.CONSORTIUM_ENABLE_CENTRAL_ORDERING_ENTRY);
    if (!shouldEnable) return;

    const url = `${this.getURL()}/consortia/${consortiumId}/settings`;
    const headers = secureTenantApplicationJSONHeaders(tenantName, accessToken);

    const req: CentralOrderingSettingRequest = {
      key: 'centralOrderingEnabled',
      value: 'true',
    };

    logger.info(this.action.name, { text: `Enabling central ordering for consortium: ${consortiumId}` });
    await this.httpClient.post(url, headers, req);
  }

  async getCentralTenant(consortiumName: string): Promise<string> {
    const configConsortiums = this.action.configConsortiums;
    for (const [tenantName, tenantConfig] of Object.entries(this.action.configTenants)) {
      const tc = tenantConfig as Record<string, unknown>;
      const consortium = getString(tc, fields.TENANTS_CONSORTIUM_ENTRY);
      const isCentral = getBool(tc, fields.TENANTS_CENTRAL_TENANT_ENTRY);
      if (consortium === consortiumName && isCentral) {
        return tenantName;
      }
    }
    throw new Error(`No central tenant found for consortium: ${consortiumName}`);
  }
}
