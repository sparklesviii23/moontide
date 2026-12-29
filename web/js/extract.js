// Finds the actual prompt inside a post or page. Used by the app and by the browser extension.
// It only ever picks out text that is really there. When unsure it keeps everything.
(() => {
  const root = typeof window === 'undefined' ? globalThis : window, MT = root.MT = root.MT || {};
  const LABEL = /^[ \t>*_#\-\u2022\d.)]*(?:[\p{L}'\u2019.\-]+[ \t]+){0,4}prompts?(?:[ \t]*(?:#|no\.?|number)?[ \t]*\d{1,2})?[ \t]*(?:\([^)\n]{0,40}\))?[*_]*[ \t]*(?:[:\uFF1A]|\u{1F447}|\u2B07\uFE0F?|\u2193)+[*_ \t]*/imu;
  const TAIL = /^(?:#[\p{L}\p{N}_]+(?:\s+#[\p{L}\p{N}_]+)*|https?:\/\/\S+|follow\b.*|like\b.{0,60}|(?:rt|repost|retweet|bookmark|save this|share this)\b.*|(?:hope|let me know|thanks|enjoy|try it|credits?|via|source|made with|created with|model|tool)\b.{0,90}|[\u{1F447}\u2B07\uFE0F\u2193\s]+)$/iu;
  const KNOWN = [ // only names people actually write; nothing is guessed from style
    [/\b(?:gpt[- ]?)?6\.3[- ]?astra\b/i, 'openai:gpt-6.3-astra', '6.3 Astra'], [/\b(?:gpt[- ]?)?6\.2[- ]?astra\b/i, 'openai:gpt-6.2-astra', '6.2 Astra'], [/\b(?:gpt[- ]?)?6\.2[- ]?sol\b/i, 'openai:gpt-6.2-sol', '6.2 Sol'], [/\b(?:gpt[- ]?)?6\.1[- ]?terra\b/i, 'openai:gpt-6.1-terra', '6.1 Terra'],
    [/\bfable 5\.2\b/i, 'claude:claude-fable-5-2', 'Fable 5.2'], [/\bopus 5\.6\b/i, 'claude:claude-opus-5-6', 'Opus 5.6'], [/\bsonnet 5\.6\b/i, 'claude:claude-sonnet-5-6', 'Sonnet 5.6'], [/\bhaiku 5\.5\b/i, 'claude:claude-haiku-5-5', 'Haiku 5.5'],
    [/\bgemini(?: 4)? neon\b/i, 'gemini:gemini-4-neon-high', 'Gemini Neon'], [/\bgemini(?: 4)? carbon\b/i, 'gemini:gemini-4-carbon-high', 'Gemini Carbon'],
    [/\bmidjourney(?: v ?\d(?:\.\d)?)?\b/i], [/\bnano banana(?: \w+)?\b/i], [/\bflux(?:[. ]?\d(?:\.\d)?)?(?: (?:pro|dev|max|kontext))?\b/i], [/\bsora(?: \d)?\b/i], [/\bveo ?\d(?:\.\d)?\b/i], [/\bkling(?: ?(?:ai|\d(?:\.\d)?))?\b/i], [/\bseedance(?: \d(?:\.\d)?)?\b/i], [/\bseedream(?: \d(?:\.\d)?)?\b/i], [/\bdall[\u00b7\-. ]?e(?: ?\d)?\b/i], [/\bstable diffusion(?: \w+)?\b/i], [/\brunway(?: gen-?\d(?:\.\d)?)?\b/i], [/\bideogram(?: \d(?:\.\d)?)?\b/i], [/\brecraft\b/i], [/\bgrok imagine\b/i], [/\bgpt[- ]image(?:[- ]\d(?:\.\d)?)?\b/i],
    [/\b(?:chatgpt|codex|gpt-?\d(?:\.\d)?)\b/i, 'openai:any', 'ChatGPT'], [/\bclaude\b/i, 'claude:any', 'Claude'], [/\bgemini\b/i, 'gemini:any', 'Gemini'], [/\bgrok\b/i, 'grok:any', 'Grok'], [/\bperplexity\b/i, 'perplexity:any', 'Perplexity'],
  ];
  const SETTINGS = [['aspect ratio', /(?:--ar|aspect ratio\s*[:=]?)\s*(\d{1,2}(?:\.\d+)?\s?[:x]\s?\d{1,2}(?:\.\d+)?)/i], ['version', /--v(?:ersion)?\s+([\w.]+)/i], ['style', /(?:--style\s+|^[ \t]*style\s*[:=]\s*)([^\n,|]{2,40}?)(?=\s+--|\n|$|,|\|)/im], ['stylize', /--s(?:tylize)?\s+(\d+)/i], ['chaos', /--c(?:haos)?\s+(\d+)/i], ['seed', /(?:--seed|\bseed)\s*[:=]?\s*(\d{1,12})\b/i], ['steps', /\bsteps\s*[:=]\s*(\d{1,3})\b/i], ['guidance', /\b(?:cfg(?: scale)?|guidance(?: scale)?)\s*[:=]\s*([\d.]+)/i], ['sampler', /\bsampler\s*[:=]\s*([\w+ ]{2,30})/i], ['temperature', /\btemperature\s*[:=]\s*([\d.]+)/i], ['resolution', /\b(?:resolution|size)\s*[:=]\s*(\d{3,5}\s?[x\u00d7]\s?\d{3,5})/i], ['length', /\b(?:duration|length)\s*[:=]\s*(\d{1,3}\s?s(?:ec(?:onds)?)?)\b/i], ['negative prompt', /(?:negative prompt\s*[:=]\s*|--no\s+)([^\n]{2,300}?)(?=\s+--|\n|$)/i]];
  const TOPICS = [['photography', /\b(photo(?:graph\w*|realistic)?|35mm|85mm|bokeh|portrait|cinematic|kodak|film grain)\b/i], ['video', /\b(video|animation|camera (?:pan|move|dolly)|footage)\b/i], ['image', /\b(image|illustration|render|poster|logo|--ar)\b/i], ['design', /\b(ui|ux|interface|typograph\w*|landing page|figma|layout)\b/i], ['coding', /\b(code|codebase|refactor|debug|typescript|python|repo|pull request|unit tests?)\b/i], ['research', /\b(research|literature|research papers?|citations?|evidence)\b/i], ['writing', /\b(essay|rewrite|copywriting|blog|newsletter|tone of voice|proofread)\b/i], ['agents', /\b(agents?|autonomous|subagents?|tool calls?|agentic)\b/i], ['learning', /\b(teach|tutor|explain (?:it )?like|study|flashcards?)\b/i]];
  const tidy = s => (s || '').replace(/\r\n?/g, '\n').replace(/[\u200b\u2060\ufeff]/g, '').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim();
  const short = (s, n = 60) => { s = s.replace(/\s+/g, ' ').trim(); return s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '\u2026'; };
  const trimTail = s => { const l = tidy(s).split('\n'); while (l.length > 1 && (!l[l.length - 1].trim() || TAIL.test(l[l.length - 1].trim()))) l.pop(); let t = l.join('\n').trim(); const q = /^["\u201c'`]([\s\S]*)["\u201d'`]$/.exec(t); if (q && !/["\u201c\u201d]/.test(q[1])) t = q[1].trim(); return t; };
  const looksLikeCode = s => (s.match(/[;{}]\s*$|^\s*(?:import|const|let|def|class|function|return|#include|npm|pip|git|curl|\$)\b/gm) || []).length > s.split('\n').length * .3;

  // o: { text, codes: [], alts: [] }. Returns every prompt found, best first in reading order, and how it was found.
  MT.extract = o => {
    const text = tidy(typeof o === 'string' ? o : o.text), codes = [...(o.codes || [])].map(tidy).filter(c => c.length > 24), found = []; let how = 'whole';
    const add = (t, h) => { t = trimTail(t); if (t.length > 14 && !found.some(f => f.text === t || f.text.includes(t))) { found.push({ text: t }); how = h; } };
    for (const m of text.matchAll(/```[^\n]*\n([\s\S]*?)```/g)) codes.push(tidy(m[1]));
    const talks = /\bprompts?\b/i.test(text); for (const c of codes) if (!looksLikeCode(c) || (talks && c.length > 200)) add(c, 'code');
    if (!found.length) { // "Prompt:" labels, one or several
      const g = new RegExp(LABEL.source, 'gimu'), marks = [...text.matchAll(g)]; marks.forEach((m, i) => { const from = m.index + m[0].length, to = i + 1 < marks.length ? marks[i + 1].index : text.length, part = text.slice(from, to); if (part.trim()) add(part, 'label'); });
    }
    if (!found.length) { const i = text.search(/^\s*\{\s*"/m); if (i >= 0) { let d = 0; for (let k = i; k < text.length; k++) { if (text[k] === '{') d++; else if (text[k] === '}' && !--d) { const j = text.slice(i, k + 1); try { JSON.parse(j); add(j, 'json'); } catch { if (j.length > 60) add(j, 'json'); } break; } } } }
    if (!found.length) for (const m of text.matchAll(/[\u201c"]([^\u201c\u201d"]{40,})[\u201d"]/g)) add(m[1], 'quote');
    if (!found.length) for (const p of text.split(/\n{2,}/)) if (/\s--(?:ar|v|style|s|seed|no)\s/.test(p)) add(p, 'settings');
    if (!found.length && talks) { const p = text.split(/\n{2,}/); if (p.length > 1 && p[0].length < 240 && /(?:[:\u2193]|\u{1F447}|\u2B07\uFE0F?)\s*$/u.test(p[0])) add(p.slice(1).join('\n\n'), 'after'); }
    if (!found.length) for (const a of o.alts || []) if (a.length > 60 && /\bprompts?\b/i.test(text + a)) add(a.replace(/^prompt\s*:\s*/i, ''), 'alt');
    if (!found.length && text) found.push({ text });
    const all = [text, ...codes].join('\n'), settings = {}; for (const [k, r] of SETTINGS) { const m = r.exec(all); if (m) settings[k] = m[1].trim(); }
    let agent = null, model = null; for (const [r, id, name] of KNOWN) { const m = r.exec(all); if (!m) continue; if (id) agent = agent || id; model = model || name || m[0]; if (agent || !id) break; } if (model) settings.model = model;
    const hash = [...new Set([...text.matchAll(/(?:^|\s)#([\p{L}\p{N}_]{2,24})/gu)].map(m => m[1].toLowerCase()))], tags = [...new Set([...hash.filter(t => !/^(ai|prompts?|promptshare)$/.test(t)), ...TOPICS.filter(([, r]) => r.test(all)).map(([t]) => t)])].slice(0, 4);
    const before = text.split('\n').map(l => l.replace(/^[\s>*#\-\u2022]+/, '').trim()).find(l => l.length > 5 && !LABEL.test(l) && !TAIL.test(l)) || '', first = found[0]?.text || '', lead = before && !first.includes(before) ? before : first; let title = short((/^[\s\S]*?[.!?](?=\s|$)/.exec(lead) || [lead])[0].replace(/[:\u{1F447}\u2193\u2B07\uFE0F]+\s*$/u, '')); if (/^\s*\{/.test(title)) title = 'JSON prompt';
    found.forEach((f, i) => { f.title = found.length > 1 ? `${short(title, 48)} ${i + 1}` : title; });
    return { title: title.replace(/^\(?\d{1,2}\s*[\/.)]\s*(?:\d{1,2}\b[:.)]?\s*)?(?=\S)/, ''), prompts: found, how, agent, settings, tags, rest: how === 'whole' ? '' : tidy(found.reduce((t, f) => t.replace(f.text, ''), text)) };
  };
  MT.short = short; MT.tidy = tidy;
  // X puts the moment of posting inside every post number.
  MT.postDate = id => { try { return Number((BigInt(id) >> 22n) + 1288834974657n); } catch { return null; } };
  MT.suggestFolder = (folders, words) => { const w = words.toLowerCase(); let best = null, top = 0; for (const f of folders) { const parts = f.name.toLowerCase().split(/\W+/).filter(x => x.length > 2), n = parts.filter(x => w.includes(x.replace(/s$/, ''))).length / Math.max(1, parts.length); if (n > top) { top = n; best = f; } } return top >= .5 ? best.id : null; };
  // Things that should not leave this computer by accident.
  MT.secrets = t => { const S = [['an OpenAI key', /\bsk-(?!ant-)[A-Za-z0-9_-]{20,}/], ['an Anthropic key', /\bsk-ant-[A-Za-z0-9_-]{16,}/], ['a GitHub token', /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{40,})/], ['an AWS key', /\bAKIA[0-9A-Z]{16}\b/], ['a Google key', /\bAIza[\w-]{35}\b/], ['a Slack token', /\bxox[baprs]-[\w-]{10,}/], ['a private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/], ['a password', /\b(?:password|passwd|pwd|secret|api[_ -]?key)\s*[:=]\s*(?!\{\{|<|\[|your|xxx|\*{3})\S{6,}/i], ['a card number', /\b(?:4\d{3}|5[1-5]\d{2}|3[47]\d{2})[ -]?\d{4}[ -]?\d{4}[ -]?\d{2,4}\b/]]; return S.filter(([, r]) => r.test(t)).map(([n]) => n); };
})();
