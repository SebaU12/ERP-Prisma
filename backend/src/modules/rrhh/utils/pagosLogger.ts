import fs from 'fs';
import path from 'path';

const LOG_DIR = path.resolve(process.cwd(), 'logs', 'pagos');

const ensureLogDir = (): void => {
  if (!fs.existsSync(LOG_DIR)) {
    fs.mkdirSync(LOG_DIR, { recursive: true });
  }
};

const buildLogFilePath = (): string => {
  const now = new Date();
  const date = now.toISOString().slice(0, 10);
  return path.join(LOG_DIR, `pagos-${date}.log`);
};

export const appendPagosLog = (message: string): void => {
  try {
    ensureLogDir();
    const timestamp = new Date().toISOString();
    fs.appendFileSync(buildLogFilePath(), `[${timestamp}] ${message}\n`, 'utf8');
  } catch (error) {
    console.error('No se pudo escribir log de pagos:', error);
  }
};

export const appendPagosBlock = (title: string, lines: string[]): void => {
  appendPagosLog(`========== ${title} ==========`);
  for (const line of lines) {
    appendPagosLog(`  ${line}`);
  }
  appendPagosLog('========================================');
};
