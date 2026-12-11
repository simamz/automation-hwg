const fs = require('node:fs');
const path = require('node:path');
const { stripVTControlCharacters } = require('node:util');

const localTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  fractionalSecondDigits: 3,
  hourCycle: 'h23',
});

function formatDuration(milliseconds) {
  return milliseconds < 1000 ? `${milliseconds} ms` : `${(milliseconds / 1000).toFixed(2)} s`;
}

function inline(value) {
  return value.replace(/[\\|`*_\[\]<>]/g, '\\$&').replace(/[\r\n]+/g, ' ');
}

function failedBusinessStep(steps, error) {
  for (const step of steps) {
    if (!step.error) continue;
    const nested = failedBusinessStep(step.steps, error);
    if (nested) return nested;
    if (step.category === 'test.step' && step.error.message === error.message) return step;
  }
}

class MarkdownReporter {
  constructor() {
    this.projectDir = process.cwd();
    this.attempts = [];
    this.runErrors = [];
    this.secrets = Object.entries(process.env)
      .filter(([key, value]) => /(?:PASSWORD|TOKEN|SECRET|API_KEY)$/i.test(key) && value)
      .map(([, value]) => value)
      .sort((a, b) => b.length - a.length);
  }

  printsToStdio() {
    return false;
  }

  onBegin(config) {
    if (config.configFile) this.projectDir = path.dirname(config.configFile);
  }

  onTestEnd(test, result) {
    this.attempts.push({ test, result });
  }

  onError(error) {
    this.runErrors.push(error);
  }

  clean(text) {
    return this.secrets.reduce(
      (message, secret) => message.replaceAll(secret, '[REDACTED]'),
      stripVTControlCharacters(text),
    );
  }

  location(source) {
    if (!source) return '—';
    const file = path.relative(this.projectDir, source.file).split(path.sep).join('/');
    return inline(`${file}:${source.line}:${source.column}`);
  }

  errorDetails(error, step, test) {
    const summary = this.clean(error.message || error.value || 'Detail error tidak tersedia.');
    const fence = '`'.repeat(Math.max(3, ...Array.from(summary.matchAll(/`+/g), (run) => run[0].length + 1)));
    const location = error.location || step?.location;
    const lines = [];
    if (step) lines.push(`- Step gagal: ${inline(this.clean(step.title))}`);
    if (location) lines.push(`- Lokasi error: ${this.location(location)}`);
    else if (test) lines.push(`- Lokasi spec: ${this.location(test.location)}`);
    lines.push('', fence + 'text', summary, fence, '');
    return lines;
  }

  onEnd(run) {
    if (this.attempts.length === 0 && this.runErrors.length === 0) return;

    const parts = Object.fromEntries(localTime.formatToParts(run.startTime).map(({ type, value }) => [type, value]));
    const date = `${parts.year}-${parts.month}-${parts.day}`;
    const time = `${parts.hour}:${parts.minute}:${parts.second}`;
    const timestamp = `${date}_${time.replaceAll(':', '-')}-${parts.fractionalSecond}`;
    const reportDir = path.join(this.projectDir, 'reports');
    const counts = new Map();
    const rows = [];
    const failures = [];

    for (const { test, result } of this.attempts) {
      const { status, duration, retry, errors } = result;
      const title = inline(this.clean(test.title));
      const project = inline(test.parent.project()?.name ?? '—');
      counts.set(status, (counts.get(status) ?? 0) + 1);
      rows.push(`| ${title} | ${project} | ${retry + 1} | ${formatDuration(duration)} | ${status} |`);
      if (!errors.length) continue;

      failures.push(`### ${title} (${project}, percobaan ${retry + 1})`, '');
      for (const error of errors) {
        failures.push(...this.errorDetails(error, failedBusinessStep(result.steps, error), test));
      }
    }

    const summary = [...counts].map(([status, count]) => `${status} ${count}`).join(', ') || '—';
    const lines = [
      '# QA Mart POS — Playwright Test Report',
      '',
      `- Waktu mulai: ${date} ${time} WIB`,
      `- Durasi run: ${formatDuration(run.duration)}`,
      `- Status run: ${run.status}`,
      `- Hasil per percobaan: ${summary}`,
      '',
      '## Hasil test',
      '',
      '| Test case | Project | Percobaan | Durasi | Status |',
      '| --- | --- | ---: | ---: | --- |',
      ...rows,
      '',
    ];
    if (failures.length) lines.push('## Detail kegagalan', '', ...failures);
    if (this.runErrors.length) {
      lines.push('## Error runner', '');
      for (const error of this.runErrors) lines.push(...this.errorDetails(error));
    }

    try {
      fs.mkdirSync(reportDir, { recursive: true });
      const filename = `qa-mart-pos-${timestamp}.md`;
      const reportFile = path.join(reportDir, filename);
      const content = lines.join('\n');
      try {
        fs.writeFileSync(reportFile, content, { encoding: 'utf8', flag: 'wx' });
      } catch (error) {
        if (error.code !== 'EEXIST') throw error;
        fs.writeFileSync(path.join(reportDir, `qa-mart-pos-${timestamp}-${process.pid}.md`), content, { encoding: 'utf8', flag: 'wx' });
      }
    } catch (error) {
      console.error(`Markdown reporter: ${error.message}`);
      return { status: 'failed' };
    }
  }
}

module.exports = MarkdownReporter;
