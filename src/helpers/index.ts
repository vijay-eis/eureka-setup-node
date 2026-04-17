import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import * as net from 'net';
import * as dns from 'dns';
import * as semver from 'semver';

import * as constants from '../constants';
import * as fields from '../fields';
import * as errors from '../errors';
import { ContainerResources, PortBinding } from '../models';

// ==================== String Helpers ====================

export function stripModuleVersion(name: string): string {
  const idx = name.lastIndexOf('-');
  if (idx >= 0) {
    return name.substring(0, idx);
  }
  return name;
}

export function filterEmptyLines(input: string): string {
  if (!input) return '';
  const lines = input.split('\n').filter((l) => l.trim() !== '');
  return lines.join('\n');
}

export function isVersionGreater(version1: string, version2: string): boolean {
  const v1 = semver.valid(semver.coerce(version1));
  const v2 = semver.valid(semver.coerce(version2));
  if (!v1 || !v2) return version1 > version2;
  return semver.gt(v1, v2);
}

export function incrementSnapshotVersion(version: string): string {
  if (!version) throw errors.versionEmpty();
  if (!isSnapshot(version)) throw errors.notSnapshotVersion(version);

  const parts = version.split('-SNAPSHOT.');
  if (parts.length !== 2) throw errors.invalidSnapshotFormat(version);

  const baseVersion = parts[0];
  const num = parseInt(parts[1], 10);
  if (isNaN(num)) throw errors.invalidBuildNumber(version, new Error('NaN'));

  return `${baseVersion}-SNAPSHOT.${num + 1}`;
}

export function isSnapshot(version: string): boolean {
  return version.includes('-SNAPSHOT.');
}

export function isFolioNamespace(namespace: string): boolean {
  return namespace === constants.SNAPSHOT_NAMESPACE || namespace === constants.RELEASE_NAMESPACE;
}

export function generateRandomCode(length: number): string {
  const charset = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let code = '';
  for (let i = 0; i < length; i++) {
    code += charset[Math.floor(Math.random() * charset.length)];
  }
  return code;
}

export function sortedMapKeys(m: Record<string, unknown>): string[] {
  return Object.keys(m).sort();
}

export function convertMapKeyToSlice(m: Record<string, unknown>): string[] {
  return Object.keys(m);
}

// ==================== Map Helpers ====================

export function getString(entry: Record<string, unknown>, key: string): string {
  const val = entry[key];
  if (val == null) return '';
  return typeof val === 'string' ? val : '';
}

export function getBool(entry: Record<string, unknown>, key: string): boolean {
  const val = entry[key];
  if (val == null) return false;
  return typeof val === 'boolean' ? val : false;
}

export function getStringOrDefault(
  entry: Record<string, unknown>,
  key: string,
  defaultValue: string,
): string {
  const val = entry[key];
  if (val == null) return defaultValue;
  return typeof val === 'string' ? val : defaultValue;
}

export function getIntOrDefault(
  entry: Record<string, unknown>,
  key: string,
  defaultValue: number,
): number {
  const val = entry[key];
  if (val == null) return defaultValue;
  return typeof val === 'number' ? val : defaultValue;
}

export function getBoolOrDefault(
  entry: Record<string, unknown>,
  key: string,
  defaultValue: boolean,
): boolean {
  const val = entry[key];
  if (val == null) return defaultValue;
  return typeof val === 'boolean' ? val : defaultValue;
}

export function getInt(entry: Record<string, unknown>, key: string): number {
  const val = entry[key];
  if (val == null) return 0;
  return typeof val === 'number' ? val : 0;
}

export function getIntPtr(entry: Record<string, unknown>, key: string): number | undefined {
  const val = entry[key];
  if (val == null) return undefined;
  return typeof val === 'number' ? val : undefined;
}

export function getBoolPtr(entry: Record<string, unknown>, key: string): boolean | undefined {
  const val = entry[key];
  if (val == null) return undefined;
  return typeof val === 'boolean' ? val : undefined;
}

export function getStringSlice(entry: Record<string, unknown>, key: string): string[] {
  const val = entry[key];
  if (!Array.isArray(val)) return [];
  return val.filter((v) => typeof v === 'string') as string[];
}

export function getMap(entry: Record<string, unknown>, key: string): Record<string, unknown> {
  const val = entry[key];
  if (val == null || typeof val !== 'object' || Array.isArray(val)) return {};
  return val as Record<string, unknown>;
}

export function getAnySlice(entry: Record<string, unknown>, key: string): unknown[] {
  const val = entry[key];
  if (!Array.isArray(val)) return [];
  return val;
}

// ==================== Pointer Helpers ====================

export function boolPtr(val: boolean): boolean {
  return val;
}

export function intPtr(val: number): number {
  return val;
}

// ==================== Converter Helpers ====================

const MIB_TO_BYTES = 1024 * 1024;

export function mibToBytes(mib: number): number {
  if (mib < 0) return mib;
  return mib * MIB_TO_BYTES;
}

