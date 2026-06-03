// Hunter B. Franklin
// CS361-400, Spring 2026

// Reminder Microservice, Big Pool (A9)

const request = require('supertest');
const { app, parseFrequency } = require('./reminderService');

function isoHoursAgo(h) {
  return new Date(Date.now() - h * 3600000).toISOString();
}

describe('POST /schedule', () => {
  test('returns 200 with next_due for valid frequency and start', async () => {
    const res = await request(app).post('/schedule').send({ frequency: 'daily', start: isoHoursAgo(2) });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('next_due');
    expect(new Date(res.body.next_due).toISOString()).toBe(res.body.next_due);
  });

  test('next_due is a valid ISO 8601 datetime', async () => {
    const res = await request(app).post('/schedule').send({ frequency: 'weekly', start: isoHoursAgo(48) });
    expect(res.status).toBe(200);
    expect(() => new Date(res.body.next_due)).not.toThrow();
  });

  test('returns 400 for missing frequency', async () => {
    const res = await request(app).post('/schedule').send({ start: isoHoursAgo(1) });
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
    expect(res.body.message.length).toBeGreaterThan(0);
  });

  test('returns 400 for malformed frequency', async () => {
    const res = await request(app).post('/schedule').send({ frequency: 'every_purple_moon', start: isoHoursAgo(1) });
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
  });

  test('returns 400 for missing start', async () => {
    const res = await request(app).post('/schedule').send({ frequency: 'daily' });
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
  });

  test('returns 400 for malformed start datetime', async () => {
    const res = await request(app).post('/schedule').send({ frequency: 'daily', start: 'not-a-date' });
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
  });

  test('supports every_2_days pattern', async () => {
    const res = await request(app).post('/schedule').send({ frequency: 'every_2_days', start: isoHoursAgo(1) });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('next_due');
  });

  test('returns expected_count for a 7-day daily period', async () => {
    const periodStart = new Date(Date.now() - 7 * 86400000).toISOString();
    const periodEnd   = new Date().toISOString();
    const res = await request(app).post('/schedule').send({
      frequency: 'daily', start: periodStart, period_start: periodStart, period_end: periodEnd,
    });
    expect(res.status).toBe(200);
    expect(res.body.expected_count).toBe(7);
  });

  test('supports hourly frequency', async () => {
    const res = await request(app).post('/schedule').send({ frequency: 'hourly', start: isoHoursAgo(0.5) });
    expect(res.status).toBe(200);
  });
});

describe('GET /schedule/status', () => {
  test('returns overdue: true when interval has passed', async () => {
    const res = await request(app).get('/schedule/status').query({ frequency: 'daily', last_completed: isoHoursAgo(49) });
    expect(res.status).toBe(200);
    expect(res.body.overdue).toBe(true);
    expect(res.body).toHaveProperty('next_due');
  });

  test('returns overdue: false when interval has not passed', async () => {
    const res = await request(app).get('/schedule/status').query({ frequency: 'daily', last_completed: isoHoursAgo(1) });
    expect(res.status).toBe(200);
    expect(res.body.overdue).toBe(false);
  });

  test('returns 400 for missing frequency', async () => {
    const res = await request(app).get('/schedule/status').query({ last_completed: isoHoursAgo(1) });
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
  });

  test('returns 400 for missing last_completed', async () => {
    const res = await request(app).get('/schedule/status').query({ frequency: 'daily' });
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
  });

  test('returns 400 for invalid last_completed', async () => {
    const res = await request(app).get('/schedule/status').query({ frequency: 'daily', last_completed: 'bad-date' });
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
  });

  test('includes checked_at in response', async () => {
    const res = await request(app).get('/schedule/status').query({ frequency: 'weekly', last_completed: isoHoursAgo(1) });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('checked_at');
  });

  test('responds within 200ms', async () => {
    const start = Date.now();
    await request(app).get('/schedule/status').query({ frequency: 'daily', last_completed: isoHoursAgo(1) });
    expect(Date.now() - start).toBeLessThan(200);
  });
});

describe('parseFrequency (unit)', () => {
  test('parses daily',        () => expect(parseFrequency('daily')).toBe(86400000));
  test('parses weekly',       () => expect(parseFrequency('weekly')).toBe(7 * 86400000));
  test('parses hourly',       () => expect(parseFrequency('hourly')).toBe(3600000));
  test('parses every_2_days', () => expect(parseFrequency('every_2_days')).toBe(2 * 86400000));
  test('parses every_3_weeks',() => expect(parseFrequency('every_3_weeks')).toBe(3 * 7 * 86400000));
  test('returns null for unknown', () => expect(parseFrequency('sometimes')).toBeNull());
  test('returns null for null',    () => expect(parseFrequency(null)).toBeNull());
});

describe('GET /health', () => {
  test('returns ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});