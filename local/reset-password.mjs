// Sets a new password for an existing user in the local database (the server may keep running):
//
//   node local/reset-password.mjs user@example.com
import path from 'path'
import readline from 'readline/promises'
import { fileURLToPath } from 'url'
import sqlite3 from 'sqlite3'
import bcrypt from 'bcryptjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dataDir = process.env.VOLUME_PATH || path.resolve(__dirname, '../../data')
const email = (process.argv[2] || '').trim().toLowerCase()
if (!email) {
  console.error('Usage: node local/reset-password.mjs <email>')
  process.exit(1)
}

const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
const password = await rl.question(`New password for ${email} (min. 6 characters): `)
rl.close()
if (password.length < 6) {
  console.error('Password is too short. Nothing was changed.')
  process.exit(1)
}

const hash = await bcrypt.hash(password, 10)
const fail = err => { console.error(`Error: ${err.message}. Nothing was changed.`); process.exit(1) }
const db = new sqlite3.Database(path.join(dataDir, 'catalog.db'), sqlite3.OPEN_READWRITE, err => { if (err) fail(err) })
db.configure('busyTimeout', 5000)
db.run('UPDATE users SET password_hash = ? WHERE email = ?', [hash, email], function (err) {
  if (err) fail(err)
  if (this.changes === 0) fail(new Error(`no user with e-mail ${email}`))
  console.log('Password changed. You can log in now.')
  db.close()
})
