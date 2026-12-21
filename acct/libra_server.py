# Libra-TTS server for smartawaaz.me (tab 🦁 Libra) on Kaggle GPU. URL announced on ntfy.
# PIN is checked against the site's own PIN service; no secret is stored here.
import os, subprocess, re, io, time, threading, json, urllib.request
def sh(c): print('>>', c, flush=True); subprocess.run(c, shell=True, check=True)
sh("pip install -q 'libra-tts[cuda] @ https://github.com/ekambrar100/Libra-TTS/archive/refs/heads/main.zip' fastapi uvicorn pydub")
sh("wget -q -O /tmp/cf https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 && chmod +x /tmp/cf")
TOPIC = 'awaaz-libra-5c2e91f7b04d'
HOURS, IDLE = 11.0, 45*60
STOP = time.time() + HOURS*3600
LAST = [time.time()]
import numpy as np, soundfile as sf
from libra_tts import LibraTTS
tts = LibraTTS(compile=False)
lock = threading.Lock()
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
VOICES = ['omar', 'bob', 'jon', 'sam', 'nina', 'sofia', 'aliya', 'maya']
STYLES = ['warm', 'cheerful', 'excited', 'sad', 'calm', 'serious', 'tender', 'dramatic', 'documentary', 'wry', 'frightened', 'whispering']
def speak(text, voice='omar', style='', pace='', gap=0.25):
    kw = dict(voice=voice if voice in VOICES else 'omar', lang='hi', gap=gap)
    if style in STYLES: kw['style'] = style
    if pace in ('slow', 'fast'): kw['pace'] = pace
    with lock:
        a = tts.synthesize(text, **kw)
        f = f'/tmp/o{threading.get_ident()}.wav'; tts.save(f, a)
    from pydub import AudioSegment
    o = io.BytesIO(); AudioSegment.from_wav(f).export(o, format='mp3', bitrate='160k'); return o.getvalue()
from fastapi import FastAPI, Request
from fastapi.responses import Response, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=['*'], allow_methods=['*'], allow_headers=['*'])
@app.get('/health')
def health(): return {'ok': True, 'until': int(STOP), 'busy': lock.locked()}
@app.post('/tts')
async def ttsr(req: Request):
    d = await req.json()
    if not pinok(d.get('pin') or req.headers.get('x-pin')): return JSONResponse({'error': 'गलत PIN'}, 403)
    text = (d.get('text') or '').strip()[:6000]
    if not text: return JSONResponse({'error': 'खाली टेक्स्ट'}, 400)
    LAST[0] = time.time(); t0 = time.time()
    import asyncio
    mp3 = await asyncio.to_thread(speak, text, d.get('voice', 'omar'), d.get('style', ''), d.get('pace', ''), float(d.get('gap', 0.25)))
    LAST[0] = time.time(); print('tts', len(text), 'chars', round(time.time()-t0, 1), 's', flush=True)
    return Response(mp3, media_type='audio/mpeg')
t0 = time.time(); speak('नमस्कार दोस्तों, स्मार्ट एग्ज़ाम एकेडमी में आपका स्वागत है।'); print('warmup', round(time.time()-t0, 1), flush=True)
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
while time.time() < STOP and (time.time()-LAST[0] < IDLE or lock.locked()): time.sleep(30)
post({'url': None, 'until': 0}); print('bye (idle or time up)', flush=True)