export function bytesToMib(bytes: number): number {
  return Math.floor(bytes / MIB_TO_BYTES);
}

// ==================== Container Helpers ====================

export function getModuleNetworkConfig(): Record<string, unknown> {
  return {
    EndpointsConfig: {
      [constants.NETWORK_ID]: {
        NetworkID: constants.NETWORK_ID,
        Aliases: [constants.NETWORK_ALIAS],
      },
    },
  };
}

export function getSidecarName(moduleName: string): string {
  return `${moduleName}-sc`;
}

export function createExposedPorts(privateServerPort: number): Record<string, unknown> {
  return {
    [`${privateServerPort}/tcp`]: {},
    [`${constants.PRIVATE_DEBUG_PORT}/tcp`]: {},
  };
}

export function createPortBindings(
  hostServerPort: number,
  hostDebugPort: number,
  privateServerPort: number,
): Record<string, PortBinding[]> {
  return {
    [`${privateServerPort}/tcp`]: [{ hostIp: constants.HOST_IP, hostPort: String(hostServerPort) }],
    [`${constants.PRIVATE_DEBUG_PORT}/tcp`]: [
      { hostIp: constants.HOST_IP, hostPort: String(hostDebugPort) },
    ],
  };
}

export function createResources(isModule: boolean, r: Record<string, unknown>): ContainerResources {
  if (!r || Object.keys(r).length === 0) {
    return createDefaultResources(isModule);
  }

  return {
    cpuCount: getIntOrDefault(r, fields.MODULE_RESOURCE_CPU_COUNT_ENTRY, isModule ? constants.MODULE_CPU : constants.SIDECAR_CPU),
    memoryReservation: mibToBytes(
      getIntOrDefault(r, fields.MODULE_RESOURCE_MEMORY_RESERVATION_ENTRY,
        isModule ? constants.MODULE_MEMORY_RESERVATION : constants.SIDECAR_MEMORY_RESERVATION),
    ),
    memory: mibToBytes(
      getIntOrDefault(r, fields.MODULE_RESOURCE_MEMORY_ENTRY,
        isModule ? constants.MODULE_MEMORY : constants.SIDECAR_MEMORY),
    ),
    memorySwap: mibToBytes(
      getIntOrDefault(r, fields.MODULE_RESOURCE_MEMORY_SWAP_ENTRY,
        isModule ? constants.MODULE_SWAP : constants.SIDECAR_SWAP),
    ),
    oomKillDisable: getBoolOrDefault(r, fields.MODULE_RESOURCE_OOM_KILL_DISABLE_ENTRY, false),
  };
}

function createDefaultResources(isModule: boolean): ContainerResources {
  if (isModule) {
    return {
      cpuCount: constants.MODULE_CPU,
      memoryReservation: mibToBytes(constants.MODULE_MEMORY_RESERVATION),
      memory: mibToBytes(constants.MODULE_MEMORY),
      memorySwap: mibToBytes(constants.MODULE_SWAP),
      oomKillDisable: false,
    };
  }
  return {
    cpuCount: constants.SIDECAR_CPU,
    memoryReservation: mibToBytes(constants.SIDECAR_MEMORY_RESERVATION),
    memory: mibToBytes(constants.SIDECAR_MEMORY),
    memorySwap: mibToBytes(constants.SIDECAR_SWAP),
    oomKillDisable: false,
  };
}

// ==================== Network Helpers ====================

export async function isHostnameReachable(hostname: string): Promise<void> {
  return new Promise((resolve, reject) => {
    dns.lookup(hostname, (err) => {
      if (err) reject(errors.hostnameNotReachable(hostname, err as Error));
      else resolve();
    });
  });
}

