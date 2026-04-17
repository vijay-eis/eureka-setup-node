import { Action } from '../../action';
import * as constants from '../../constants';
import * as fields from '../../fields';
import { getBool, getString, getStringOrDefault } from '../../helpers';
import logger from '../../logger';

export interface TenantProcessor {
  getTenantConfig(tenantName: string): Record<string, unknown> | null;
  isCentralTenant(tenantName: string): boolean;
  isSingleTenant(tenantName: string): boolean;
  getPlatformCompleteURL(tenantName: string): string;
  getConsortiumForTenant(tenantName: string): string;
}

export class TenantService implements TenantProcessor {
  constructor(private readonly action: Action) {}

  getTenantConfig(tenantName: string): Record<string, unknown> | null {
    const val = this.action.configTenants[tenantName];
    if (!val || typeof val !== 'object') return null;
    return val as Record<string, unknown>;
  }

  isCentralTenant(tenantName: string): boolean {
    const config = this.getTenantConfig(tenantName);
    if (!config) return false;
    return getBool(config, fields.TENANTS_CENTRAL_TENANT_ENTRY);
  }

  isSingleTenant(tenantName: string): boolean {
    const config = this.getTenantConfig(tenantName);
    if (!config) return false;
    return getBool(config, fields.TENANTS_SINGLE_TENANT_ENTRY);
  }

  getPlatformCompleteURL(tenantName: string): string {
    const config = this.getTenantConfig(tenantName);
    if (!config) return '';
    return getString(config, fields.TENANTS_PLATFORM_COMPLETE_URL_ENTRY);
  }

  getConsortiumForTenant(tenantName: string): string {
    const config = this.getTenantConfig(tenantName);
    if (!config) return '';
    return getString(config, fields.TENANTS_CONSORTIUM_ENTRY);
  }

  isECSRequestEnabled(tenantName: string): boolean {
    const config = this.getTenantConfig(tenantName);
    if (!config) return false;
    return getBool(config, fields.TENANTS_ENABLE_ECS_REQUEST_ENTRY);
  }

  shouldDeployUI(tenantName: string): boolean {
    const config = this.getTenantConfig(tenantName);
    if (!config) return false;
    return getBool(config, fields.TENANTS_DEPLOY_UI_ENTRY);
  }
}
