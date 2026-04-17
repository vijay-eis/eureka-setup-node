import { ECRClient, GetAuthorizationTokenCommand } from '@aws-sdk/client-ecr';
import * as errors from '../../errors';

export interface AWSProcessor {
  getAuthorizationToken(): Promise<string>;
  getECRNamespace(): string;
}

export class AWSService implements AWSProcessor {
  private readonly ecrClient: ECRClient;

  constructor() {
    this.ecrClient = new ECRClient({ region: process.env.AWS_REGION || 'us-east-1' });
  }

  getECRNamespace(): string {
    return process.env[`AWS_ECR_FOLIO_REPO`] || '';
  }

  async getAuthorizationToken(): Promise<string> {
    try {
      const command = new GetAuthorizationTokenCommand({});
      const response = await this.ecrClient.send(command);

      if (!response.authorizationData || response.authorizationData.length === 0) {
        throw errors.ecrNoAuthData();
      }

      const tokenData = response.authorizationData[0];
      if (!tokenData.authorizationToken) {
        throw errors.ecrTokenNil();
      }

      const decoded = Buffer.from(tokenData.authorizationToken, 'base64').toString('utf-8');
      const parts = decoded.split(':');
      if (parts.length !== 2) {
        throw errors.ecrInvalidTokenFormat();
      }

      return tokenData.authorizationToken;
    } catch (err) {
      if (err instanceof Error && err.name === 'EurekaError') throw err;
      throw errors.ecrAuthFailed(err as Error);
    }
  }
}
