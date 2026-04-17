import { Action } from '../../action';
import { CommandRunner } from '../../clients/exec';
import * as constants from '../../constants';
import * as errors from '../../errors';
import logger from '../../logger';

export interface KafkaProcessor {
  waitForConsumerGroupReady(consumerGroup: string): Promise<void>;
}

export class KafkaService implements KafkaProcessor {
  constructor(
    private readonly action: Action,
    private readonly execSvc: CommandRunner,
  ) {}

  async waitForConsumerGroupReady(consumerGroup: string): Promise<void> {
    logger.info(this.action.name, { text: `Waiting for consumer group rebalance: ${consumerGroup}` });

    for (let i = 0; i < constants.CONSUMER_GROUP_REBALANCE_RETRIES; i++) {
      try {
        const { stdout } = await this.execSvc.execReturnOutput('docker', [
          'exec',
          constants.KAFKA_TOOLS_CONTAINER,
          'kafka-consumer-groups.sh',
          '--bootstrap-server',
          constants.KAFKA_TCP,
          '--describe',
          '--group',
          consumerGroup,
        ]);

        if (!stdout.includes(constants.ERR_REBALANCING) && !stdout.includes(constants.ERR_NO_ACTIVE_MEMBERS)) {
          logger.info(this.action.name, { text: `Consumer group ready: ${consumerGroup}` });
          return;
        }
        logger.debug(this.action.name, { text: `Consumer group not ready yet: ${consumerGroup}` });
      } catch (err) {
        logger.debug(this.action.name, { text: `Error checking consumer group: ${(err as Error).message}` });
      }

      await sleep(constants.ATTACH_CAPABILITY_SETS_REBALANCE_WAIT);
    }

    throw errors.consumerGroupRebalanceTimeout(
      consumerGroup,
      new Error('max retries exceeded'),
    );
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
