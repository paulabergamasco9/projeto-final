const path = require('node:path');

let createRequestHandler;
try {
  ({ createRequestHandler } = require('expo-server/adapter/vercel'));
} catch {
  ({ createRequestHandler } = require('../folheando/node_modules/expo-server/build/cjs/vendor/vercel'));
}

module.exports = createRequestHandler({
  build: path.join(__dirname, '../folheando/dist/server'),
});
