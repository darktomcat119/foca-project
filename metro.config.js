// Learn more https://docs.expo.io/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);
config.resolver.sourceExts.push('cjs');
config.resolver.unstable_enablePackageExports = false;

// Exclude problematic build artifact directories that cause UNKNOWN read errors
config.resolver.blockList = [
  /node_modules\/@react-native-firebase\/auth\/android\/build\/.*/,
  /node_modules\/@firebase\/performance\/dist\/src\/services\/.*/,
];

// Otimizações para performance (removidas configurações problemáticas do cache)
config.transformer.minifierConfig = {
  keep_fnames: true,
  mangle: {
    keep_fnames: true,
  },
};

// Otimizar resolução de assets
config.resolver.platforms = ['android', 'native', 'web'];

// Limit workers to prevent OOM on memory-constrained systems (20 CPUs but ~2GB free RAM)
config.maxWorkers = 2;

module.exports = config;