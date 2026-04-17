import { Action } from '../../action';
import { ModuleProcessor } from '../module';
import { ManagementService } from '../management';
import * as constants from '../../constants';
import logger from '../../logger';

export interface InterceptModuleProcessor {
  interceptModule(moduleName: string, moduleURL: string, sidecarURL: string): Promise<void>;
  restoreModule(moduleName: string): Promise<void>;
}

export class InterceptModuleService implements InterceptModuleProcessor {
  constructor(
    private readonly action: Action,
    private readonly moduleSvc: ModuleProcessor,
    private readonly managementSvc: ManagementService,
  ) {}

  async interceptModule(
    moduleName: string,
    moduleURL: string,
    sidecarURL: string,
  ): Promise<void> {
    logger.info(this.action.name, { text: `Intercepting module: ${moduleName}` });
    await this.managementSvc.updateModuleDiscovery(
      moduleName,
      this.action.configApplicationVersion,
      moduleURL,
      this.action.keycloakMasterAccessToken,
    );
    logger.info(this.action.name, { text: `Module ${moduleName} intercepted at ${moduleURL}` });
  }

  async restoreModule(moduleName: string): Promise<void> {
    logger.info(this.action.name, { text: `Restoring module: ${moduleName}` });
    await this.moduleSvc.undeployModule(moduleName);
    logger.info(this.action.name, { text: `Module ${moduleName} restored` });
  }
}
