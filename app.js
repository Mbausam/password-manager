/**
 * MIT License
 * Copyright (c) 2022 mrdcvlsc
 * 
 * Enhanced with rate limiting, CSRF protection, and security hardening.
 */

require('dotenv').config();

const MODE = process.argv[2];

let CookieSecureMode;
let FastifyLoggerMode;

switch (MODE) {
  case 'PROD': {
    CookieSecureMode = true;
    FastifyLoggerMode = false;
  } break;
  case 'BUILD': {
    CookieSecureMode = false;
    FastifyLoggerMode = false;
  } break;
  case 'DEV': {
    CookieSecureMode = false;
    FastifyLoggerMode = true;
  } break;
  case undefined: {
    console.log('\nNEED A MODE ARGUMENT\n\n\tMODES:\n\n\t\tPROD, BUILD, DEV\n');
    process.exit(1);
  }
  default: {
    console.log(`\nTHE MODE '${MODE}' SPECIFIED IS WRONG\n\n\tMODES:\n\n\t\tPROD, BUILD, DEV\n`);
    process.exit(1);
  }
}

const fastify = require('fastify')({ logger: FastifyLoggerMode });
const fastifyStatic = require('@fastify/static');
const fastifyCookie = require('@fastify/cookie');
const fastifySession = require('@fastify/session');
const fastifyHelmet = require('@fastify/helmet');
const fastifyRateLimit = require('@fastify/rate-limit');

const path = require('path');

const betterSqlite3Store = require('fastify-session-better-sqlite3-store');
const sqlite3db = require('better-sqlite3')(`./${process.env.SQLITE_DB || 'data.db'}`);

const PORT = process.env.PORT || 8080;

// register rate limiting (global defaults, overridden per-route)
fastify.register(fastifyRateLimit, {
  max: 100,
  timeWindow: '1 minute',
  keyGenerator: (req) => req.ip
});

// register cookies and sessions plugin
fastify.register(fastifyCookie);
fastify.register(fastifySession, {
  secret: process.env.SESSION_SECRET,
  cookie: {
    secure: CookieSecureMode,
    httpOnly: true,
    sameSite: 'strict',
    maxAge: 3600000, // 1 hour session lifetime
  },
  saveUninitialized: false,
  store: new betterSqlite3Store(sqlite3db)
});

// register helmet protection with CSP allowing Google Fonts
fastify.register(fastifyHelmet, {
  global: true,
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      connectSrc: ["'self'"],
      imgSrc: ["'self'", "data:"],
    }
  }
});

// serve static front-end resources
fastify.register(fastifyStatic.default, {
  root: path.join(__dirname, 'public')
});

// accept form body submission
fastify.register(require('@fastify/formbody'));

// frontend resources routes
fastify.register(require('./routes'));

// frontend requests routes
fastify.register(require('./actions'));

// start listening to port
const start = async () => {
  try {
    await fastify.listen({ port: PORT, host: '::' });
    console.log(`\nPassword Manager running on port ${PORT}\n`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
}
start();

// BUILD mode: close after 10 seconds
if (MODE === 'BUILD') {
  console.log('\nBUILD MODE - Closes in 10 seconds');
  setTimeout(() => {
    console.log('Build Working!');
    process.exit(0);
  }, 10000);
}