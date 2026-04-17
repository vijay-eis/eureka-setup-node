import * as path from 'path';
import { Action } from '../../action';
import { CommandRunner } from '../../clients/exec';
import { GitClientRunner } from '../../clients/git';
import { DockerClientRunner } from '../../clients/docker';
import * as constants from '../../constants';
import logger from '../../logger';
import { TenantService } from '../tenant';

export interface UIProcessor {
  deployUI(tenantName: string, platformCompleteURL: string): Promise<void>;
  undeployUI(tenantName: string): Promise<void>;
  buildAndPushUI(namespace: string): Promise<void>;
}

export class UIService implements UIProcessor {
  constructor(
    private readonly action: Action,
    private readonly execSvc: CommandRunner,
    private readonly gitClient: GitClientRunner,
    private readonly dockerClient: DockerClientRunner,
    private readonly tenantSvc: TenantService,
  ) {}

  async deployUI(tenantName: string, platformCompleteURL: string): Promise<void> {
    if (!this.tenantSvc.shouldDeployUI(tenantName)) return;

    const containerName = constants.SINGLE_UI_CONTAINER_PATTERN(tenantName);
    const imageName = await this.dockerClient.forcePullImage(
      this.action.configNamespacePlatformCompleteUI,
      `platform-complete-ui:latest`,
    );

    logger.info(this.action.name, { text: `Deploying UI for tenant: ${tenantName}` });
    const docker = this.dockerClient.create();

    await this.dockerClient.deployContainer(docker, {
      name: containerName,
      config: {
        image: imageName,
        hostname: containerName,
        env: [
          `OKAPI_URL=${platformCompleteURL}`,
          `TENANT_ID=${tenantName}`,
        ],
      },
      hostConfig: {
        networkMode: constants.NETWORK_ID,
        restartPolicy: { name: 'always' },
      },
      pullImage: false,
    });
  }

  async undeployUI(tenantName: string): Promise<void> {
    const containerName = constants.SINGLE_UI_CONTAINER_PATTERN(tenantName);
    const docker = this.dockerClient.create();
    await this.dockerClient.undeployContainer(docker, containerName);
  }

  async buildAndPushUI(namespace: string): Promise<void> {
    const outputDir = constants.PLATFORM_COMPLETE_OUTPUT_DIR;

    logger.info(this.action.name, { text: 'Cloning platform-complete repository' });
    await this.gitClient.cloneOrPull(
      constants.PLATFORM_COMPLETE_REPOSITORY_URL,
      constants.PLATFORM_COMPLETE_LABEL,
      outputDir,
      this.action.configApplicationStripesBranch || constants.STRIPES_BRANCH,
      this.action.param.updateCloned,
    );

    logger.info(this.action.name, { text: 'Building platform-complete UI image' });
    const tag = `platform-complete-ui:${this.action.configApplicationVersion}`;
    await this.dockerClient.buildImage(tag, outputDir);

    logger.info(this.action.name, { text: 'Pushing platform-complete UI image' });
    await this.dockerClient.pushImage(namespace, tag);
  }
}
