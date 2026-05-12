const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

// 'ws' (used by @supabase/realtime-js) is a Node.js-only fallback.
// In React Native, globalThis.WebSocket is always defined so the ws code
// path is never executed. resolveRequest overrides node_modules lookup so
// Metro never sees ws's Node.js dependencies (stream, net, tls, etc.).
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'ws') {
    return {
      filePath: path.resolve(__dirname, 'shims/ws.js'),
      type: 'sourceFile',
    };
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
