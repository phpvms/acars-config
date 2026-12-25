import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { checkStaticFeatures } from '../aircraft-static-features.mjs'

const aircraftDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'aircraft')

/** A config document with only the given features. */
const doc = (features) => ({ meta: { id: 't', name: 't', sim: 'msfs', priority: 2 }, match: [], features })
const constant = (value) => [{ action: { value } }]

test('every shipped aircraft config passes', () => {
  for (const file of fs.readdirSync(aircraftDir).filter((f) => f.endsWith('.json'))) {
    const document = JSON.parse(fs.readFileSync(path.join(aircraftDir, file), 'utf8'))
    assert.deepEqual(checkStaticFeatures(document), [], file)
  }
})

test('valid static features pass', () => {
  const errors = checkStaticFeatures(
    doc({
      WearHealthFloor: constant(0.25),
      WearRawSource: constant('msfs-simvar'),
      WearRestoreKey: constant('msfs2024:fenix-a320'),
    }),
  )

  assert.deepEqual(errors, [])
})

test('an if branch before the constant is allowed; the constant is what counts', () => {
  const branches = [
    { if: { all: [{ kind: 'lvar', address: 'L:X', valueType: 'number', operator: 'equal', value: 1 }] }, action: { value: 'never' } },
    { action: { value: 'fenix-a320' } },
  ]

  assert.deepEqual(checkStaticFeatures(doc({ WearRestoreKey: branches })), [])
})

test('bad values are reported, one error per feature', () => {
  const errors = checkStaticFeatures(
    doc({
      WearHealthFloor: constant(1),
      WearRawSource: constant('fsuipc'),
      WearRestoreKey: constant('has space'),
    }),
  )

  assert.equal(errors.length, 3)
  assert.match(errors[0], /^WearHealthFloor: 1 must be a number strictly between 0 and 1$/)
  assert.match(errors[1], /^WearRawSource: "fsuipc"/)
  assert.match(errors[2], /^WearRestoreKey: "has space"/)
})

test('a static feature with only if branches is reported', () => {
  const onlyIf = [{ if: { all: [] }, action: { value: 0.5 } }]

  assert.match(checkStaticFeatures(doc({ WearHealthFloor: onlyIf }))[0], /needs a branch without "if"/)
})

test('an empty or non-list ruleset is reported', () => {
  assert.equal(checkStaticFeatures(doc({ WearRawSource: [] })).length, 1)
  assert.equal(checkStaticFeatures(doc({ WearRawSource: { action: { value: 'msfs-flt' } } })).length, 1)
})

test('documents without features are skipped', () => {
  assert.deepEqual(checkStaticFeatures([{ value: 0, label: 'UP' }]), [])
  assert.deepEqual(checkStaticFeatures({ meta: {} }), [])
  assert.deepEqual(checkStaticFeatures(null), [])
})

test('per-tick features are not checked here', () => {
  assert.deepEqual(checkStaticFeatures(doc({ BeaconLights: [{ action: { value: 'not-a-bool' } }] })), [])
})
