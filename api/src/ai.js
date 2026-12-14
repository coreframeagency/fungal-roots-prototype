/* AI access. One small adapter so the provider can change without touching the routes.
   The model never writes SQL or free-form instructions we run: it fills a fixed schema, and the server validates every field. */
import { config } from './config.js';
import { q } from './db.js';
import { getSettings } from './settings.js';

let transport = null; // tests replace this
export const setAiTransport = fn => { transport = fn; };
export const aiConfigured = () => !!(transport || config.aiKey);

export class AiError extends Error {
  constructor(status, message, code) { super(message); this.status = status; this.code = code; }
}

/* Per-user daily cap and a monthly cap for the whole site, so a bug or a leaked login cannot run up a bill. */
export async function checkCaps(userId) {
  const cap = await getSettings();
  const day = await q("select count(*)::int n from ai_usage where user_id = $1 and at > now() - interval '1 day'", [userId]);
  if (day.rows[0].n >= cap.aiDailyPerUser) throw new AiError(429, 'You have reached today’s limit for AI requests. Try again tomorrow.', 'ai_user_cap');
  const mon = await q("select count(*)::int n from ai_usage where at > date_trunc('month', now())");
  if (mon.rows[0].n >= cap.aiMonthlyTotal) throw new AiError(429, 'The monthly AI limit has been reached. An admin can raise it.', 'ai_site_cap');
}

/* Ask the model to fill `tool` (a JSON schema). Returns the filled object. */
export async function callTool({ model, system, content, tool, maxTokens = 900 }) {
  if (transport) return transport({ model, system, content, tool });
  if (!config.aiKey) throw new AiError(503, 'AI is not connected yet. An admin needs to add the AI key.', 'ai_not_configured');
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 40000);
  try {
    if (config.aiProvider === 'openai') {
      const parts = content.map(c => c.type === 'text' ? { type: 'text', text: c.text } : { type: 'image_url', image_url: { url: `data:${c.media_type};base64,${c.data}` } });
      const r = await fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', signal: ctl.signal, headers: { 'content-type': 'application/json', authorization: 'Bearer ' + config.aiKey },
        body: JSON.stringify({ model, max_tokens: maxTokens, messages: [{ role: 'system', content: system }, { role: 'user', content: parts }], tools: [{ type: 'function', function: { name: tool.name, description: tool.description, parameters: tool.schema } }], tool_choice: { type: 'function', function: { name: tool.name } } }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new AiError(502, 'The AI service did not accept the request.', 'ai_upstream');
      const args = j.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
      return { input: JSON.parse(args || '{}'), usage: { in: j.usage?.prompt_tokens, out: j.usage?.completion_tokens } };
    }
    const parts = content.map(c => c.type === 'text' ? { type: 'text', text: c.text } : { type: 'image', source: { type: 'base64', media_type: c.media_type, data: c.data } });
    const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', signal: ctl.signal, headers: { 'content-type': 'application/json', 'x-api-key': config.aiKey, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model, max_tokens: maxTokens, system, messages: [{ role: 'user', content: parts }], tools: [{ name: tool.name, description: tool.description, input_schema: tool.schema }], tool_choice: { type: 'tool', name: tool.name } }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new AiError(502, 'The AI service did not accept the request.', 'ai_upstream');
    const use = (j.content || []).find(b => b.type === 'tool_use');
    if (!use) throw new AiError(502, 'The AI service returned nothing usable.', 'ai_empty');
    return { input: use.input, usage: { in: j.usage?.input_tokens, out: j.usage?.output_tokens } };
  } catch (e) {
    if (e instanceof AiError) throw e;
    throw new AiError(504, e.name === 'AbortError' ? 'The AI service took too long. Try again.' : 'Could not reach the AI service.', 'ai_network');
  } finally { clearTimeout(t); }
}

export const logUsage = (userId, kind, usage) =>
  q('insert into ai_usage (user_id, kind, tokens_in, tokens_out) values ($1, $2, $3, $4)', [userId, kind, usage?.in ?? null, usage?.out ?? null]);
