// AWS Lambda handler for the website contact form (API Gateway HTTP API, POST /api/contact).
// Not deployed. Stores each lead in a DynamoDB table named by the LEADS_TABLE environment variable.
// Requires: Node.js 20+ runtime (AWS SDK v3 is included), IAM permission dynamodb:PutItem on that table.
import { DynamoDBClient, PutItemCommand } from '@aws-sdk/client-dynamodb';
import { randomUUID } from 'node:crypto';
import { validateLead } from './validate.mjs';

const db = new DynamoDBClient({});
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || '';

const reply = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', ...(ALLOWED_ORIGIN ? { 'Access-Control-Allow-Origin': ALLOWED_ORIGIN } : {}) },
  body: JSON.stringify(body),
});

export async function handler(event) {
  let data;
  try { data = JSON.parse(event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString() : event.body || ''); } catch { data = null; }
  const result = validateLead(data);
  if (!result.ok) return reply(result.status, { error: result.error });
  if (result.spam) return reply(201, { ok: true });
  const item = { id: randomUUID(), receivedAt: new Date().toISOString(), ...result.lead };
  await db.send(new PutItemCommand({
    TableName: process.env.LEADS_TABLE,
    Item: Object.fromEntries(Object.entries(item).map(([k, v]) => [k, { S: String(v) }])),
  }));
  return reply(201, { ok: true });
}
