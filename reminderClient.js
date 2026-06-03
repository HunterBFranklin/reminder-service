// Hunter B. Franklin
// CS361-400, Spring 2026

// Reminder Microservice, Big Pool (A9)

// Manual test client for reminder-service.
// Usage: 'node server.js' first, then 'node reminderClient.js [port]'.

const http = require('http');
const PORT = process.argv[2] || 3002;

function req(method, path, body) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const r = http.request(
      { hostname: 'localhost', port: PORT, path, method,
        headers: { 'Content-Type': 'application/json', ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}) } },
      res => {
        let raw = '';
        res.on('data', chunk => (raw += chunk));
        res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(raw) }));
      }
    );
    r.on('error', reject);
    if (data) r.write(data);
    r.end();
  });
}

function hoursAgo(h) { return new Date(Date.now() - h * 3600000).toISOString(); }

async function run() {
  console.log(`\n=== reminder-service test client (port ${PORT}) ===\n`);

  console.log('1. POST /schedule — daily, started 2h ago:');
  const r1 = await req('POST', '/schedule', { frequency: 'daily', start: hoursAgo(2) });
  console.log(`   Status: ${r1.status} | next_due: ${r1.body.next_due}`);

  console.log('\n2. POST /schedule — every_3_days:');
  const r2 = await req('POST', '/schedule', { frequency: 'every_3_days', start: hoursAgo(50) });
  console.log(`   Status: ${r2.status} | next_due: ${r2.body.next_due}`);

  const periodStart = new Date(Date.now() - 7 * 86400000).toISOString();
  const periodEnd   = new Date().toISOString();
  console.log('\n3. POST /schedule — daily with 7-day period:');
  const r3 = await req('POST', '/schedule', { frequency: 'daily', start: periodStart, period_start: periodStart, period_end: periodEnd });
  console.log(`   Status: ${r3.status} | expected_count: ${r3.body.expected_count}`);

  console.log('\n4. POST /schedule — bad frequency (400 expected):');
  const r4 = await req('POST', '/schedule', { frequency: 'whenever', start: hoursAgo(1) });
  console.log(`   Status: ${r4.status} | message: ${r4.body.message}`);

  console.log('\n5. GET /schedule/status — daily, 49h ago (overdue: true):');
  const r5 = await req('GET', `/schedule/status?frequency=daily&last_completed=${encodeURIComponent(hoursAgo(49))}`);
  console.log(`   Status: ${r5.status} | overdue: ${r5.body.overdue}`);

  console.log('\n6. GET /schedule/status — daily, 1h ago (overdue: false):');
  const r6 = await req('GET', `/schedule/status?frequency=daily&last_completed=${encodeURIComponent(hoursAgo(1))}`);
  console.log(`   Status: ${r6.status} | overdue: ${r6.body.overdue}`);

  console.log('\n=== Done ===\n');
}

run().catch(err => {
  console.error('Client error:', err.message);
  console.error('Is the server running? Start it with: node server.js');
  process.exit(1);
});