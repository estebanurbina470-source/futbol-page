/* Answers open questions on the public site with Claude, inside strict limits. SWITCHED OFF until ASK_ON is "yes".

   Secrets to set in Supabase, never in this repository: ANTHROPIC_API_KEY, ASK_SALT (any long random text), ASK_ON.
   Optional: ASK_MODEL, ASK_MONTH_USD (80), ASK_DAY_USD (5), ASK_PER_DAY (20 questions a visitor), ASK_PER_MINUTE (4).

   The browser sends a question and the names of pages, never instructions or facts. The facts come from js/facts.json
   on the site, so this can't be used as a free general chatbot, and the answers match the pages. */
import Anthropic from 'npm:@anthropic-ai/sdk@1.25.0';

const env = (k: string, or = '') => Deno.env.get(k) ?? or;
const SITE = env('ASK_SITE', 'https://estebanurbina470-source.github.io/futbol-page/');
const MODEL = env('ASK_MODEL', 'claude-opus-5-6');
// Dollars per million tokens: input, output, cache read, cache write.
const PRICES: Record<string, number[]> = { 'claude-opus-5-6': [4, 20, .2, 5], 'claude-sonnet-5-6': [2, 10, .1, 2.5], 'claude-haiku-5-5': [.1, .5, .01, .125] };
const MAX_OUT = 1500; // thinking counts too
const usd = (k: string, or: number) => { const n = Number(env(k, String(or))); if (!Number.isFinite(n) || n < 0) throw new Error(`${k} is not a number`); return n };

type Facts = { rules: string; league: string; teams: Record<string, string>; players: Record<string, string> };
let facts: Facts | null = null, read = 0;
async function book(): Promise<Facts> {
  if (facts && Date.now() - read < 6e5) return facts;
  try {
    const r = await fetch(`${SITE}js/facts.json`); if (!r.ok) throw new Error(`facts: ${r.status}`);
    facts = await r.json(); read = Date.now();
  } catch (e) { if (!facts) throw e } // an older copy is better than none
  return facts!;
}

async function db(name: string, body: unknown) {
  const key = env('SUPABASE_SERVICE_ROLE_KEY');
  const r = await fetch(`${env('SUPABASE_URL')}/rest/v1/rpc/${name}`, { method: 'POST', headers: { apikey: key, authorization: `Bearer ${key}`, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${name}: ${r.status}`);
  return r.status === 204 ? null : r.json();
}

// A code for one visitor for one day. The address itself is never stored.
async function visitor(req: Request) {
  const ip = req.headers.get('cf-connecting-ip') ?? req.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() ?? 'unknown';
  const text = `${env('ASK_SALT')}|${new Date().toISOString().slice(0, 10)}|${ip}`;
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('');
}

const short = (v: unknown, n: number) => typeof v === 'string' ? v.trim().slice(0, n) : '';
const list = (v: unknown, known: Record<string, string>, n: number) => Array.isArray(v) ? [...new Set(v)].filter((k): k is string => typeof k === 'string' && Object.hasOwn(known, k)).slice(0, n) : [];

export async function handle(req: Request): Promise<Response> {
  const origin = new URL(SITE).origin, headers = { 'access-control-allow-origin': origin, 'access-control-allow-headers': 'content-type, apikey, authorization', 'access-control-allow-methods': 'POST', vary: 'origin', 'content-type': 'application/json' };
  const say = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (req.method !== 'POST' || req.headers.get('origin') !== origin) return say({ stop: 'closed' }, 403);
  const price = PRICES[MODEL];
  if (env('ASK_ON') !== 'yes' || !env('ANTHROPIC_API_KEY') || env('ASK_SALT').length < 16 || !price) return say({ stop: 'off' });
  try {
    const raw = await req.text(); if (raw.length > 8000) return say({ stop: 'long' }, 413);
    const body = JSON.parse(raw), question = short(body?.question, 300); if (!question) return say({ stop: 'empty' }, 400);
    const b = await book(), teams = list(body.teams, b.teams, 3), players = list(body.players, b.players, 5);
    const past = (Array.isArray(body.past) ? body.past.slice(-4) : []).map((m: { me?: unknown; text?: unknown }) => `${m?.me ? 'Visitor' : 'You'}: ${short(m?.text, 600)}`).join('\n');
    const system = `${b.rules}\n${b.league}`;
    const user = `${[...teams.map(t => b.teams[t]), ...players.map(p => b.players[p])].join('\n')}\n\n${past ? `The conversation so far:\n${past}\n\n` : ''}The visitor asks: ${question}`;
    const [inn, out, hit, write] = price;
    // At least two characters to a token, so this is more than it can cost.
    const reserve = Math.ceil((system.length + user.length) / 2 * Math.max(inn, write) + MAX_OUT * out);
    const go = await db('ask_begin', { who: await visitor(req), reserve, minute_max: usd('ASK_PER_MINUTE', 4), day_max: usd('ASK_PER_DAY', 20), day_cap: usd('ASK_DAY_USD', 5) * 1e6, month_cap: usd('ASK_MONTH_USD', 80) * 1e6 });
    if (go.stop) return say({ stop: go.stop });
    // One try only: a silent second try could cost twice what was set aside. No fallback model for the same reason.
    const claude = new Anthropic({ apiKey: env('ANTHROPIC_API_KEY'), maxRetries: 0, timeout: 45_000 });
    try {
      const r = await claude.messages.create({ model: MODEL, max_tokens: MAX_OUT, output_config: { effort: 'low' }, system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }], messages: [{ role: 'user', content: user }] });
      const u = r.usage; await db('ask_end', { ask: go.id, spent: Math.ceil(u.input_tokens * inn + u.output_tokens * out + (u.cache_read_input_tokens ?? 0) * hit + (u.cache_creation_input_tokens ?? 0) * write) });
      const text = r.content.map(c => c.type === 'text' ? c.text : '').join('').trim();
      return r.stop_reason === 'end_turn' && text ? say({ text }) : say({ stop: 'none' });
    } catch (e) {
      // Refused before any work was done, for example when the credits have run out: nothing was spent.
      if (e instanceof Anthropic.APIError && e.status && e.status < 500) await db('ask_end', { ask: go.id, spent: 0 });
      console.error('claude', e instanceof Anthropic.APIError ? e.status : 'no answer');
      return say({ stop: 'busy' });
    }
  } catch (e) { console.error(e instanceof Error ? e.message : 'failed'); return say({ stop: 'busy' }) }
}
if (import.meta.main) Deno.serve(handle);
