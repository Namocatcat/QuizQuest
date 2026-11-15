const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
// lets us bundle the pdf.js files (renamed to .txt) as plain assets
config.resolver.assetExts.push('txt');

module.exports = config;
