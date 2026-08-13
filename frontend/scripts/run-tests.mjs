import { spawn } from 'node:child_process'

const child = spawn(process.execPath, ['--test', '--test-reporter=tap'], {
  stdio: 'inherit',
})

child.on('error', (error) => {
  console.error(error)
  process.exit(1)
})

child.on('exit', (code) => {
  process.exit(code ?? 1)
})
