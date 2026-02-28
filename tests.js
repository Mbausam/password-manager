/**
 * MIT License
 * Copyright (c) 2022 mrdcvlsc
 * 
 * Updated tests for new crypto format (auth tag + PBKDF2).
 */

const Password = require('./crypto-scheme');

let TestResults = [], Final = 0;

async function Tests() {

  // ============ BCRYPT TESTS ============

  TestResults.push({
    name: 'bcrypt hash/compare 1',
    result: await (async () => {
      let password = 'aSecurePassword1!';
      let { hash } = await Password.Hash(password);
      return await Password.Compare(password, hash);
    })()
  });

  TestResults.push({
    name: 'bcrypt hash/compare 2',
    result: await (async () => {
      let password = 'aRandomStringPassword89182&^!%^@';
      let { hash } = await Password.Hash(password);
      return await Password.Compare(password, hash);
    })()
  });

  // ============ AES-256-GCM TESTS (with auth tag) ============

  let plnText1 = '000000000000000000000000000000';
  let key1 = Password.GenKey('qwertyuiop', 'testuser1');
  let encPass1 = Password.Encrypt(key1, plnText1);
  let decPass1 = Password.Decrypt(key1, encPass1);
  ASSERT(plnText1, decPass1, 'AES-GCM encrypt/decrypt 1');

  let plnText2 = 'bcdefghi';
  let key2 = Password.GenKey('ffffffff', 'testuser2');
  let encPass2 = Password.Encrypt(key2, plnText2);
  let decPass2 = Password.Decrypt(key2, encPass2);
  ASSERT(plnText2, decPass2, 'AES-GCM encrypt/decrypt 2');

  let plnText3 = 'AaBbCcDdEeFfGgHhIiJjKkLlMmNnOoPpQqRrSsTtUuVvWwXxYyZz1234567890';
  let key3 = Password.GenKey('asdfghjkl', 'testuser3');
  let encPass3 = Password.Encrypt(key3, plnText3);
  let decPass3 = Password.Decrypt(key3, encPass3);
  ASSERT(plnText3, decPass3, 'AES-GCM encrypt/decrypt 3');

  // ============ AUTH TAG TAMPER DETECTION ============

  TestResults.push({
    name: 'AES-GCM tamper detect ',
    result: (() => {
      let key = Password.GenKey('testpass', 'testuser');
      let encrypted = Password.Encrypt(key, 'secret data');
      // Tamper with first character of ciphertext
      let tampered = 'X' + encrypted.substring(1);
      try {
        Password.Decrypt(key, tampered);
        return false; // Should have thrown - test fails
      } catch (e) {
        return true; // Correctly detected tampering
      }
    })()
  });

  // ============ PBKDF2 KEY TESTS ============

  TestResults.push({
    name: 'PBKDF2 key length     ',
    result: (() => {
      let key = Password.GenKey('password123', 'user1');
      return key.length === 32;
    })()
  });

  TestResults.push({
    name: 'PBKDF2 deterministic  ',
    result: (() => {
      let key1 = Password.GenKey('password123', 'user1');
      let key2 = Password.GenKey('password123', 'user1');
      return key1.equals(key2);
    })()
  });

  TestResults.push({
    name: 'PBKDF2 diff per user  ',
    result: (() => {
      let key1 = Password.GenKey('password123', 'user1');
      let key2 = Password.GenKey('password123', 'user2');
      return !key1.equals(key2);
    })()
  });

  // ============ PASSWORD VALIDATION TESTS ============

  TestResults.push({
    name: 'validate strong pass  ',
    result: Password.ValidatePassword('Str0ng!Pass').valid === true
  });

  TestResults.push({
    name: 'validate weak pass    ',
    result: Password.ValidatePassword('weak').valid === false
  });

  TestResults.push({
    name: 'validate no uppercase ',
    result: Password.ValidatePassword('nouppercas3!').valid === false
  });

  TestResults.push({
    name: 'validate no special   ',
    result: Password.ValidatePassword('NoSpecial1').valid === false
  });

  // ============ RESULTS ============

  console.log('\n--- Test Results ---\n');
  for (let test of TestResults) {
    Final |= ((test.result) ? 0 : 1);
    console.log(`  ${test.result ? '✓' : '✗'} ${test.name} | ${test.result ? 'PASSED' : 'FAILED'}`);
  }

  if (Final === 0) {
    console.log(`\n  All ${TestResults.length} tests PASSED\n`);
    process.exit(0);
  } else {
    console.log('\n  Some tests FAILED\n');
    process.exit(1);
  }
}

Tests();

function ASSERT(a, b, testName) {
  TestResults.push({ name: testName.padEnd(22), result: a === b });
}