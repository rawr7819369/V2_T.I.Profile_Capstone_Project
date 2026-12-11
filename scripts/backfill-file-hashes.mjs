/**
 * Draft app-side backfill for documents.file_hash.
 *
 * Dry-run is the default. Do not run against production until reviewed.
 * Writes require --apply and SUPABASE_SERVICE_ROLE_KEY in the environment.
 */
import 'dotenv/config'
import { createHash } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

const bucket = process.env.SUPABASE_DOCUMENTS_BUCKET || 'documents'
const batchSize = readPositiveInteger('--batch-size', 100)
const concurrency = readPositiveInteger('--concurrency', 2)
const applyChanges = process.argv.includes('--apply')

function readPositiveInteger(option, fallback) {
  const argument = process.argv.find(value => value.startsWith(`${option}=`))
  if (!argument) return fallback

  const parsed = Number(argument.slice(option.length + 1))
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new Error(`${option} must be a positive integer.`)
  }

  return parsed
}

function createSupabaseClient() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url || !serviceRoleKey) {
    throw new Error(
      'Set SUPABASE_URL (or VITE_SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY. The service key is never printed.',
    )
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}

async function mapWithConcurrency(items, task) {
  const results = []
  for (let offset = 0; offset < items.length; offset += concurrency) {
    const batch = items.slice(offset, offset + concurrency)
    results.push(...await Promise.all(batch.map(task)))
  }
  return results
}

async function calculateStoredFileHash(supabase, row) {
  if (!row.storage_path?.trim()) {
    throw new Error(`Document ${row.id} has no storage_path.`)
  }

  const { data, error } = await supabase.storage
    .from(bucket)
    .download(row.storage_path)

  if (error) {
    throw new Error(
      `Unable to download Storage object for document ${row.id}: ${error.message}`,
      { cause: error },
    )
  }

  const bytes = Buffer.from(await data.arrayBuffer())
  return createHash('sha256').update(bytes).digest('hex')
}

async function main() {
  const supabase = createSupabaseClient()
  let cursor = ''
  let processed = 0
  const failures = []

  console.log(
    applyChanges
      ? 'APPLY MODE: missing file_hash values will be updated.'
      : 'DRY RUN: files will be downloaded and hashed; no database rows will be updated.',
  )

  while (true) {
    let query = supabase
      .from('documents')
      .select('id, storage_path')
      .is('file_hash', null)
      .order('id', { ascending: true })
      .limit(batchSize)

    if (cursor) query = query.gt('id', cursor)

    const { data, error } = await query
    if (error) throw new Error(`Unable to list documents: ${error.message}`)

    const rows = data ?? []
    if (rows.length === 0) break

    const outcomes = await mapWithConcurrency(rows, async row => {
      try {
        const fileHash = await calculateStoredFileHash(supabase, row)

        if (applyChanges) {
          const { data: updated, error: updateError } = await supabase
            .from('documents')
            .update({ file_hash: fileHash })
            .eq('id', row.id)
            .is('file_hash', null)
            .select('id')
            .maybeSingle()

          if (updateError) {
            throw new Error(
              `Unable to update document ${row.id}: ${updateError.message}`,
              { cause: updateError },
            )
          }
          if (!updated) {
            throw new Error(
              `Document ${row.id} changed during backfill; its hash was not overwritten.`,
            )
          }
        }

        return { id: row.id, fileHash }
      } catch (error) {
        failures.push(error instanceof Error ? error.message : String(error))
        return null
      }
    })

    processed += outcomes.filter(Boolean).length
    cursor = rows[rows.length - 1].id
    console.log(
      `Batch complete: ${processed} successfully hashed; ${failures.length} failure(s).`,
    )
  }

  console.log(
    `${applyChanges ? 'Updated' : 'Dry-run hashed'} ${processed} documents; ${failures.length} failure(s).`,
  )

  for (const failure of failures) console.error(failure)
  if (failures.length > 0) process.exitCode = 1
}

await main()
