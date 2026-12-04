const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('db');
config.resolver.assetExts.push('wasm');
config.resolver.sourceExts.push('js', 'jsx', 'ts', 'tsx');

// Use Metro's actual target, not CLI flags: this covers development and export,
// including a server that handles both native and web requests.
const defaultResolver = config.resolver.resolveRequest;
const skippedWebDatabases = new Set();
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const normalizedName = moduleName.replace(/\\/g, '/');
  if (platform === 'web' && /(?:^|\/)(dictionary|examples)\.db$/.test(normalizedName)) {
    // Both services already skip local SQLite initialization on web.
    if (!skippedWebDatabases.has(normalizedName)) {
      console.info(`[metro:web] Excluding native-only SQLite asset: ${normalizedName}`);
      skippedWebDatabases.add(normalizedName);
    }
    return { type: 'empty' };
  }
  if (defaultResolver) {
    return defaultResolver(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
