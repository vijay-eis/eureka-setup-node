import axios, {
  AxiosInstance,
  AxiosRequestConfig,
  InternalAxiosRequestConfig,
  AxiosResponse,
} from 'axios';
import axiosRetry from 'axios-retry';
import * as constants from '../../constants';
import * as errors from '../../errors';
import { dumpRequest, dumpResponse, dumpRequestJSON } from '../../helpers';

export interface HTTPClientRunner {
  get<T>(url: string, headers: Record<string, string>): Promise<T>;
  getRetry<T>(url: string, headers: Record<string, string>): Promise<T>;
  getRawBytes(url: string, headers: Record<string, string>): Promise<Buffer>;
  post<T>(url: string, headers: Record<string, string>, payload: unknown): Promise<T>;
  postRetry<T>(url: string, headers: Record<string, string>, payload: unknown): Promise<T>;
  put<T>(url: string, headers: Record<string, string>, payload: unknown): Promise<T>;
  putRetry<T>(url: string, headers: Record<string, string>, payload: unknown): Promise<T>;
  delete<T>(url: string, headers: Record<string, string>, payload?: unknown): Promise<T>;
  deleteRetry<T>(url: string, headers: Record<string, string>, payload?: unknown): Promise<T>;
  ping(url: string): Promise<number>;
  pingRetry(url: string): Promise<void>;
}

export class HTTPClient implements HTTPClientRunner {
  private readonly client: AxiosInstance;
  private readonly retryClient: AxiosInstance;
  private readonly pingClient: AxiosInstance;

  constructor() {
    this.client = axios.create({
      timeout: constants.HTTP_CLIENT_TIMEOUT,
      headers: { [constants.CONTENT_TYPE_HEADER]: constants.APPLICATION_JSON },
    });

    this.retryClient = axios.create({
      timeout: constants.HTTP_CLIENT_TIMEOUT,
      headers: { [constants.CONTENT_TYPE_HEADER]: constants.APPLICATION_JSON },
    });
    axiosRetry(this.retryClient, {
      retries: constants.RETRY_HTTP_CLIENT_RETRY_MAX,
      retryDelay: (retryCount) =>
        Math.min(
          constants.RETRY_HTTP_CLIENT_RETRY_WAIT_MIN * Math.pow(2, retryCount),
          constants.RETRY_HTTP_CLIENT_RETRY_WAIT_MAX,
        ),
      retryCondition: (error) => {
        return axiosRetry.isNetworkError(error) || axiosRetry.isRetryableError(error);
      },
    });

    this.pingClient = axios.create({ timeout: constants.HTTP_CLIENT_PING_TIMEOUT });
    axiosRetry(this.pingClient, {
      retries: constants.RETRY_HTTP_CLIENT_RETRY_MAX,
      retryDelay: axiosRetry.exponentialDelay,
    });

    this.addLoggingInterceptors(this.client);
    this.addLoggingInterceptors(this.retryClient);
  }

  private addLoggingInterceptors(instance: AxiosInstance): void {
    instance.interceptors.request.use((config: InternalAxiosRequestConfig) => {
      dumpRequest(config.method?.toUpperCase() ?? 'GET', config.url ?? '', (config.headers as Record<string, string>) ?? {});
      if (config.data) dumpRequestJSON(config.data);
      return config;
    });
    instance.interceptors.response.use(
      (response: AxiosResponse) => {
        dumpResponse(response.config.method?.toUpperCase() ?? 'GET', response.config.url ?? '', response.status, response.data);
        return response;
      },
      (error) => {
        if (error.response) {
          throw errors.requestFailed(error.response.status, error.config?.method?.toUpperCase() ?? 'GET', error.config?.url ?? '');
        }
        throw error;
      },
    );
  }

  async get<T>(url: string, headers: Record<string, string>): Promise<T> {
    const response = await this.client.get<T>(url, { headers });
    return response.data;
  }

  async getRetry<T>(url: string, headers: Record<string, string>): Promise<T> {
    const response = await this.retryClient.get<T>(url, { headers });
    return response.data;
  }

  async getRawBytes(url: string, headers: Record<string, string>): Promise<Buffer> {
    const response = await this.client.get<Buffer>(url, {
      headers,
      responseType: 'arraybuffer',
    });
    return response.data;
  }

  async post<T>(url: string, headers: Record<string, string>, payload: unknown): Promise<T> {
    const config: AxiosRequestConfig = { headers };
    const response = await this.client.post<T>(url, payload, config);
    return response.data;
  }

  async postRetry<T>(url: string, headers: Record<string, string>, payload: unknown): Promise<T> {
    const config: AxiosRequestConfig = { headers };
    const response = await this.retryClient.post<T>(url, payload, config);
    return response.data;
  }

  async put<T>(url: string, headers: Record<string, string>, payload: unknown): Promise<T> {
    const config: AxiosRequestConfig = { headers };
    const response = await this.client.put<T>(url, payload, config);
    return response.data;
  }

  async putRetry<T>(url: string, headers: Record<string, string>, payload: unknown): Promise<T> {
    const config: AxiosRequestConfig = { headers };
    const response = await this.retryClient.put<T>(url, payload, config);
    return response.data;
  }

  async delete<T>(url: string, headers: Record<string, string>, payload?: unknown): Promise<T> {
    const config: AxiosRequestConfig = { headers, data: payload };
    const response = await this.client.delete<T>(url, config);
    return response.data;
  }

  async deleteRetry<T>(url: string, headers: Record<string, string>, payload?: unknown): Promise<T> {
    const config: AxiosRequestConfig = { headers, data: payload };
    const response = await this.retryClient.delete<T>(url, config);
    return response.data;
  }

  async ping(url: string): Promise<number> {
    try {
      const response = await this.pingClient.get(url);
      return response.status;
    } catch (err: unknown) {
      if (axios.isAxiosError(err) && err.response) {
        return err.response.status;
      }
      throw errors.pingFailed(url, err as Error);
    }
  }

  async pingRetry(url: string): Promise<void> {
    const statusCode = await this.ping(url);
    if (statusCode !== 200) {
      throw errors.pingFailedWithStatus(url, statusCode);
    }
  }
}
