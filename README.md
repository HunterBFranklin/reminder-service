# Reminder Service
## `Owner:` Hunter Franklin
### Description:
A microservice that takes a frequency and duration and returns scheduling metadata, such as next due time, overdue status, and expected completion count for a given period. Any application that needs to schedule or surface recurring tasks can call it to offload that logic.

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
