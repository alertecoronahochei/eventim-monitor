type LogLevel = 'INFO' | 'WARN' | 'ERROR' | 'DEBUG';

function ts(): string {
  return new Date().toISOString();
}

function emit(level: LogLevel, msg: string, data?: unknown): void {
  const prefix = `[${ts()}] [${level}]`;
  if (data !== undefined) {
    console.log(`${prefix} ${msg}`, data);
  } else {
    console.log(`${prefix} ${msg}`);
  }
}

export const logger = {
  info: (msg: string, data?: unknown) => emit('INFO', msg, data),
  warn: (msg: string, data?: unknown) => emit('WARN', msg, data),
  error: (msg: string, data?: unknown) => emit('ERROR', msg, data),
  debug: (msg: string, data?: unknown) => {
    if (process.env.DEBUG === 'true') emit('DEBUG', msg, data);
  },
};
