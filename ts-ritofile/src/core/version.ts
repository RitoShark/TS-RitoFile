export const VERSION = '0.2.4';

export interface VersionInfo {
  major: number;
  minor: number;
  patch: number;
}

export function parseVersion(version: string): VersionInfo {
  const parts = version.split('.').map(Number);
  return {
    major: parts[0] || 0,
    minor: parts[1] || 0,
    patch: parts[2] || 0,
  };
}