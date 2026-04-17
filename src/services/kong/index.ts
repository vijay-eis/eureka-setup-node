import { Action } from '../../action';
import { HTTPClientRunner } from '../../clients/http';
import { KongRoutesResponse } from '../../models';
import * as constants from '../../constants';
import * as errors from '../../errors';
import { applicationJSONHeaders } from '../../helpers';
import logger from '../../logger';

export interface KongProcessor {
  pingStatus(): Promise<void>;
  waitForRoutes(expectedCount: number): Promise<void>;
  getRoutes(): Promise<KongRoutesResponse>;
}

export class KongService implements KongProcessor {
  constructor(
    private readonly action: Action,
    private readonly httpClient: HTTPClientRunner,
  ) {}

  private getAdminURL(): string {
    return this.action.getRequestURL(constants.KONG_ADMIN_PORT, '');
  }

  async pingStatus(): Promise<void> {
    const url = `${this.getAdminURL()}/status`;
    await this.httpClient.pingRetry(url);
  }

  async waitForRoutes(expectedCount: number): Promise<void> {
    const url = `${this.getAdminURL()}/routes`;
    const headers = applicationJSONHeaders();

    for (let i = 0; i < constants.KONG_ROUTE_READINESS_MAX_RETRIES; i++) {
      const response = await this.httpClient.get<KongRoutesResponse>(url, headers);
      const count = response.data?.length ?? 0;
      if (count >= expectedCount) {
        logger.info(this.action.name, { text: `Kong routes ready: ${count}` });
        return;
      }
      logger.debug(this.action.name, { text: `Waiting for Kong routes: ${count}/${expectedCount}` });
      await sleep(constants.KONG_READINESS_WAIT);
    }
    throw errors.kongRoutesNotReady(expectedCount);
  }

  async getRoutes(): Promise<KongRoutesResponse> {
    const url = `${this.getAdminURL()}/routes`;
    const headers = applicationJSONHeaders();
    return this.httpClient.get<KongRoutesResponse>(url, headers);
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
