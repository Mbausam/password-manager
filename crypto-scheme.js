/**
 * MIT License
 * Copyright (c) 2022 mrdcvlsc
 * 
 * Enhanced with proper GCM auth tag handling and PBKDF2 key derivation.
 */

const crypto = require('crypto');
const { Buffer } = require('buffer');
const bcrypt = require('bcrypt');
const SALT_ROUNDS = 10;

// PBKDF2 config
const PBKDF2_ITERATIONS = 100000;
const PBKDF2_KEYLEN = 32;
const PBKDF2_DIGEST = 'sha512';
const PBKDF2_STATIC_SALT = 'password-manager-v2'; // Combined with username for per-user salt

const Password = {

  /**
   * Bcrypt password hash.
   * @param {string} userPassword raw string password of the user.
   * @returns {Promise<{salt: string, hash: string}>}
   */
  Hash : async function(userPassword) {
    let salt = await bcrypt.genSalt(SALT_ROUNDS);
    let hash = await bcrypt.hash(userPassword, salt);
    return { salt, hash };
  },

  /**
   * Compare a password against a bcrypt hash.
   * @param {string} password raw string password.
   * @param {string} hash bcrypt hash string.
   * @returns {Promise<boolean>}
   */
  Compare : async function(password, hash) {
    return await bcrypt.compare(password, hash);
  },

  /**
   * Key derivation function using PBKDF2 for AES-256 encryption.
   * @param {string} userPassword raw string password of the user.
   * @param {string} [username=''] username used as part of the salt for per-user key derivation.
   * @returns {Buffer} 32-byte key buffer.
   */
  GenKey : function(userPassword, username = '') {
    const salt = `${PBKDF2_STATIC_SALT}:${username}`;
    return crypto.pbkdf2Sync(userPassword, salt, PBKDF2_ITERATIONS, PBKDF2_KEYLEN, PBKDF2_DIGEST);
  },

  /**
   * AES-256-GCM encryption with proper auth tag storage.
   * Format: base64(cipherText) + ':' + base64(authTag) + ':' + base64(IV)
   * @param {Buffer} KEY 32-byte key buffer.
   * @param {string} plainText arbitrary length plain text string.
   * @returns {string} encrypted string containing ciphertext, auth tag, and IV.
   */
  Encrypt : function(KEY, plainText) {
    const IV = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-gcm', KEY, IV);
    let cipherText = cipher.update(plainText, 'utf8');
    const finalBlock = cipher.final();
    cipherText = Buffer.concat([cipherText, finalBlock]);
    const authTag = cipher.getAuthTag(); // 16-byte auth tag
    return cipherText.toString('base64') + ':' + authTag.toString('base64') + ':' + IV.toString('base64');
  },

  /**
   * AES-256-GCM decryption with auth tag verification.
   * @param {Buffer} KEY 32-byte key buffer.
   * @param {string} encryptedStr string in format: base64(cipherText):base64(authTag):base64(IV)
   * @returns {string} decrypted plain text string.
   * @throws {Error} if auth tag verification fails (tampered data).
   */
  Decrypt : function(KEY, encryptedStr) {
    const parts = encryptedStr.split(':');
    if (parts.length !== 3) {
      throw new Error('Invalid encrypted data format');
    }
    const cipherText = Buffer.from(parts[0], 'base64');
    const authTag = Buffer.from(parts[1], 'base64');
    const IV = Buffer.from(parts[2], 'base64');

    const decipher = crypto.createDecipheriv('aes-256-gcm', KEY, IV);
    decipher.setAuthTag(authTag);
    let decrypted = decipher.update(cipherText);
    const finalBlock = decipher.final(); // This will throw if auth tag is invalid
    decrypted = Buffer.concat([decrypted, finalBlock]);
    return decrypted.toString('utf8');
  },

  /**
   * Validate password strength.
   * @param {string} password the password to validate.
   * @returns {{valid: boolean, errors: string[]}}
   */
  ValidatePassword : function(password) {
    const errors = [];
    if (password.length < 8) errors.push('Password must be at least 8 characters');
    if (!/[A-Z]/.test(password)) errors.push('Password must contain at least one uppercase letter');
    if (!/[a-z]/.test(password)) errors.push('Password must contain at least one lowercase letter');
    if (!/[0-9]/.test(password)) errors.push('Password must contain at least one digit');
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/.test(password)) errors.push('Password must contain at least one special character');
    return { valid: errors.length === 0, errors };
  },

  /**
   * Generate an AES256 random initial vector (IV).
   * @returns {Buffer} 16-byte buffer.
   */
  GenAesIV : function() {
    return crypto.randomBytes(16);
  }
};

module.exports = Password;