import fs from 'node:fs';
import path from 'node:path';

export type ServerRuntimeMode = 'production' | 'development';

export function resolveServerMode(params: {
  nodeEnv?: string;
  entryFilePath?: string;
}): ServerRuntimeMode {
  const normalizedEnv = (params.nodeEnv || '').trim().toLowerCase();
  if (normalizedEnv === 'production') {
    return 'production';
  }
  if (normalizedEnv === 'development') {
    return 'development';
  }

  // If invoked directly from compiled dist/server.js without NODE_ENV set, treat as production
  if (params.entryFilePath) {
    const normalizedPath = params.entryFilePath.replace(/\\/g, '/');
    if (normalizedPath.endsWith('/dist/server.js') || normalizedPath.endsWith('/dist/server.mjs')) {
      return 'production';
    }
  }

  return 'development';
}

export function resolveDistPaths(cwd: string = process.cwd()): {
  distDir: string;
  indexHtmlPath: string;
} {
  const distDir = path.resolve(cwd, 'dist');
  return {
    distDir,
    indexHtmlPath: path.join(distDir, 'index.html'),
  };
}

export function assertProductionAssetsReady(
  indexHtmlPath: string,
  existsSyncFn: (filePath: string) => boolean = fs.existsSync
): void {
  if (!existsSyncFn(indexHtmlPath)) {
    throw new Error(
      `Production client bundle not found at "${indexHtmlPath}". Run "npm run build" before starting the production server.`
    );
  }
}
