#!/usr/bin/env node
'use strict';

const { main } = require('../src/cli');

Promise.resolve(main(process.argv.slice(2)))
  .then((code) => {
    process.exitCode = typeof code === 'number' ? code : 0;
  })
  .catch((err) => {
    console.error(`[sa-qa] Fatal error: ${err && err.stack ? err.stack : err}`);
    process.exitCode = 1;
  });
