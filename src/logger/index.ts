import * as winston from 'winston';
import * as path from 'path';
import * as fs from 'fs';
import * as os from 'os';
import * as constants from '../constants';

let logger: winston.Logger;

export function createLogger(enableDebug: boolean, profile: string): winston.Logger {
  const logLevel = enableDebug ? 'debug' : 'info';

  const logDir = path.join(os.homedir(), constants.CONFIG_DIR, constants.LOG_DIR);
  fs.mkdirSync(logDir, { recursive: true });

  const now = new Date();
  const ts = now.toISOString().replace(/[-:T.Z]/g, '').substring(0, 15);
  const logFilePath = path.join(logDir, `${profile}-${ts}.log`);

  logger = winston.createLogger({
    level: logLevel,
    format: winston.format.combine(
      winston.format.timestamp(),
      winston.format.printf(({ timestamp, level, message, ...meta }) => {
        const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
        return `${timestamp} ${level.toUpperCase()} ${message}${metaStr}`;
      }),
    ),
    transports: [
      new winston.transports.Console(),
      new winston.transports.File({ filename: logFilePath }),
    ],
  });

  if (enableDebug) {
    logger.debug(`Logging to: ${logFilePath}`);
  }

  return logger;
}

export function getLogger(): winston.Logger {
  if (!logger) {
    logger = winston.createLogger({
      level: 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.printf(({ timestamp, level, message }) => `${timestamp} ${level.toUpperCase()} ${message}`),
      ),
      transports: [new winston.transports.Console()],
    });
  }
  return logger;
}

export default getLogger();
