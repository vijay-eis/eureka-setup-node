import { Action } from '../../action';
import { HTTPClientRunner } from '../../clients/http';
import {
  TenantsResponse,
  TenantCreateRequest,
  TenantEntitlementRequest,
  TenantEntitlementResponse,
  ApplicationCreateRequest,
  ApplicationsResponse,
  ModuleDiscoveryRequest,
  ModuleDiscoveryResponse,
} from '../../models';
import * as constants from '../../constants';
import {
  secureApplicationJSONHeaders,
  secureTenantApplicationJSONHeaders,
  applicationJSONHeaders,
} from '../../helpers';
import logger from '../../logger';
import { TenantService } from '../tenant';

export interface ManagementProcessor {
  getTenants(consortiumName: string, tenantType: constants.TenantType): Promise<unknown[]>;
  createTenant(tenantName: string, description: string, accessToken: string): Promise<void>;
  removeTenant(tenantName: string, accessToken: string): Promise<void>;
  createTenantEntitlement(
    tenantName: string,
    applicationIds: string[],
    accessToken: string,
  ): Promise<void>;
  removeTenantEntitlement(
    tenantName: string,
    applicationIds: string[],
    accessToken: string,
  ): Promise<void>;
  createApplication(app: ApplicationCreateRequest, accessToken: string): Promise<void>;
  getApplication(appName: string, accessToken: string): Promise<Record<string, unknown> | null>;
  updateModuleDiscovery(
    moduleName: string,
    moduleVersion: string,
    location: string,
    accessToken: string,
  ): Promise<void>;
}

export class ManagementService implements ManagementProcessor {
  constructor(
    private readonly action: Action,
    private readonly httpClient: HTTPClientRunner,
    private readonly tenantSvc: TenantService,
  ) {}

  private getManagementURL(): string {
    return this.action.getRequestURL(constants.KONG_PORT, '');
  }

  async getTenants(consortiumName: string, tenantType: constants.TenantType): Promise<unknown[]> {
    const url = `${this.getManagementURL()}/tenants?limit=1000`;
    const headers = secureApplicationJSONHeaders(this.action.keycloakMasterAccessToken);

    const response = await this.httpClient.get<TenantsResponse>(url, headers);
    const tenants = response.tenants || [];

    if (!consortiumName || consortiumName === constants.NONE_CONSORTIUM) {
      return tenants.filter((t) => {
        if (tenantType === constants.CENTRAL) return false;
        if (tenantType === constants.MEMBER) return true;
        return true;
      });
    }

    return tenants;
  }

  async createTenant(
    tenantName: string,
    description: string,
    accessToken: string,
  ): Promise<void> {
    const url = `${this.getManagementURL()}/tenants`;
    const headers = secureApplicationJSONHeaders(accessToken);
    const req: TenantCreateRequest = { name: tenantName, description };
    logger.info(this.action.name, { text: `Creating tenant: ${tenantName}` });
    await this.httpClient.post(url, headers, req);
  }

  async removeTenant(tenantName: string, accessToken: string): Promise<void> {
    const tenantsURL = `${this.getManagementURL()}/tenants?limit=1000`;
    const headers = secureApplicationJSONHeaders(accessToken);
    const response = await this.httpClient.get<TenantsResponse>(tenantsURL, headers);
    const tenant = (response.tenants || []).find((t) => t.name === tenantName);

    if (!tenant) {
      logger.warn(this.action.name, { text: `Tenant not found: ${tenantName}` });
      return;
    }

    await this.httpClient.delete(`${this.getManagementURL()}/tenants/${tenant.id}`, headers);
    logger.info(this.action.name, { text: `Removed tenant: ${tenantName}` });
  }

  async createTenantEntitlement(
    tenantName: string,
    applicationIds: string[],
    accessToken: string,
  ): Promise<void> {
    const tenantsURL = `${this.getManagementURL()}/tenants?limit=1000`;
    const headers = secureApplicationJSONHeaders(accessToken);
    const response = await this.httpClient.get<TenantsResponse>(tenantsURL, headers);
    const tenant = (response.tenants || []).find((t) => t.name === tenantName);

    if (!tenant) throw new Error(`Tenant not found: ${tenantName}`);

    const url = `${this.getManagementURL()}/entitlements`;
    const req: TenantEntitlementRequest = {
      tenantId: tenant.id,
      applications: applicationIds,
    };
    logger.info(this.action.name, { text: `Creating entitlement for tenant: ${tenantName}` });
    await this.httpClient.post<TenantEntitlementResponse>(url, headers, req);
  }

  async removeTenantEntitlement(
    tenantName: string,
    applicationIds: string[],
    accessToken: string,
  ): Promise<void> {
    const tenantsURL = `${this.getManagementURL()}/tenants?limit=1000`;
    const headers = secureApplicationJSONHeaders(accessToken);
    const response = await this.httpClient.get<TenantsResponse>(tenantsURL, headers);
    const tenant = (response.tenants || []).find((t) => t.name === tenantName);

    if (!tenant) return;

    const url = `${this.getManagementURL()}/entitlements/${tenant.id}`;
    const req: TenantEntitlementRequest = {
      tenantId: tenant.id,
      applications: applicationIds,
    };
    await this.httpClient.delete(url, headers, req);
  }

  async createApplication(app: ApplicationCreateRequest, accessToken: string): Promise<void> {
    const url = `${this.getManagementURL()}/applications`;
    const headers = secureApplicationJSONHeaders(accessToken);
    logger.info(this.action.name, { text: `Creating application: ${app.id}` });
    await this.httpClient.post(url, headers, app);
  }

  async getApplication(
    appName: string,
    accessToken: string,
  ): Promise<Record<string, unknown> | null> {
    const url = `${this.getManagementURL()}/applications?limit=1000`;
    const headers = secureApplicationJSONHeaders(accessToken);
    const response = await this.httpClient.get<ApplicationsResponse>(url, headers);
    const apps = response.applicationDescriptors || [];
    return (
      (apps.find((a) => {
        const name = String(a.name || '');
        return name === appName;
      }) as Record<string, unknown>) || null
    );
  }

  async updateModuleDiscovery(
    moduleName: string,
    moduleVersion: string,
    location: string,
    accessToken: string,
  ): Promise<void> {
    const url = `${this.getManagementURL()}/modules/discovery`;
    const headers = secureApplicationJSONHeaders(accessToken);
    const req: ModuleDiscoveryRequest = {
      discovery: [{ id: `${moduleName}-${moduleVersion}`, name: moduleName, version: moduleVersion, location }],
    };
    await this.httpClient.post(url, headers, req);
  }
}
