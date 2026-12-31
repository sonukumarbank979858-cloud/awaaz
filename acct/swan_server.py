# Swan 1.2 (MyJellyLabs, Apache-2.0) server for smartawaaz.me (tab 🦢 Swan) on Kaggle GPU (2x T4). URL announced on ntfy.
# Voice: deep male Hindi, cloned from the model's own sample 03_hindi_deep_male so every part sounds the same.
# PIN is checked against the site's own PIN service; no secret is stored here.
import os, subprocess, re, io, time, threading, json, queue, urllib.request
def sh(c): print('>>', c, flush=True); subprocess.run(c, shell=True, check=True)
sh("pip install -q 'voxcpm>=2.0.2' soundfile fastapi uvicorn pydub huggingface_hub")
sh("wget -q -O /tmp/cf https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 && chmod +x /tmp/cf")
TOPIC = 'awaaz-swan-8d41c6e2a97f'
HOURS, IDLE = 11.0, 45*60
STOP = time.time() + HOURS*3600
LAST = [time.time()]
import numpy as np, soundfile as sf, torch
from huggingface_hub import snapshot_download
D = snapshot_download('myjellylabs/Swan-1.2', local_dir='/tmp/swan')
cf = os.path.join(D, 'config.json'); c = json.load(open(cf))
if torch.cuda.get_device_capability(0)[0] < 8:  # T4: native fp16 instead of slow bf16 emulation (model card note)
    def fix(o):
        if isinstance(o, dict):
            for k, v in o.items():
                if v == 'bfloat16': o[k] = 'float16'
                else: fix(v)
        elif isinstance(o, list):
            for v in o: fix(v)
    fix(c); json.dump(c, open(cf, 'w'), indent=2)
REF = os.path.join(D, 'eval_samples', '03_hindi_deep_male.wav')
STY = '(calm, steady soothing deep, resonant male Hindi voice)'
from voxcpm import VoxCPM
NG = max(1, torch.cuda.device_count())
MODELS = queue.Queue()
for g in range(NG):
    try: m = VoxCPM.from_pretrained(D, load_denoiser=False, optimize=False, device=f'cuda:{g}')
    except TypeError:
        torch.cuda.set_device(g); m = VoxCPM.from_pretrained(D, load_denoiser=False, optimize=False)
    MODELS.put(m); print('loaded on gpu', g, flush=True)
SR = 48000
BUSY = [0]
OK = set()
def pinok(p):
    p = str(p or '').strip()
    if not p: return False
    if p in OK: return True
    try:
        r = urllib.request.urlopen(urllib.request.Request('https://rypdlwistramwltrekgt.supabase.co/functions/v1/chirp',
            data=json.dumps({'action': 'status', 'pin': p}).encode(), headers={'content-type': 'application/json'}, method='POST'), timeout=20)
        if r.status == 200: OK.add(p); return True
    except Exception as e: print('pin', e, flush=True)
    return False
PACE = {'slow': 0.9, 'fast': 1.1}
def gen1(m, t, steps):
    kw = dict(text=STY + t, cfg_value=2.0, inference_timesteps=steps, normalize=False, denoise=False, retry_badcase=True)
    for k in ('reference_wav_path', 'prompt_wav_path'):
        try: return m.generate(**{**kw, k: REF})
        except TypeError: pass
    return m.generate(**kw)
def sents(text, n=220):
    out, cur = [], ''
    for s in re.findall(r'[^।.!?॥\n]+[।.!?॥]*', text):
        s = s.strip()
        if not s: continue
        if cur and len(cur) + len(s) + 1 > n: out.append(cur); cur = ''
        cur = (cur + ' ' + s).strip()
    if cur: out.append(cur)
    return out or [text]
