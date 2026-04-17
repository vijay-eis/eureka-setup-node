import axios from 'axios';
import { HTTPClientRunner } from '../http';

export interface VaultClientRunner {
  getVaultRootToken(vaultUrl: string): Promise<string>;
  getSecretKey(vaultUrl: string, vaultToken: string, secretPath: string): Promise<Record<string, unknown>>;
}

export class VaultClient implements VaultClientRunner {
  constructor(private readonly httpClient: HTTPClientRunner) {}

  async getVaultRootToken(vaultUrl: string): Promise<string> {
    // The root token is extracted from vault container logs - see vault service for implementation
    throw new Error('Use VaultService.getVaultRootTokenFromLogs instead');
  }

  async getSecretKey(
    vaultUrl: string,
    vaultToken: string,
    secretPath: string,
  ): Promise<Record<string, unknown>> {
    const url = `${vaultUrl}/v1/secret/data/${secretPath}`;
    const response = await axios.get<{ data: { data: Record<string, unknown> } }>(url, {
      headers: {
        'X-Vault-Token': vaultToken,
        'Content-Type': 'application/json',
      },
      timeout: 30_000,
    });
    return response.data.data.data;
  }
}
