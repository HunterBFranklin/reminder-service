// Hunter B. Franklin
// CS361-400, Spring 2026

// Reminder Microservice, Big Pool (A9)

const express = require('express');
const app = express();
app.use(express.json());

let reqCount = 0;
 
// Log every incoming request with a short timestamp and request number.
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const now = new Date();
    const ts  = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}:${String(now.getSeconds()).padStart(2,'0')}`;
    reqCount++;
    console.log(`#${reqCount} [${ts}] [reminder-service] ${req.method} ${req.url} → ${res.statusCode} (${Date.now() - start}ms)`);
  });
  next();
});

// Named frequency → milliseconds.
const FREQUENCY_MS = {
  hourly:  60 * 60 * 1000,
  daily:   24 * 60 * 60 * 1000,
  weekly:  7 * 24 * 60 * 60 * 1000,
  monthly: 30 * 24 * 60 * 60 * 1000,
  yearly:  365 * 24 * 60 * 60 * 1000,
};

// Parses a frequency string into milliseconds.
// Accepts named values ("daily") or patterns like "every_2_days" / "every_3_weeks".
// Returns null if unrecognized.
function parseFrequency(frequency) {
  if (!frequency || typeof frequency !== 'string') return null;
  const lower = frequency.trim().toLowerCase();
  if (FREQUENCY_MS[lower]) return FREQUENCY_MS[lower];

  const match = lower.match(/^every[_ ](\d+)[_ ](hour|day|week|month|year)s?$/);
  if (match) {
    const unitMs = { hour: 3600000, day: 86400000, week: 604800000, month: 2592000000, year: 31536000000 };
    return parseInt(match[1], 10) * unitMs[match[2]];
  }
  return null;
}

// Returns the next due Date given a start timestamp and interval.
function getNextDue(startMs, frequencyMs) {
  const now = Date.now();
  if (startMs > now) return new Date(startMs);
  const periods = Math.floor((now - startMs) / frequencyMs) + 1;
  return new Date(startMs + periods * frequencyMs);
}

// Returns how many complete occurrences fit between two timestamps.
function getExpectedCount(startMs, endMs, frequencyMs) {
  if (endMs <= startMs) return 0;
  return Math.floor((endMs - startMs) / frequencyMs);
}

// POST /schedule:
// Body: { frequency, start, period_start?, period_end? }.
// Returns: { next_due, expected_count? }.
app.post('/schedule', (req, res) => {
  const { frequency, start, period_start, period_end } = req.body;

  const freqMs = parseFrequency(frequency);
  if (!freqMs) {
    return res.status(400).json({ message: `Invalid or missing frequency "${frequency}". Supported: hourly, daily, weekly, monthly, yearly, or "every_N_days/weeks/etc".` });
  }
  if (!start) return res.status(400).json({ message: 'start datetime is required' });

  const startMs = new Date(start).getTime();
  if (isNaN(startMs)) return res.status(400).json({ message: `Invalid start datetime: "${start}". Use ISO 8601.` });

  const response = { next_due: getNextDue(startMs, freqMs).toISOString() };

  if (period_start && period_end) {
    const psMs = new Date(period_start).getTime();
    const peMs = new Date(period_end).getTime();
    if (!isNaN(psMs) && !isNaN(peMs)) response.expected_count = getExpectedCount(psMs, peMs, freqMs);
  }

  return res.status(200).json(response);
});

// GET /schedule/status?frequency=&last_completed=.
// Returns: { overdue, next_due, checked_at }.
app.get('/schedule/status', (req, res) => {
  const { frequency, last_completed } = req.query;

  const freqMs = parseFrequency(frequency);
  if (!freqMs) {
    return res.status(400).json({ message: `Invalid or missing frequency "${frequency}". Supported: hourly, daily, weekly, monthly, yearly, or "every_N_days/weeks/etc".` });
  }
  if (!last_completed) return res.status(400).json({ message: 'last_completed datetime is required' });

  const lastMs = new Date(last_completed).getTime();
  if (isNaN(lastMs)) return res.status(400).json({ message: `Invalid last_completed datetime: "${last_completed}". Use ISO 8601.` });

  const nextDue = new Date(lastMs + freqMs);
  const now = new Date();

  return res.status(200).json({ overdue: now > nextDue, next_due: nextDue.toISOString(), checked_at: now.toISOString() });
});

// GET /health:
app.get('/health', (req, res) => res.json({ status: 'ok' }));

module.exports = { app, parseFrequency, getNextDue, getExpectedCount };