// Copies the whole live database and all uploaded images from the online (Railway) site
// into the local data folder. Run once, with the local server STOPPED:
//
//   node local/import-from-railway.mjs https://<your-railway-site>
//
// It asks for an admin token: log in as admin on the online site, open DevTools (F12) →
// Application → Local Storage → copy the value of `auth_token`.
import fs from 'fs'
import path from 'path'
import readline from 'readline/promises'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dataDir = process.env.VOLUME_PATH || path.resolve(__dirname, '../../data')
const site = (process.argv[2] || '').replace(/\/+$/, '')
if (!/^https?:\/\//.test(site)) {
  console.error('Usage: node local/import-from-railway.mjs https://<online-site-address>')
  process.exit(1)
}

const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
const token = (await rl.question('Admin token (auth_token): ')).trim().replace(/^"|"$/g, '')
rl.close()
const headers = { Authorization: `Bearer ${token}` }

const get = async (url, opts) => {
  const res = await fetch(url, opts)
  if (!res.ok) throw new Error(`${url} → ${res.status} ${await res.text().catch(() => '')}`)
  return res
}

fs.mkdirSync(path.join(dataDir, 'uploads'), { recursive: true })
const dbFile = path.join(dataDir, 'catalog.db')

console.log('Downloading database…')
const dbBytes = Buffer.from(await (await get(`${site}/api/admin/backup/db`, { headers })).arrayBuffer())
if (dbBytes.subarray(0, 15).toString() !== 'SQLite format 3') throw new Error('Downloaded file is not a SQLite database.')
if (fs.existsSync(dbFile)) {
  const kept = path.join(dataDir, `catalog-before-import-${Date.now()}.db`)
  fs.renameSync(dbFile, kept)
  console.log(`Existing local database kept as ${kept}`)
}
fs.writeFileSync(dbFile, dbBytes)
console.log(`Database saved (${(dbBytes.length / 1024).toFixed(0)} KB) → ${dbFile}`)

const files = await (await get(`${site}/api/admin/backup/uploads`, { headers })).json()
console.log(`Downloading ${files.length} images…`)
let done = 0, failed = 0
for (const name of files) {
  const target = path.join(dataDir, 'uploads', path.basename(name))
  if (fs.existsSync(target)) { done++; continue }
  try {
    const res = await get(`${site}/uploads/${encodeURIComponent(name)}`)
    fs.writeFileSync(target, Buffer.from(await res.arrayBuffer()))
    done++
  } catch (err) {
    failed++
    console.warn(`  ! ${name}: ${err.message}`)
  }
}
console.log(`Images: ${done} ok, ${failed} failed → ${path.join(dataDir, 'uploads')}`)
console.log('Done. Start the local server with local\\start-server.bat')
