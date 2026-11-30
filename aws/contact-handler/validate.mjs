// Shared lead validation used by the local server and the Lambda handler.
const FIELDS = { name: 120, email: 200, company: 160, role: 120, segment: 40, volume: 40, plan: 40, message: 4000 };
const ENUMS = {
  segment: ['', 'food-beverage', 'pharma', 'other-shipper', '3pl', 'broker', 'other'],
  volume: ['', 'lt500', '500-3000', '3000-10000', 'gt10000'],
  plan: ['', 'pilot', 'growth', 'enterprise', 'question'],
};

export function validateLead(data) {
  if (!data || typeof data !== 'object') return { ok: false, status: 400, error: 'Invalid request body' };
  if (data.website) return { ok: true, spam: true }; // honeypot filled: accept silently, store nothing
  const lead = {};
  for (const [k, max] of Object.entries(FIELDS)) {
    const v = typeof data[k] === 'string' ? data[k].trim() : '';
    if (v.length > max) return { ok: false, status: 400, error: `${k} is too long` };
    lead[k] = v;
  }
  if (!lead.name || !lead.company) return { ok: false, status: 400, error: 'Name and company are required' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email)) return { ok: false, status: 400, error: 'A valid work email is required' };
  if (data.consent !== 'yes') return { ok: false, status: 400, error: 'Consent is required' };
  for (const [k, allowed] of Object.entries(ENUMS)) if (!allowed.includes(lead[k])) return { ok: false, status: 400, error: `Invalid ${k}` };
  return { ok: true, lead };
}
