import { Command } from 'commander';
import * as path from 'path';
import { Run } from './run';
import * as constants from '../constants';
import logger from '../logger';

export function deploySystemCommand(run: Run): Command {
  return new Command('deploySystem')
    .alias('system')
    .description('Deploy system containers (Docker Compose).')
    .action(async () => {
      logger.info(run.config.action.name, { text: 'DEPLOYING SYSTEM CONTAINERS' });
      const miscDir = path.join(process.env.HOME || '', constants.CONFIG_DIR, 'misc');
      await run.config.execSvc.execFromDir(
        'docker',
        ['compose', '-f', 'docker-compose.yaml', 'up', '-d', '--remove-orphans'],
        miscDir,
      );
      await sleep(constants.DEPLOY_SYSTEM_WAIT);
      logger.info(run.config.action.name, { text: 'System containers deployed' });
    });
}

export async function deploySystem(run: Run): Promise<void> {
  logger.info(run.config.action.name, { text: 'DEPLOYING SYSTEM CONTAINERS' });
  const miscDir = path.join(process.env.HOME || '', constants.CONFIG_DIR, 'misc');
  const args = ['compose', '-f', 'docker-compose.yaml', 'up', '-d', '--remove-orphans'];
  if (run.config.action.param.onlyRequired) {
    const required = constants.getInitialRequiredContainers();
    args.push('--', ...required);
  }
  await run.config.execSvc.execFromDir('docker', args, miscDir);
  await sleep(constants.DEPLOY_SYSTEM_WAIT);
}

export async function undeploySystem(run: Run): Promise<void> {
  logger.info(run.config.action.name, { text: 'UNDEPLOYING SYSTEM CONTAINERS' });
  const miscDir = path.join(process.env.HOME || '', constants.CONFIG_DIR, 'misc');
  await run.config.execSvc.execFromDir(
    'docker',
    ['compose', '-f', 'docker-compose.yaml', 'down', '-v'],
    miscDir,
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
