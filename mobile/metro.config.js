const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');
const fs = require('fs');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '..');

const config = getDefaultConfig(projectRoot);

// shared/ is symlinked into mobile/shared, but the real file lives outside
// projectRoot — make sure Metro's watcher/haste map covers it too.
config.watchFolders = [workspaceRoot];
config.resolver.unstable_enableSymlinks = true;

// Virtual module name for the repo's shared/ directory (symlinked into
// mobile/shared so Metro's file watcher/haste map picks it up). Matches the
// @shared/* path in tsconfig.json.
const ALIAS_DIRS = {
  '@shared': path.resolve(projectRoot, 'shared'),
};

config.resolver.resolveRequest = (context, moduleName, platform) => {
  for (const [name, dir] of Object.entries(ALIAS_DIRS)) {
    if (moduleName === name || moduleName.startsWith(name + '/')) {
      const rest = moduleName.slice(name.length + 1);
      const filePath = path.join(dir, rest);
      if (fs.existsSync(filePath)) {
        return { type: 'sourceFile', filePath };
      }
    }
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
