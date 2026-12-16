'use strict';

const express = require('express');
const config = require('../config');

const router = express.Router();

// ---- #11 staging debug endpoint -------------------------------------------
// Only live on the staging instance (STAGING=true -> staging.bytebazaar.local,
// published on :8081). On production (:8080) this 404s, so it must be found via
// subdomain/vhost recon. Dumps debug info + the staging recon flag.
router.get('/debug', (req, res) => {
  if (!config.staging) {
    return res.status(404).render('error', { title: 'Not Found', message: 'Page not found', stack: null });
  }
  res.json({
    service: 'bytebazaar-staging',
    message: 'Staging debug endpoint — DO NOT SHIP TO PROD',
    env: config.env,
    node: process.version,
    internal_service: config.internalService,
    fake_internal_api_key: config.fakeInternalApiKey,
    flag: config.FLAGS.recon_staging,
    headers: req.headers,
  });
});

// ---- #14 leaked HTML comment -> /debug/info -------------------------------
router.get('/debug/info', (req, res) => {
  res.render('debug_info', {
    title: 'Debug Info',
    info: {
      nodeEnv: config.env,
      port: config.port,
      staging: config.staging,
      secretKey: 'bb_dev_SECRET_KEY_do_not_expose_9f41c0',
      sessionSecret: config.sessionSecret,
      dbHost: config.db.host,
      dbName: config.db.database,
      dbUser: config.db.user,
      internalApiKey: config.fakeInternalApiKey,
      internalService: config.internalService,
      flag: config.FLAGS.recon_debug_info,
    },
  });
});

// ---- #17 exposed dotfiles (.env & .DS_Store) ------------------------------
router.get('/.env', (req, res) => {
  res.type('text/plain').send(
    [
      '# ByteBazaar local environment config (EXPOSED!)',
      'NODE_ENV=training',
      'PORT=8080',
      `SESSION_SECRET=${config.sessionSecret}`,
      'SECRET_KEY=bb_env_secret_key_4412a9',
      `PGHOST=${config.db.host}`,
      `PGUSER=${config.db.user}`,
      `PGPASSWORD=${config.db.password}`,
      `PGDATABASE=${config.db.database}`,
      `INTERNAL_API_KEY=${config.fakeInternalApiKey}`,
      `RECON_DOTFILES_FLAG=${config.FLAGS.recon_dotfiles}`,
      '',
    ].join('\n')
  );
});

router.get('/.DS_Store', (req, res) => {
  // Realistic mock macOS .DS_Store header + embedded file/folder entries
  const header = Buffer.from([0x00, 0x00, 0x00, 0x01, 0x42, 0x75, 0x64, 0x31]);
  const body = Buffer.from(
    '\x00\x00backup\x00\x00config.js.bak\x00\x00server.js.bak\x00\x00uploads\x00\x00.env\x00\x00debug/info\x00\x00admin/internal\x00\x00' +
      config.FLAGS.recon_dotfiles +
      '\x00',
    'utf8'
  );
  res.setHeader('Content-Type', 'application/octet-stream');
  res.send(Buffer.concat([header, body]));
});

// A tiny "who am I" helper that echoes request metadata — handy for the
// intercept warm-up (#1) and shows the reward header is really being sent.
router.get('/whoami', (req, res) => {
  res.json({
    ip: req.ip,
    method: req.method,
    path: req.path,
    cookies: req.cookies,
    user_agent: req.get('user-agent') || null,
    hint: 'Check the response headers of any page for your first warm-up flag.',
  });
});

module.exports = router;
