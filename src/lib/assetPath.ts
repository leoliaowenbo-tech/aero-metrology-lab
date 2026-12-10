const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? '').replace(/\/+$/, '');

export function withBasePath(assetPath: string): string {
  if (!assetPath) return assetPath;
  if (/^(https?:|data:|blob:)/.test(assetPath)) return assetPath;
  if (BASE_PATH && (assetPath === BASE_PATH || assetPath.startsWith(`${BASE_PATH}/`))) {
    return assetPath;
  }
  const normalized = assetPath.startsWith('/') ? assetPath : `/${assetPath}`;
  return `${BASE_PATH}${normalized}`;
}
