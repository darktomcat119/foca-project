/**
 * Production-safe logger
 * - Dev: normal console output
 * - Production: console output (Crashlytics integration added after native rebuild)
 */

/* eslint-disable no-console */

export const logger = {
  log: console.log.bind(console),
  warn: console.warn.bind(console),
  error: console.error.bind(console),
  info: console.info.bind(console),
};

export default logger;