def speak(text, mode='balanced', pace=''):
    steps = {'fast': 6, 'balanced': 8, 'studio': 10}.get(mode, 8)
    m = MODELS.get(); BUSY[0] += 1
    try:
        gap = np.zeros(int(SR*0.25), dtype=np.float32); wavs = []
        for s in sents(text): wavs += [np.asarray(gen1(m, s, steps), dtype=np.float32), gap]
        a = np.concatenate(wavs)
    finally: BUSY[0] -= 1; MODELS.put(m)
    f = f'/tmp/o{threading.get_ident()}.wav'; sf.write(f, a, SR)
    from pydub import AudioSegment
    seg = AudioSegment.from_wav(f)
    if pace in PACE: seg = seg._spawn(seg.raw_data, overrides={'frame_rate': int(seg.frame_rate*PACE[pace])}).set_frame_rate(SR)
    o = io.BytesIO(); seg.export(o, format='mp3', bitrate='160k'); return o.getvalue()
from fastapi import FastAPI, Request
from fastapi.responses import Response, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=['*'], allow_methods=['*'], allow_headers=['*'])
@app.get('/health')
def health(): return {'ok': True, 'until': int(STOP), 'busy': BUSY[0], 'gpus': NG}
@app.post('/tts')
async def ttsr(req: Request):
    d = await req.json()
    if not pinok(d.get('pin') or req.headers.get('x-pin')): return JSONResponse({'error': 'गलत PIN'}, 403)
    text = (d.get('text') or '').strip()[:3000]
    if not text: return JSONResponse({'error': 'खाली टेक्स्ट'}, 400)
    LAST[0] = time.time(); t0 = time.time()
    import asyncio
    mp3 = await asyncio.to_thread(speak, text, d.get('mode', 'balanced'), d.get('pace', ''))
    LAST[0] = time.time(); print('tts', len(text), 'chars', round(time.time()-t0, 1), 's', flush=True)
    return Response(mp3, media_type='audio/mpeg')
t0 = time.time(); speak('नमस्कार दोस्तों, स्मार्ट आवाज़ में आपका स्वागत है।'); print('warmup', round(time.time()-t0, 1), flush=True)
import uvicorn
threading.Thread(target=lambda: uvicorn.run(app, host='127.0.0.1', port=8000, log_level='warning'), daemon=True).start()
time.sleep(3)
def try_tunnel(cmd, pat, wait=60):
    pr = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, bufsize=1); found = [None]
    def rd():
        for line in pr.stdout:
            m = re.search(pat, line)
            if m and not found[0]: found[0] = m.group(0)
    threading.Thread(target=rd, daemon=True).start(); t0 = time.time()
    while time.time()-t0 < wait and not found[0] and pr.poll() is None: time.sleep(1)
    if not found[0]: pr.kill()
    return found[0]
subprocess.run("which ssh || (apt-get -qq update && apt-get -qq install -y openssh-client) || true", shell=True)
opts = ['-o', 'StrictHostKeyChecking=no', '-o', 'UserKnownHostsFile=/dev/null', '-o', 'ServerAliveInterval=30']
url = None
for cmd, pat in [(['/tmp/cf', 'tunnel', '--no-autoupdate', '--protocol', 'http2', '--url', 'http://127.0.0.1:8000'], r'https://[a-z0-9-]+\.trycloudflare\.com'),
                 (['ssh'] + opts + ['-R', '80:127.0.0.1:8000', 'nokey@localhost.run'], r'https://[a-z0-9]+\.lhr\.life'),
                 (['ssh', '-p', '443'] + opts + ['-R0:127.0.0.1:8000', 'a.pinggy.io'], r'https://[a-z0-9-]+\.[a-z.]*pinggy[a-z.]*')]:
    url = try_tunnel(cmd, pat)
    if url: break
print('URL', url, flush=True)
def post(o):
    try: urllib.request.urlopen(urllib.request.Request(f'https://ntfy.sh/{TOPIC}', data=json.dumps(o).encode(), method='POST'), timeout=20)
    except Exception as e: print('ntfy', e, flush=True)
def announce():
    while True: post({'url': url, 'until': int(STOP)}); time.sleep(600)
threading.Thread(target=announce, daemon=True).start()
while time.time() < STOP and (time.time()-LAST[0] < IDLE or BUSY[0]): time.sleep(30)
post({'url': None, 'until': 0}); print('bye (idle or time up)', flush=True)
