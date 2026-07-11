const { execSync } = require('child_process')

const PORTS = [3000, 3001, 3002, 3003]

function killPort(port) {
  if (process.platform === 'win32') {
    try {
      const out = execSync(`netstat -ano | findstr :${port}`, {
        encoding: 'utf8',
        stdio: ['pipe', 'pipe', 'ignore'],
      })
      const pids = new Set()
      for (const line of out.split(/\r?\n/)) {
        if (!line.includes('LISTENING')) continue
        const parts = line.trim().split(/\s+/)
        const pid = parts[parts.length - 1]
        if (pid && pid !== '0') pids.add(pid)
      }
      for (const pid of pids) {
        try {
          execSync(`taskkill /F /PID ${pid}`, { stdio: 'ignore' })
          console.log(`Stopped process ${pid} on port ${port}`)
        } catch {
          /* already gone */
        }
      }
    } catch {
      /* no listener */
    }
    return
  }

  try {
    execSync(`lsof -ti:${port} | xargs kill -9 2>/dev/null`, { stdio: 'ignore', shell: true })
    console.log(`Stopped process on port ${port}`)
  } catch {
    /* no listener */
  }
}

for (const port of PORTS) {
  killPort(port)
}
