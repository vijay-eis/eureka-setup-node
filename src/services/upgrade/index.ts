import { Action } from '../../action';
import { CommandRunner } from '../../clients/exec';
import { ModuleProcessor } from '../module';
import { ManagementService } from '../management';
import * as constants from '../../constants';
import { incrementSnapshotVersion } from '../../helpers';
import logger from '../../logger';

export interface UpgradeModuleProcessor {
  upgradeModule(moduleName: string, modulePath: string): Promise<void>;
}

export class UpgradeModuleService implements UpgradeModuleProcessor {
  constructor(
    private readonly action: Action,
    private readonly execSvc: CommandRunner,
    private readonly moduleSvc: ModuleProcessor,
    private readonly managementSvc: ManagementService,
  ) {}

  async upgradeModule(moduleName: string, modulePath: string): Promise<void> {
    logger.info(this.action.name, { text: `Upgrading module: ${moduleName}` });

    if (!this.action.param.skipModuleArtifact) {
      logger.info(this.action.name, { text: 'Building module artifact' });
      await this.execSvc.execFromDir('mvn', ['clean', 'install', '-DskipTests'], modulePath);
    }

    const currentVersion = this.action.configApplicationVersion;
    const newVersion = incrementSnapshotVersion(currentVersion);

    if (!this.action.param.skipModuleImage) {
      logger.info(this.action.name, { text: `Building Docker image for version: ${newVersion}` });
      await this.execSvc.execFromDir('docker', ['build', '-t', `${moduleName}:${newVersion}`, '.'], modulePath);
    }

    if (!this.action.param.skipModuleDeployment) {
      logger.info(this.action.name, { text: `Redeploying module with version: ${newVersion}` });
      await this.moduleSvc.undeployModule(moduleName);
    }

    if (!this.action.param.skipModuleDiscovery) {
      logger.info(this.action.name, { text: 'Updating module discovery' });
      const location = `http://${moduleName}:${constants.PRIVATE_SERVER_PORT}`;
      await this.managementSvc.updateModuleDiscovery(
        moduleName,
        newVersion,
        location,
        this.action.keycloakMasterAccessToken,
      );
    }

    logger.info(this.action.name, { text: `Module ${moduleName} upgraded to ${newVersion}` });
  }
}
