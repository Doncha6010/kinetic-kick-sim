import { mkdirSync, writeFileSync } from 'node:fs'

// Never serialize raw browser errors, Playwright call logs, URLs, DOM, or attachments.
export default class SafeReporter {
  lines = []
  onTestEnd(test, result) {
    const status = result.status === 'failed' && test.expectedStatus === 'failed'
      ? 'known failure'
      : result.status === 'passed' && test.expectedStatus === 'failed' ? 'unexpected pass' : result.status
    const locations = result.errors.flatMap(({ stack, location }) => {
      const match = /app\.spec\.mjs:(\d+:\d+)/.exec(stack ?? '')
      if (match) return [match[1]]
      return location?.file?.endsWith('/app.spec.mjs') ? [location.line + ':' + location.column] : []
    })
    const line = status + ' | ' + test.title + ' | ' + result.duration + ' ms'
      + (locations.length ? ' | tests/app.spec.mjs:' + locations[0] : '')
    this.lines.push(line)
    console.log(line)
  }
  onError() {
    this.lines.push('Runner or server error (raw details omitted)')
    console.log('Runner or server error (raw details omitted)')
  }
  onEnd(result) {
    this.lines.push('Suite: ' + result.status)
    mkdirSync('test-results', { recursive: true })
    writeFileSync('test-results/safe-results.txt', this.lines.join('\n') + '\n')
  }
}
