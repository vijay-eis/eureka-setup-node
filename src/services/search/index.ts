import { Action } from '../../action';
import { HTTPClientRunner } from '../../clients/http';
import { ReindexJobResponse } from '../../models';
import * as constants from '../../constants';
import * as errors from '../../errors';
import { secureTenantApplicationJSONHeaders } from '../../helpers';
import logger from '../../logger';

export interface SearchProcessor {
  reindexIndices(tenantName: string, accessToken: string): Promise<void>;
}

export class SearchService implements SearchProcessor {
  constructor(
    private readonly action: Action,
    private readonly httpClient: HTTPClientRunner,
  ) {}

  private getURL(): string {
    return this.action.getRequestURL(constants.KONG_PORT, '');
  }

  async reindexIndices(tenantName: string, accessToken: string): Promise<void> {
    const url = `${this.getURL()}/search/index/indices/reindex`;
    const headers = secureTenantApplicationJSONHeaders(tenantName, accessToken);

    logger.info(this.action.name, { text: `Reindexing indices for tenant: ${tenantName}` });
    const response = await this.httpClient.post<ReindexJobResponse>(url, headers, {
      recreateIndex: true,
      resourceName: 'all',
    });

    if (!response.id) {
      throw errors.reindexJobIDBlank();
    }

    await this.waitForReindexJob(tenantName, response.id, accessToken);
  }

  private async waitForReindexJob(
    tenantName: string,
    jobId: string,
    accessToken: string,
  ): Promise<void> {
    const statusURL = `${this.getURL()}/search/index/indices/reindex/${jobId}`;
    const headers = secureTenantApplicationJSONHeaders(tenantName, accessToken);

    for (let i = 0; i < 30; i++) {
      const status = await this.httpClient.get<ReindexJobResponse>(statusURL, headers);

      if (status.errors && status.errors.length > 0) {
        throw errors.reindexJobHasErrors(status.errors);
      }

      if (status.jobStatus === 'completed') {
        logger.info(this.action.name, { text: `Reindex completed for tenant: ${tenantName}` });
        return;
      }

      logger.debug(this.action.name, { text: `Reindex status: ${status.jobStatus}` });
      await sleep(10_000);
    }

    logger.warn(this.action.name, { text: `Reindex job timed out for tenant: ${tenantName}` });
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
