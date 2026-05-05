#!/usr/bin/env node
/**
 * Generates a fresh RSA-2048 keypair and prints two lines suitable for
 * pasting into .env.local. Newlines are escaped as \n so the value lives
 * on a single line; lib/crypto.ts normalises both formats.
 *
 * Usage:
 *   node scripts/generate-keypair.js
 *   node scripts/generate-keypair.js >> .env.local   # append to env
 */
const { generateKeyPairSync } = require('crypto')

const { privateKey, publicKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' }
})

const escape = (s) => s.replace(/\n/g, '\\n')

process.stdout.write(`PUBLISHER_PRIVATE_KEY="${escape(privateKey)}"\n`)
process.stdout.write(`PUBLISHER_PUBLIC_KEY="${escape(publicKey)}"\n`)
