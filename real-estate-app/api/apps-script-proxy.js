// Node serverless – pass raw body, echo upstream errors for debugging
export const config = { api: { bodyParser: false } };

const TARGET = 'https://script.google.com/macros/s/AKfycbxjGw3UToRq5GUcN34_rf_eeY9yG9RHwUvmsMmEfMv6WNzEPjhm5oka_7J00NghqXme/exec';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', '*');
  res.setHeader('Access-Control-Expose-Headers', '*');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const raw = Buffer.concat(chunks);

    const resp = await fetch(TARGET, {
      method: req.method,
      headers: { 'content-type': req.headers['content-type'] || 'application/json' },
      body: (req.method === 'GET' || req.method === 'HEAD') ? undefined : raw,
    });

    const buf = Buffer.from(await resp.arrayBuffer());
    const ct = resp.headers.get('content-type') || 'application/json; charset=utf-8';
    res.status(resp.status);
    res.setHeader('content-type', ct);
    res.send(buf);
  } catch (err) {
    // IMPORTANT: send text so we see exact failure instead of a generic 500 page
    res.status(500).setHeader('content-type', 'text/plain; charset=utf-8')
       .send('Proxy error: ' + String(err));
  }
}