export function constructURL(url: string, gatewayURL: string): string {
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${gatewayURL}:${url}`;
}

export function secureOkapiApplicationJSONHeaders(accessToken: string): Record<string, string> {
  if (!accessToken) throw errors.accessTokenBlank();
  return {
    [constants.CONTENT_TYPE_HEADER]: constants.APPLICATION_JSON,
    [constants.OKAPI_TOKEN_HEADER]: accessToken,
  };
}

export function secureOkapiTenantApplicationJSONHeaders(
  tenantName: string,
  accessToken: string,
): Record<string, string> {
  if (!tenantName) throw errors.tenantNameBlank();
  if (!accessToken) throw errors.accessTokenBlank();
  return {
    [constants.CONTENT_TYPE_HEADER]: constants.APPLICATION_JSON,
    [constants.OKAPI_TENANT_HEADER]: tenantName,
    [constants.OKAPI_TOKEN_HEADER]: accessToken,
  };
}

export function secureTenantApplicationJSONHeaders(
  tenantName: string,
  accessToken: string,
): Record<string, string> {
  if (!tenantName) throw errors.tenantNameBlank();
  if (!accessToken) throw errors.accessTokenBlank();
  return {
    [constants.CONTENT_TYPE_HEADER]: constants.APPLICATION_JSON,
    [constants.OKAPI_TENANT_HEADER]: tenantName,
    [constants.AUTHORIZATION_HEADER]: `Bearer ${accessToken}`,
  };
}

export function secureApplicationJSONHeaders(accessToken: string): Record<string, string> {
  if (!accessToken) throw errors.accessTokenBlank();
  return {
    [constants.CONTENT_TYPE_HEADER]: constants.APPLICATION_JSON,
    [constants.AUTHORIZATION_HEADER]: `Bearer ${accessToken}`,
  };
}

export function applicationFormURLEncodedHeaders(): Record<string, string> {
  return { [constants.CONTENT_TYPE_HEADER]: constants.APPLICATION_FORM_URL_ENCODED };
}

export function applicationJSONHeaders(): Record<string, string> {
  return { [constants.CONTENT_TYPE_HEADER]: constants.APPLICATION_JSON };
}

// ==================== IO Helpers ====================

export function readJSONFromFile<T>(filePath: string): T {
  const content = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(content) as T;
}

export function writeJSONToFile(filePath: string, data: unknown): void {
  const content = JSON.stringify(data, null, 2);
  fs.writeFileSync(filePath, content, 'utf-8');
}

export function copyFile(srcPath: string, dstPath: string): void {
  fs.copyFileSync(srcPath, dstPath);
}

export function isRegularFile(fileName: string): void {
  const stat = fs.statSync(fileName);
  if (!stat.isFile()) throw errors.notRegularFile(fileName);
}

export function getCurrentWorkDirPath(): string {
  return process.cwd();
}

export function getHomeMiscDir(): string {
  return path.join(getHomeDirPath(), constants.DOCKER_COMPOSE_WORK_DIR);
}

export function getHomeDirPath(): string {
  const homeDir = path.join(os.homedir(), constants.CONFIG_DIR);
  fs.mkdirSync(homeDir, { recursive: true });
  return homeDir;
}

export function copyResourceFiles(homeDir: string, sourceDir: string): void {
  const copyRecursive = (src: string, dst: string) => {
    fs.mkdirSync(dst, { recursive: true });
    const entries = fs.readdirSync(src, { withFileTypes: true });
    for (const entry of entries) {
      const srcPath = path.join(src, entry.name);
      const dstPath = path.join(dst, entry.name);
      if (entry.isDirectory()) {
        copyRecursive(srcPath, dstPath);
      } else {
        fs.copyFileSync(srcPath, dstPath);
      }
    }
  };
  copyRecursive(sourceDir, homeDir);
}

// ==================== Config Helpers ====================

export function isModuleEnabled(module: string, configBackendModules: Record<string, unknown>): boolean {
  const value = configBackendModules[module];
  if (!value || typeof value !== 'object') return false;
  const entry = value as Record<string, unknown>;
  const deploy = entry[fields.MODULE_DEPLOY_MODULE_ENTRY];
  if (deploy === undefined) return true;
  return deploy === true;
}

export function isUIEnabled(tenantName: string, configTenants: Record<string, unknown>): boolean {
  const value = configTenants[tenantName];
  if (!value || typeof value !== 'object') return false;
  const entry = value as Record<string, unknown>;
  const deploy = entry[fields.TENANTS_DEPLOY_UI_ENTRY];
  return deploy === true;
}

export function hasTenant(tenantName: string, configTenants: Record<string, unknown>): boolean {
  return Object.keys(configTenants).includes(tenantName);
}

export function getBackendModuleNames(configBackendModules: Record<string, unknown>): string[] {
  return Object.keys(configBackendModules);
}

// ==================== Regexp Helpers ====================

export function matchesPattern(pattern: RegExp, value: string): boolean {
  return pattern.test(value);
}

export function extractModuleIDParts(
  id: string,
): { name: string; version: string } | null {
  const match = id.match(constants.MODULE_ID_PATTERN);
  if (!match) return null;
  const versionStart = id.lastIndexOf('-');
  if (versionStart < 0) return null;
  return {
    name: id.substring(0, versionStart),
    version: id.substring(versionStart + 1),
  };
}

// ==================== Port Helpers ====================

export function isPortAvailable(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.once('listening', () => {
      server.close();
      resolve(true);
    });
    server.listen(port);
  });
}

// ==================== Dump Helpers (debug logging) ====================

export function dumpRequestJSON(payload: unknown): void {
  if (process.env.EUREKA_DEBUG) {
    console.debug('Request payload:', JSON.stringify(payload, null, 2));
  }
}

export function dumpRequest(method: string, url: string, headers: Record<string, string>): void {
  if (process.env.EUREKA_DEBUG) {
    console.debug(`--> ${method} ${url}`, headers);
  }
}

export function dumpResponse(
  method: string,
  url: string,
  statusCode: number,
  body: unknown,
): void {
  if (process.env.EUREKA_DEBUG) {
    console.debug(`<-- ${method} ${url} [${statusCode}]`, body);
  }
}
