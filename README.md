# Smart Awaaz (सोनू आवाज़)

**Free Hindi text-to-speech in the browser** — live at **https://smartawaaz.me**

Smart Awaaz turns Hindi (Devanagari) and Hinglish text into natural-sounding audio, for students, teachers, YouTubers and small creators who need Hindi voice-overs without costly software.

## Features
- Hindi UI, works on low-end Android phones and desktop browsers
- Multiple voice engines: on-device browser voices, open-source Kokoro / Piper style voices, and premium Google Chirp HD voices
- Download audio (MP3/WAV), speed and pitch controls, long-text chunking
- Google sign-in, 10 free minutes per month, optional Pro plan (Razorpay)
- Admin dashboard: users, payments, traffic (`admin.html`)
- PWA: installable, `manifest.webmanifest`

## Project structure
| Path | What it is |
|---|---|
| `index.html` | Main TTS app |
| `pro.html` | Plans and checkout |
| `admin.html` | Admin dashboard (noindex) |
| `acct/` | Login, usage limits and billing client (`sa-billing.js`) |
| `kokoro/`, `mithi/`, `mithi-edge/`, `murli/`, `mui/`, `st/` | Voice engines and UI modules |
| `samples/` | Sample audio |
| `*-policy.html`, `terms.html` | Legal pages |

Backend runs on Supabase Edge Functions (auth, usage, payments, Chirp/Polly proxies); secrets are never stored in this repository.

## Run locally
It is a static site — no build step:

```bash
git clone https://github.com/sonukumarbank979858-cloud/awaaz.git
cd awaaz
python3 -m http.server 8080
# open http://localhost:8080
```

## Contributing
Issues and pull requests are welcome — especially new Hindi/Indian-language voices, pronunciation fixes, accessibility and performance improvements.

1. Fork the repo and create a branch
2. Make your change and test it in a browser
3. Open a pull request describing what changed

## License
[MIT](LICENSE) © 2026 Sonu Kumar

## Contact
smartaudio@gmail.com · https://smartawaaz.me/contact.html
