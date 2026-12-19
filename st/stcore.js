// Supertonic 3 core (ported from supertone-inc/supertonic web/helper.js, MIT) — environment-agnostic: pass `ort`.
const LANGS = ['en','ko','ja','ar','bg','cs','da','de','el','es','et','fi','fr','hi','hr','hu','id','it','lt','lv','nl','pl','pt','ro','ru','sk','sl','sv','tr','uk','vi','na'];

export function preprocess(text, lang) {
  text = text.normalize('NFKD');
  text = text.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F1E6}-\u{1F1FF}]+/gu, '');
  const rep = {'–':'-','‑':'-','—':'-','_':' ','\u201C':'"','\u201D':'"','\u2018':"'",'\u2019':"'",'´':"'",'`':"'",'[':' ',']':' ','|':' ','/':' ','#':' ','→':' ','←':' '};
  for (const [k, v] of Object.entries(rep)) text = text.replaceAll(k, v);
  text = text.replace(/[♥☆♡©\\]/g, '');
  text = text.replaceAll('@', ' at ');
  text = text.replace(/ ,/g, ',').replace(/ \./g, '.').replace(/ !/g, '!').replace(/ \?/g, '?').replace(/ ;/g, ';').replace(/ :/g, ':').replace(/ '/g, "'");
  while (text.includes('""')) text = text.replace('""', '"');
  while (text.includes("''")) text = text.replace("''", "'");
  text = text.replace(/\s+/g, ' ').trim();
  if (!/[.!?;:,'"')\]}…。」』】〉》›»]$/.test(text)) text += '.';
  if (!LANGS.includes(lang)) throw new Error('bad lang ' + lang);
  return `<${lang}>${text}</${lang}>`;
}

// Split long Hindi/English text into chunks (<= maxLen) on sentence ends incl. danda.
export function chunkText(text, maxLen = 250) {
  const out = [];
  const paras = text.replace(/\r/g, '').split(/\n+/).map(p => p.trim()).filter(Boolean);
  for (const p of paras) {
    const sents = p.split(/(?<=[।॥.!?])\s+/).filter(Boolean);
    let cur = '';
    const pushLong = (s) => {
      while (s.length > maxLen) {
        let k = s.lastIndexOf(',', maxLen); if (k < maxLen / 3) k = s.lastIndexOf(' ', maxLen); if (k < maxLen / 3) k = maxLen;
        out.push(s.slice(0, k + 1).trim()); s = s.slice(k + 1).trim();
      }
      return s;
    };
    for (let s of sents) {
      if (s.length > maxLen) { if (cur) { out.push(cur); cur = ''; } s = pushLong(s); if (!s) continue; }
      if ((cur ? cur.length + 1 : 0) + s.length <= maxLen) cur = cur ? cur + ' ' + s : s; else { if (cur) out.push(cur); cur = s; }
    }
    if (cur) out.push(cur);
  }
  return out.filter(x => /[\p{L}\p{N}]/u.test(x));
}

export class Supertonic {
  constructor(ort, cfg, indexer, sess) { this.ort = ort; this.cfg = cfg; this.indexer = indexer; this.s = sess; this.sr = cfg.ae.sample_rate; }

  static async create(ort, files, opts) {
    // files: {cfg, indexer, dp, enc, vec, voc} where onnx entries are Uint8Array
    const mk = (b) => ort.InferenceSession.create(b, opts);
    const dp = await mk(files.dp), enc = await mk(files.enc), vec = await mk(files.vec), voc = await mk(files.voc);
    return new Supertonic(ort, files.cfg, files.indexer, { dp, enc, vec, voc });
  }

  style(json) {
    const T = this.ort.Tensor;
    const t = json.style_ttl, d = json.style_dp;
    return { ttl: new T('float32', Float32Array.from(t.data.flat(Infinity)), t.dims), dp: new T('float32', Float32Array.from(d.data.flat(Infinity)), d.dims) };
  }

  async infer(text, lang, style, steps = 8, speed = 1.05, onStep = null) {
    const T = this.ort.Tensor;
    const s = preprocess(text, lang);
    const L = s.length;
    const ids = new BigInt64Array(L);
    for (let j = 0; j < L; j++) { const c = s.codePointAt(j); ids[j] = BigInt(c < this.indexer.length ? this.indexer[c] : -1); }
    const idsT = new T('int64', ids, [1, L]);
    const maskT = new T('float32', new Float32Array(L).fill(1), [1, 1, L]);
    const dpo = await this.s.dp.run({ text_ids: idsT, style_dp: style.dp, text_mask: maskT });
    const dur = dpo.duration.data[0] / speed;
    const eo = await this.s.enc.run({ text_ids: idsT, style_ttl: style.ttl, text_mask: maskT });
    const cs = this.cfg.ae.base_chunk_size * this.cfg.ttl.chunk_compress_factor;
    const wavLen = Math.floor(dur * this.sr);
    const latLen = Math.floor((wavLen + cs - 1) / cs);
    const dim = this.cfg.ttl.latent_dim * this.cfg.ttl.chunk_compress_factor;
    let xt = new Float32Array(dim * latLen);
    for (let i = 0; i < xt.length; i++) { const u1 = Math.max(1e-4, Math.random()), u2 = Math.random(); xt[i] = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2); }
    const lmT = new T('float32', new Float32Array(latLen).fill(1), [1, 1, latLen]);
    const totT = new T('float32', new Float32Array([steps]), [1]);
    for (let st = 0; st < steps; st++) {
      if (onStep) onStep(st + 1, steps);
      const out = await this.s.vec.run({ noisy_latent: new T('float32', xt, [1, dim, latLen]), text_emb: eo.text_emb, style_ttl: style.ttl, latent_mask: lmT, text_mask: maskT, current_step: new T('float32', new Float32Array([st]), [1]), total_step: totT });
      xt = Float32Array.from(out.denoised_latent.data);
    }
    const vo = await this.s.voc.run({ latent: new T('float32', xt, [1, dim, latLen]) });
    const w = vo.wav_tts.data;
    return w.length > wavLen && wavLen > 0 ? w.slice(0, wavLen) : w;
  }
}

export function toInt16(f32) { const o = new Int16Array(f32.length); for (let i = 0; i < f32.length; i++) { const v = Math.max(-1, Math.min(1, f32[i])); o[i] = v < 0 ? v * 32768 : v * 32767; } return o; }
