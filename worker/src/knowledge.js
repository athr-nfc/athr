/* The page may attach sections of the Athr knowledge file with a question.
   That text comes from the browser, so it is treated as untrusted data:
   shape-checked, size-capped, stripped of control characters, and only ever
   placed inside the prompt's KNOWLEDGE fence. Anything else in the body is
   dropped - including a "system" role, a model name, or a temperature. */

import { LIMITS } from './config.js';

const CTRL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function cleanKnowledge(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const item of raw.slice(0, LIMITS.max_knowledge_items)) {
    if (!item || typeof item !== 'object') continue;
    const text = typeof item.text === 'string' ? item.text : '';
    const id = typeof item.id === 'string' ? item.id : '';
    const trimmed = text.replace(CTRL, ' ').trim();
    if (!trimmed) continue;
    out.push({ id: id.slice(0, 40), text: trimmed.slice(0, LIMITS.max_knowledge_chars) });
  }
  return out;
}
