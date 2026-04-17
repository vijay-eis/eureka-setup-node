import * as path from 'path';
import { Run } from './run';
import * as constants from '../constants';
import logger from '../logger';

export async function deployAdditionalSystem(run: Run): Promise<void> {
  logger.info(run.config.action.name, { text: 'DEPLOYING ADDITIONAL SYSTEM CONTAINERS' });
  const miscDir = path.join(process.env.HOME || '', constants.CONFIG_DIR, 'misc');
  await run.config.execSvc.execFromDir(
    'docker',
    ['compose', '-f', 'docker-compose.yaml', 'up', '-d'],
    miscDir,
  );
  await sleep(constants.DEPLOY_ADDITIONAL_SYSTEM_WAIT);
}

export async function undeployAdditionalSystem(run: Run): Promise<void> {
  logger.info(run.config.action.name, { text: 'UNDEPLOYING ADDITIONAL SYSTEM CONTAINERS' });
  const docker = run.config.dockerClient.create();
  const pattern = /^eureka-/;
  const containers = await run.config.dockerClient.listContainers(docker, pattern);
  for (const container of containers) {
    const name = container.Names[0].replace(/^\//, '');
    await run.config.dockerClient.undeployContainer(docker, name);
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
