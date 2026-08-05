'use strict';

const { createDeskMatePlatform } = require('./create-platform');
const { registerPlatformIpc } = require('./ipc');

module.exports = { createDeskMatePlatform, registerPlatformIpc };
