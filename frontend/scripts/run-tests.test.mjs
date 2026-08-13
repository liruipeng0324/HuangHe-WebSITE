import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'

const runnerPath = path.resolve(import.meta.dirname, 'run-tests.mjs')

test('runs discovered tests with TAP and forwards the child exit status', () => {
  const temporaryDirectory = mkdtempSync(path.join(os.tmpdir(), 'web-building-release-runner-'))

  try {
    const testDirectory = path.join(temporaryDirectory, 'test')
    mkdirSync(testDirectory)
    writeFileSync(
      path.join(testDirectory, 'child.test.js'),
      `const assert = require('node:assert/strict')
const { test } = require('node:test')

test('child test fails', () => {
  assert.equal(1, 2)
})
`,
    )

    const environment = { ...process.env }
    delete environment.NODE_TEST_CONTEXT
    const result = spawnSync(process.execPath, [runnerPath], {
      cwd: temporaryDirectory,
      encoding: 'utf8',
      env: environment,
    })

    assert.equal(
      result.status,
      1,
      `runner output was not failing as expected:\nstdout=${result.stdout}\nstderr=${result.stderr}`,
    )
    assert.match(result.stdout, /^TAP version \d+/)
  } finally {
    rmSync(temporaryDirectory, { force: true, recursive: true })
  }
})
