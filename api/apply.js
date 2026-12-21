/**
 * POST /api/apply
 *
 * Receives a job application from the website forms and creates a row
 * in the Notion "Job Applications" database (under Command Centre).
 *
 * Required env var: NOTION_API_KEY
 *   1. Create an internal integration at https://www.notion.so/my-integrations
 *   2. In Notion, open the Job Applications database → ⋯ → Connections → add the integration
 *   3. Set NOTION_API_KEY in Vercel → Project Settings → Environment Variables
 */

const NOTION_DB_ID = 'f1fad0eb1325443fbbc195f23e3dda61'; // Job Applications database

const VALID_POSITIONS = [
  'Climbing Gym Manager',
  'Route Setter',
  'Floor Staff',
  'General expression of interest',
];

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.NOTION_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'NOTION_API_KEY environment variable is not set.' });
  }

  const {
    first_name = '',
    last_name  = '',
    email      = '',
    phone      = '',
    suburb     = '',
    position   = '',
    cv_link    = '',
    message    = '',
  } = req.body || {};

  const name = `${first_name} ${last_name}`.trim();
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Missing required fields: name, email, message.' });
  }

  const safePosition = VALID_POSITIONS.includes(position)
    ? position
    : 'General expression of interest';

  // Notion rich_text blocks cap at 2000 chars each
  const messageChunks = String(message).match(/[\s\S]{1,2000}/g) || [];

  const properties = {
    'Name':        { title: [{ text: { content: name.slice(0, 200) } }] },
    'Email':       { email: String(email).slice(0, 200) },
    'Position':    { select: { name: safePosition } },
    'Application': { rich_text: messageChunks.slice(0, 5).map(chunk => ({ text: { content: chunk } })) },
    'Status':      { select: { name: 'New' } },
    'Source':      { select: { name: 'Website' } },
    'Applied':     { date: { start: new Date().toISOString().slice(0, 10) } },
  };
  if (phone)   properties['Phone']  = { phone_number: String(phone).slice(0, 50) };
  if (suburb)  properties['Suburb'] = { rich_text: [{ text: { content: String(suburb).slice(0, 200) } }] };
  if (cv_link && /^https?:\/\//i.test(cv_link)) properties['CV / LinkedIn'] = { url: String(cv_link).slice(0, 500) };

  try {
    const upstream = await fetch('https://api.notion.com/v1/pages', {
      method: 'POST',
      headers: {
        'Authorization':  `Bearer ${apiKey}`,
        'Notion-Version': '2022-06-28',
        'Content-Type':   'application/json',
      },
      body: JSON.stringify({
        parent: { database_id: NOTION_DB_ID },
        properties,
      }),
    });

    if (!upstream.ok) {
      const detail = await upstream.text();
      console.error('Notion API error:', upstream.status, detail);
      return res.status(502).json({ error: `Notion API returned ${upstream.status}` });
    }

    return res.status(200).json({ success: true });

  } catch (err) {
    console.error('apply.js error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
