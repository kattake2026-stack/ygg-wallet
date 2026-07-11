const { spawnSync, spawn } = require('child_process')
const path = require('path')

function runNodeScript(name) {
  spawnSync(process.execPath, [path.join(__dirname, name)], {
    stdio: 'inherit',
    cwd: process.cwd(),
  })
}

console.log('=== Ygg Wallet dev reset ===')
runNodeScript('kill-dev-ports.cjs')
runNodeScript('clean-next.cjs')
console.log('Starting dev server...\n')

const dev = spawn('npm', ['run', 'dev'], {
  stdio: 'inherit',
  shell: true,
  cwd: process.cwd(),
})

dev.on('exit', (code) => process.exit(code ?? 0))
