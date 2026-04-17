import { Run } from './run';
import * as constants from '../constants';
import * as fields from '../fields';
import { getString } from '../helpers';
import logger from '../logger';

export async function createRoles(
  run: Run,
  consortiumName: string,
  tenantType: constants.TenantType,
): Promise<void> {
  logger.info(run.config.action.name, { text: 'CREATING ROLES' });

  await run.tenantPartition(consortiumName, tenantType, async (tenantName) => {
    for (const [roleName, roleConfig] of Object.entries(run.config.action.configRoles)) {
      const rc = roleConfig as Record<string, unknown>;
      const roleTenant = getString(rc, fields.ROLES_TENANT_ENTRY);
      const roleConsortium = getString(rc, fields.ROLES_CONSORTIUM_ENTRY);
      if (roleTenant && roleTenant !== tenantName) continue;
      if (roleConsortium && roleConsortium !== consortiumName) continue;

      await run.config.keycloakSvc.createRole(
        tenantName,
        run.config.action.keycloakAccessToken,
        { name: roleName, description: roleName, ...rc },
      );
    }
  });
}

export async function removeRoles(
  run: Run,
  consortiumName: string,
  tenantType: constants.TenantType,
): Promise<void> {
  logger.info(run.config.action.name, { text: 'REMOVING ROLES' });
  // Role removal would call keycloak API
}
