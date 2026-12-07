import express from 'express';
import { appendFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const app = express();
const dataDir = join(process.cwd(), 'private-data');
await mkdir(dataDir, { recursive: true, mode: 0o700 });

app.use(express.json({ limit: '32kb' }));
app.use(express.static('public'));

app.post('/api/contact', async (req, res) => {
  const read = key => typeof req.body?.[key] === 'string' ? req.body[key].trim() : '';
  const name = read('name');
  const email = read('email');
  const message = read('message');

  if (!name || name.length > 100 ||
      email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      message.length < 10 || message.length > 3000) {
    return res.status(400).json({ error: 'Enter a name, valid email, and message of 10–3000 characters.' });
  }

  try {
    const record = JSON.stringify({ name, email, message, receivedAt: new Date().toISOString() });
    await appendFile(join(dataDir, 'contact.jsonl'), record + '\n', { mode: 0o600 });
    return res.status(201).json({ ok: true });
  } catch {
    return res.status(500).json({ error: 'Could not save your message. Please try again.' });
  }
});

app.use((err, req, res, next) => {
  const status = err.status === 413 ? 413 : err.status === 400 ? 400 : 500;
  res.status(status).json({
    error: status === 413 ? 'Message is too large.' :
           status === 400 ? 'Invalid request.' : 'Something went wrong.'
  });
});

app.listen(process.env.PORT || 3000, () => {
  console.log(`Portfolio running at http://localhost:${process.env.PORT || 3000}`);
});
