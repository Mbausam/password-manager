/**
 * MIT License
 * Copyright (c) 2022 mrdcvlsc
 * 
 * Enhanced with edit record, change password, stronger validation, and JSON responses.
 */

require('dotenv').config();

const Password = require('./crypto-scheme');
const { db } = require('./database');
const PrepStatement = new (require('./statements'))(db);

let SESSION_KEY = Buffer.from(process.env.SESSION_KEY);

const Handler = {

  AddUser: async function (req, res) {
    if (req.session.user) {
      return res.code(400).send({ success: false, message: "You're still logged in. Log out first." });
    }

    let { uid, psw1, psw2 } = req.body;

    // Trim username
    uid = uid.trim();

    if (psw1 !== psw2) {
      return res.code(400).send({ success: false, message: 'The passwords you entered did not match.' });
    }

    // Validate password strength
    const validation = Password.ValidatePassword(psw1);
    if (!validation.valid) {
      return res.code(400).send({ success: false, message: validation.errors.join('. ') });
    }

    if (uid.length < 3 || uid.length > 64) {
      return res.code(400).send({ success: false, message: 'Username must be between 3 and 64 characters.' });
    }

    try {
      let { salt, hash } = await Password.Hash(psw1);
      PrepStatement.AddUser.run(uid, salt, hash);
      return res.code(201).send({ success: true, message: 'Account successfully created! You can now log in.' });
    } catch (err) {
      if (err.code === 'SQLITE_CONSTRAINT_PRIMARYKEY') {
        return res.code(400).send({ success: false, message: 'That username is already taken.' });
      }
      console.error('AddUser error:', err.message);
      return res.code(500).send({ success: false, message: 'Something went wrong. Please try again.' });
    }
  },

  LoginUser: async function (req, res) {
    if (req.session.user) {
      return res.code(200).send({ success: true, message: "You're already logged in.", redirect: '/view' });
    }

    let { uid, psw } = req.body;

    try {
      let result = [];
      for (let row of PrepStatement.LoginUser.iterate(uid)) {
        result.push(row);
      }

      if (result.length !== 1) {
        return res.code(401).send({ success: false, message: 'Incorrect username or password.' });
      }

      let Authentic = await Password.Compare(psw, result[0].hash);
      if (!Authentic) {
        return res.code(401).send({ success: false, message: 'Incorrect username or password.' });
      }

      // Record user session
      req.session.user = uid;
      let ukey = Password.GenKey(psw, uid).toString('base64');
      req.session.ukey = Password.Encrypt(SESSION_KEY, ukey);

      return res.code(200).send({ success: true, message: 'Login successful!', redirect: '/view' });
    } catch (err) {
      console.error('LoginUser error:', err.message);
      return res.code(500).send({ success: false, message: 'Something went wrong. Please try again.' });
    }
  },

  ViewRecords: async function (req, res) {
    if (req.session.user) {
      let uid = req.session.user;
      let ukeyBuffer = Buffer.from(Password.Decrypt(SESSION_KEY, req.session.ukey), 'base64');

      let result = [];
      for (let row of PrepStatement.ReadRecord.iterate(uid)) {
        try {
          row.password = Password.Decrypt(ukeyBuffer, row.password);
        } catch (e) {
          row.password = '*** decryption error ***';
        }
        result.push(row);
      }

      return result;
    } else {
      return res.code(403).send({ success: false, message: 'Not authenticated.' });
    }
  },

  AddRecord: async function (req, res) {
    if (!req.session.user) {
      return res.code(403).send({ success: false, message: "You're not logged in!" });
    }

    let uid = req.session.user;
    let { username, platform, pass1, pass2 } = req.body;

    if (pass1 !== pass2) {
      return res.code(400).send({ success: false, message: "The passwords you entered did not match." });
    }

    if (!username || !platform || !pass1) {
      return res.code(400).send({ success: false, message: "All fields are required." });
    }

    // Check if record already exists
    let results = [];
    for (let row of PrepStatement.CheckRecord.iterate(uid, username, platform)) {
      results.push(row);
    }

    if (results.length !== 0) {
      return res.code(400).send({ success: false, message: "That username is already in use for that platform." });
    }

    // Encrypt and store
    let ukeyBuffer = Buffer.from(Password.Decrypt(SESSION_KEY, req.session.ukey), 'base64');
    let EncryptedPassword = Password.Encrypt(ukeyBuffer, pass1);
    PrepStatement.AddRecord.run(uid, username, platform, EncryptedPassword);

    return res.code(201).send({ success: true, message: "Record added successfully!" });
  },

  EditRecord: async function (req, res) {
    if (!req.session.user) {
      return res.code(403).send({ success: false, message: "You're not logged in!" });
    }

    let uid = req.session.user;
    let { oldUsername, oldPlatform, newUsername, newPlatform, newPassword } = req.body;

    if (!oldUsername || !oldPlatform || !newUsername || !newPlatform || !newPassword) {
      return res.code(400).send({ success: false, message: "All fields are required." });
    }

    let ukeyBuffer = Buffer.from(Password.Decrypt(SESSION_KEY, req.session.ukey), 'base64');
    let EncryptedPassword = Password.Encrypt(ukeyBuffer, newPassword);

    try {
      let result = PrepStatement.EditRecord.run(
        uid, newUsername, newPlatform, EncryptedPassword,
        uid, oldUsername, oldPlatform
      );

      if (result.changes === 0) {
        return res.code(404).send({ success: false, message: "Record not found." });
      }

      return res.code(200).send({ success: true, message: "Record updated successfully!" });
    } catch (err) {
      console.error('EditRecord error:', err.message);
      return res.code(500).send({ success: false, message: "Something went wrong." });
    }
  },

  RemoveRecords: async function (req, res) {
    if (!req.session.user) {
      return res.code(403).send({ success: false, message: "Not authenticated." });
    }

    let deletedRecords = 0;
    for (let i = 0; i < req.body.length; ++i) {
      let DeleteResult = PrepStatement.DeleteRecord.run(
        req.session.user,
        req.body[i].username,
        req.body[i].platform
      );
      deletedRecords += DeleteResult.changes;
    }

    return res.code(200).send({
      success: deletedRecords > 0,
      message: deletedRecords > 0 ? `${deletedRecords} record(s) deleted.` : 'No records were deleted.',
      deleted: deletedRecords
    });
  },

  ChangePassword: async function (req, res) {
    if (!req.session.user) {
      return res.code(403).send({ success: false, message: "Not authenticated." });
    }

    let uid = req.session.user;
    let { currentPassword, newPassword1, newPassword2 } = req.body;

    if (newPassword1 !== newPassword2) {
      return res.code(400).send({ success: false, message: "New passwords do not match." });
    }

    // Validate new password strength
    const validation = Password.ValidatePassword(newPassword1);
    if (!validation.valid) {
      return res.code(400).send({ success: false, message: validation.errors.join('. ') });
    }

    try {
      // Verify current password
      let result = [];
      for (let row of PrepStatement.LoginUser.iterate(uid)) {
        result.push(row);
      }

      if (result.length !== 1) {
        return res.code(500).send({ success: false, message: "User not found." });
      }

      let authentic = await Password.Compare(currentPassword, result[0].hash);
      if (!authentic) {
        return res.code(401).send({ success: false, message: "Current password is incorrect." });
      }

      // Get old decryption key
      let oldKeyBuffer = Password.GenKey(currentPassword, uid);
      // Get new encryption key
      let newKeyBuffer = Password.GenKey(newPassword1, uid);

      // Re-encrypt all records with new key
      let records = [];
      for (let row of PrepStatement.ReadRecord.iterate(uid)) {
        records.push(row);
      }

      for (let record of records) {
        let decryptedPassword = Password.Decrypt(oldKeyBuffer, record.password);
        let reEncryptedPassword = Password.Encrypt(newKeyBuffer, decryptedPassword);
        PrepStatement.EditRecord.run(
          uid, record.username, record.platform, reEncryptedPassword,
          uid, record.username, record.platform
        );
      }

      // Update user password hash
      let { salt, hash } = await Password.Hash(newPassword1);
      PrepStatement.ChangePassword.run(salt, hash, uid);

      // Update session key
      let ukey = newKeyBuffer.toString('base64');
      req.session.ukey = Password.Encrypt(SESSION_KEY, ukey);

      return res.code(200).send({ success: true, message: "Password changed successfully!" });
    } catch (err) {
      console.error('ChangePassword error:', err.message);
      return res.code(500).send({ success: false, message: "Something went wrong." });
    }
  },

  GetUsername: async function (req, res) {
    if (req.session.user) {
      return res.code(200).send({ username: req.session.user });
    }
    return res.code(403).send({ username: null });
  }
};

module.exports = Handler;