export type AppMode =
  | 'demo'
  | 'live-loading'
  | 'live-unauthenticated'
  | 'live-authenticated';

export type ModuleDataMode = 'demo' | 'loading' | 'unauthenticated' | 'live';

export function resolveAppMode(params: {
  isConfigured: boolean;
  loading: boolean;
  hasSession: boolean;
  allowDemo?: boolean;
}): AppMode {
  if (!params.isConfigured) {
    return params.allowDemo === false ? 'live-unauthenticated' : 'demo';
  }
  if (params.loading) {
    return 'live-loading';
  }
  if (params.hasSession) {
    return 'live-authenticated';
  }
  return 'live-unauthenticated';
}

export function isDemoAppMode(mode: AppMode): boolean {
  return mode === 'demo';
}

export function isLiveAppMode(mode: AppMode): boolean {
  return mode !== 'demo';
}

export function resolveModuleDataMode(mode: AppMode): ModuleDataMode {
  switch (mode) {
    case 'demo':
      return 'demo';
    case 'live-loading':
      return 'loading';
    case 'live-unauthenticated':
      return 'unauthenticated';
    case 'live-authenticated':
      return 'live';
  }
}

export function shouldUseDemoFixtures(mode: AppMode): boolean {
  return mode === 'demo';
}
