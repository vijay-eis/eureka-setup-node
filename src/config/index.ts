import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import * as yaml from 'js-yaml';
import * as constants from '../constants';

let config: Record<string, unknown> = {};

export function loadConfig(profile: string, configFile?: string): Record<string, unknown> {
  let configPath: string;

  if (configFile) {
    configPath = configFile;
  } else {
    const homeDir = path.join(os.homedir(), constants.CONFIG_DIR);
    configPath = path.join(homeDir, `${constants.CONFIG_PREFIX}.${profile}.yaml`);
  }

  if (!fs.existsSync(configPath)) {
    copyConfigFiles(profile);
    if (!fs.existsSync(configPath)) {
      throw new Error(`Config file not found: ${configPath}`);
    }
  }

  const content = fs.readFileSync(configPath, 'utf-8');
  config = yaml.load(content) as Record<string, unknown>;
  return config;
}

export function copyConfigFiles(profile: string): void {
  const homeDir = path.join(os.homedir(), constants.CONFIG_DIR);
  fs.mkdirSync(homeDir, { recursive: true });

  const sourceDir = path.join(__dirname, '..', '..', '..');
  const configFiles = fs
    .readdirSync(sourceDir)
    .filter((f) => f.startsWith(`${constants.CONFIG_PREFIX}.`) && f.endsWith('.yaml'));

  for (const file of configFiles) {
    const src = path.join(sourceDir, file);
    const dst = path.join(homeDir, file);
    if (!fs.existsSync(dst)) {
      fs.copyFileSync(src, dst);
    }
  }

  // Also copy misc directory
  const miscSrc = path.join(sourceDir, 'misc');
  const miscDst = path.join(homeDir, 'misc');
  if (fs.existsSync(miscSrc) && !fs.existsSync(miscDst)) {
    copyDirRecursive(miscSrc, miscDst);
  }
}

function copyDirRecursive(src: string, dst: string): void {
  fs.mkdirSync(dst, { recursive: true });
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const dstPath = path.join(dst, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, dstPath);
    } else {
      fs.copyFileSync(srcPath, dstPath);
    }
  }
}

export function overwriteConfigFiles(profile: string): void {
  const homeDir = path.join(os.homedir(), constants.CONFIG_DIR);
  fs.mkdirSync(homeDir, { recursive: true });

  const sourceDir = path.join(__dirname, '..', '..', '..');
  const configFiles = fs
    .readdirSync(sourceDir)
    .filter((f) => f.startsWith(`${constants.CONFIG_PREFIX}.`) && f.endsWith('.yaml'));

  for (const file of configFiles) {
    const src = path.join(sourceDir, file);
    const dst = path.join(homeDir, file);
    fs.copyFileSync(src, dst);
  }
}

export function getConfig(): Record<string, unknown> {
  return config;
}

export function isSet(key: string): boolean {
  const parts = key.split('.');
  let obj: unknown = config;
  for (const part of parts) {
    if (obj == null || typeof obj !== 'object') return false;
    obj = (obj as Record<string, unknown>)[part];
  }
  return obj !== undefined && obj !== null;
}
