/**
 * MIT License
 * Copyright (c) 2022 mrdcvlsc
 * 
 * Enhanced with JSON API responses, rate limiting on login, edit/change-password routes.
 */

const Handler = require('./handler');

const Option = {

  AddUser: {
    schema: {
      body: {
        type: 'object',
        required: ['uid', 'psw1', 'psw2'],
        properties: {
          uid: { type: 'string', maxLength: 64 },
          psw1: { type: 'string', maxLength: 128 },
          psw2: { type: 'string', maxLength: 128 }
        }
      }
    },
    handler: Handler.AddUser
  },

  LoginUser: {
    config: {
      rateLimit: {
        max: 5,
        timeWindow: '1 minute',
        keyGenerator: (req) => req.ip
      }
    },
    schema: {
      body: {
        type: 'object',
        required: ['uid', 'psw'],
        properties: {
          uid: { type: 'string', maxLength: 64 },
          psw: { type: 'string', maxLength: 128 }
        }
      }
    },
    handler: Handler.LoginUser
  },

  ViewRecords: {
    handler: Handler.ViewRecords
  },

  AddRecord: {
    schema: {
      body: {
        type: 'object',
        required: ['platform', 'username', 'pass1', 'pass2'],
        properties: {
          platform: { type: 'string', maxLength: 128 },
          username: { type: 'string', maxLength: 128 },
          pass1: { type: 'string', maxLength: 128 },
          pass2: { type: 'string', maxLength: 128 },
        }
      }
    },
    handler: Handler.AddRecord
  },

  EditRecord: {
    schema: {
      body: {
        type: 'object',
        required: ['oldUsername', 'oldPlatform', 'newUsername', 'newPlatform', 'newPassword'],
        properties: {
          oldUsername: { type: 'string', maxLength: 128 },
          oldPlatform: { type: 'string', maxLength: 128 },
          newUsername: { type: 'string', maxLength: 128 },
          newPlatform: { type: 'string', maxLength: 128 },
          newPassword: { type: 'string', maxLength: 128 },
        }
      }
    },
    handler: Handler.EditRecord
  },

  RemoveRecords: {
    schema: {
      body: {
        type: 'array',
        items: {
          type: 'object',
          required: ['username', 'platform'],
          properties: {
            username: { type: 'string', maxLength: 128 },
            platform: { type: 'string', maxLength: 128 }
          }
        }
      }
    },
    handler: Handler.RemoveRecords
  },

  ChangePassword: {
    schema: {
      body: {
        type: 'object',
        required: ['currentPassword', 'newPassword1', 'newPassword2'],
        properties: {
          currentPassword: { type: 'string', maxLength: 128 },
          newPassword1: { type: 'string', maxLength: 128 },
          newPassword2: { type: 'string', maxLength: 128 },
        }
      }
    },
    handler: Handler.ChangePassword
  }
};

async function actions(fastify) {
  // User authentication actions
  fastify.post('/login', Option.LoginUser);
  fastify.post('/register', Option.AddUser);
  fastify.post('/logout', async (req, res) => {
    try {
      await req.session.destroy();
      return res.code(200).send({ success: true, message: 'Logged out successfully.' });
    } catch (err) {
      console.error('Logout failed:', err.message);
      return res.code(500).send({ success: false, message: 'Logout failed.' });
    }
  });

  // User info
  fastify.get('/me', Handler.GetUsername);

  // Record actions
  fastify.get('/records', Option.ViewRecords);
  fastify.post('/records/add', Option.AddRecord);
  fastify.post('/records/edit', Option.EditRecord);
  fastify.post('/records/remove', Option.RemoveRecords);

  // Account actions
  fastify.post('/change-password', Option.ChangePassword);
}

module.exports = actions;