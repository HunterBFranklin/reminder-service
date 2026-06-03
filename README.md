# Reminder Microservice
## `Owner:` Hunter Franklin

### Description:
A microservice that takes a frequency and duration and returns scheduling metadata, such as next due time, overdue status, and expected completion count for a given period. Any application that needs to schedule or surface recurring tasks can call it to offload that logic.

### Use Case: 
Use in any application that needs to surface recurring events to offload next-due and overdue calculations entirely to the service.

## Setup
```bash
npm install
npm test
node server.js  # port 3002.
```
 
## `POST /schedule`
```js
fetch('http://localhost:3002/schedule', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    frequency: 'daily',
    start: '2025-06-01T12:00:00Z',
    // optional:
    period_start: '2025-06-01T00:00:00Z',
    period_end:   '2025-06-08T00:00:00Z',
  })
});
// { next_due: '2025-06-04T12:00:00.000Z', expected_count: 7 }
```
 
Supported frequencies: `hourly`, `daily`, `weekly`, `monthly`, `yearly`, or patterns like `every_2_days`, `every_3_weeks`.
 
Returns `400` with a descriptive message if frequency is missing or malformed.
 
## `GET /schedule/status`
```js
fetch('http://localhost:3002/schedule/status?frequency=daily&last_completed=2025-06-01T12:00:00Z');
// { overdue: true, next_due: '2025-06-02T12:00:00.000Z', checked_at: '...' }
```
 
Responds within 200ms for any valid request.
 
| Field | Type | Description |
|---|---|---|
| `next_due` | `string` | Next due datetime (ISO 8601) |
| `expected_count` | `number` | Expected completions in the given period |
| `overdue` | `boolean` | Whether the next due time has passed |
| `checked_at` | `string` | Server timestamp of the status check |

### User Stories / Func. Requirements / Quality Attributes / Non-Func. Requirements:

**`User Story #1:`** Get Next Due Time

> As a developer building a task management tool, I want to send a frequency and a reference start time and receive the next due datetime, so that my application can surface reminders without owning the scheduling logic.

**Functional Requirement:**
Given a valid frequency string and a start datetime, when a POST request is made to `/schedule`, then the response returns a 200 status with a `next_due` ISO 8601 datetime.
Given a missing or malformed frequency, when a POST request is made to `/schedule`, then the response returns a 400 status with a descriptive error message.

<br>

**`User Story #2:`** Check Overdue Status

> As a developer integrating a recurring task feature, I want to query whether a scheduled item is overdue given its frequency and last completion time, so that my application can flag overdue items without computing client-side.

**Functional Requirement:**
Given a frequency and a last-completed datetime that has passed its next due time, when a GET request is made to `/schedule/status`, then the response returns `overdue: true`.
Given a frequency and a last-completed datetime that has not yet passed its next due time, when a GET request is made to `/schedule/status`, then the response returns `overdue: false`.

**Quality Attribute & Non-functional Requirement:**
_Performance:_ The service must respond to any valid scheduling request within 200ms under normal load, so that dependent applications are not bottlenecked by scheduling lookups.
