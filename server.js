// Hunter B. Franklin
// CS361-400, Spring 2026

// Reminder Microservice, Big Pool (A9)

const { app } = require('./reminderService');

const PORT = process.env.PORT || 3002;
app.listen(PORT, () => {
  console.log(`[reminder-service] running on port ${PORT}`);
  console.log(`[reminder-service] POST /schedule       — returns next due datetime`);
  console.log(`[reminder-service] GET  /schedule/status — returns overdue status`);
});