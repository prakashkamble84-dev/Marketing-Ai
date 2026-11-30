export type LandingSectionId = 'how-it-works' | 'demo' | 'features';

export interface LandingNavItem {
  id: LandingSectionId;
  label: string;
  href: `#${LandingSectionId}`;
}

export const LANDING_NAV_ITEMS: readonly LandingNavItem[] = [
  { id: 'how-it-works', label: 'How It Works', href: '#how-it-works' },
  { id: 'demo', label: 'Demo', href: '#demo' },
  { id: 'features', label: 'Features', href: '#features' },
];

export function normalizeSectionId(target: string): string {
  return target.replace(/^#/, '').trim();
}

export function resolveScrollBehavior(prefersReducedMotion: boolean): ScrollBehavior {
  return prefersReducedMotion ? 'auto' : 'smooth';
}

export function prefersReducedMotionEnabled(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function scrollToLandingSection(
  targetId: string,
  deps?: {
    getElementById?: (id: string) => { scrollIntoView: (options?: ScrollIntoViewOptions) => void } | null;
    prefersReducedMotion?: () => boolean;
  }
): boolean {
  const cleanId = normalizeSectionId(targetId);
  if (!cleanId) return false;

  const lookup =
    deps?.getElementById ??
    ((id: string) => (typeof document !== 'undefined' ? document.getElementById(id) : null));
  const element = lookup(cleanId);

  if (!element) {
    return false;
  }

  const reducedMotion = (deps?.prefersReducedMotion ?? prefersReducedMotionEnabled)();
  element.scrollIntoView({
    behavior: resolveScrollBehavior(reducedMotion),
    block: 'start',
  });

  return true;
}
