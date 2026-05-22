// HaloPal Translate Controller
// TANPA API KEY - semua engine gratis & tanpa kartu kredit
//
// Engine 1: Google Translate (gtx client) - unlimited, gratis
// Engine 2: MyMemory                       - 1000 req/hari, gratis
// Engine 3: Lingva (open source)           - unlimited, gratis
// Engine 4: DeepL (opsional, jika punya key)

const LANG_MAP = {
  'Indonesia': { g: 'id',    m: 'id', l: 'id'    },
  'Inggris':   { g: 'en',    m: 'en', l: 'en'    },
  'Jepang':    { g: 'ja',    m: 'ja', l: 'ja'    },
  'Mandarin':  { g: 'zh-CN', m: 'zh', l: 'zh'    },
  'Korea':     { g: 'ko',    m: 'ko', l: 'ko'    },
  'Prancis':   { g: 'fr',    m: 'fr', l: 'fr'    },
  'Jerman':    { g: 'de',    m: 'de', l: 'de'    },
  'Arab':      { g: 'ar',    m: 'ar', l: 'ar'    },
  'Spanyol':   { g: 'es',    m: 'es', l: 'es'    },
  'Portugis':  { g: 'pt',    m: 'pt', l: 'pt'    },
  'Italia':    { g: 'it',    m: 'it', l: 'it'    },
  'Rusia':     { g: 'ru',    m: 'ru', l: 'ru'    },
  'Belanda':   { g: 'nl',    m: 'nl', l: 'nl'    },
  'Hindi':     { g: 'hi',    m: 'hi', l: 'hi'    },
  'Turki':     { g: 'tr',    m: 'tr', l: 'tr'    },
};

// ── Engine 1: Google Translate unofficial (gratis, tanpa key) ────────────────
async function googleTranslate(text, langCode) {
  const url = new URL('https://translate.googleapis.com/translate_a/single');
  url.searchParams.set('client', 'gtx');
  url.searchParams.set('sl',     'auto');
  url.searchParams.set('tl',     langCode);
  url.searchParams.set('dt',     't');
  url.searchParams.set('q',      text);

  const res = await fetch(url.toString(), {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': '*/*',
      'Accept-Language': 'en-US,en;q=0.9',
    },
    signal: AbortSignal.timeout(10000),
  });

  if (!res.ok) throw new Error(`Google HTTP ${res.status}`);
  const data = await res.json();

  const translated = data[0]
    ?.filter(chunk => chunk?.[0])
    ?.map(chunk => chunk[0])
    ?.join('') || '';

  if (!translated) throw new Error('Google: hasil kosong');
  return translated;
}

// ── Engine 2: MyMemory (gratis, 1000 req/hari, tanpa key) ───────────────────
async function myMemoryTranslate(text, langCode) {
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=auto|${langCode}`;

  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; HaloPal/1.0)',
      'Accept': 'application/json',
    },
    signal: AbortSignal.timeout(10000),
  });

  if (!res.ok) throw new Error(`MyMemory HTTP ${res.status}`);
  const data = await res.json();

  if (data.responseStatus !== 200) {
    throw new Error(data.responseDetails || `MyMemory status ${data.responseStatus}`);
  }

  const result = data.responseData?.translatedText;
  if (!result) throw new Error('MyMemory: hasil kosong');
  return result;
}

// ── Engine 3: Lingva (open source Google Translate frontend) ─────────────────
async function lingvaTranslate(text, langCode) {
  // Beberapa public instance Lingva
  const instances = [
    'https://lingva.garudalinux.org',
    'https://lingva.ml',
    'https://translate.plausibility.cloud',
    'https://lingva.thedaviddelta.com',
  ];

  for (const base of instances) {
    try {
      const url = `${base}/api/v1/auto/${langCode}/${encodeURIComponent(text)}`;
      const res = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; HaloPal/1.0)' },
        signal: AbortSignal.timeout(7000),
      });
      if (!res.ok) continue;
      const data = await res.json();
      if (data.translation) return data.translation;
    } catch { continue; }
  }
  throw new Error('Lingva: semua instance tidak tersedia');
}

// ── Engine 4: DeepL (opsional, jika sudah punya key) ─────────────────────────
async function deeplTranslate(text, targetLang) {
  const key = process.env.DEEPL_API_KEY;
  if (!key || key === 'your_deepl_api_key_here') throw new Error('NO_KEY');

  const deeplMap = {
    'id': 'ID', 'en': 'EN', 'ja': 'JA', 'zh-CN': 'ZH', 'ko': 'KO',
    'fr': 'FR', 'de': 'DE', 'ar': 'AR', 'es': 'ES', 'pt': 'PT',
    'it': 'IT', 'ru': 'RU', 'nl': 'NL', 'hi': 'HI', 'tr': 'TR',
  };

  const targetCode = deeplMap[targetLang];
  if (!targetCode) throw new Error('DeepL: bahasa tidak didukung');

  const isFree = key.endsWith(':fx');
  const baseUrl = isFree ? 'https://api-free.deepl.com/v2/translate' : 'https://api.deepl.com/v2/translate';

  const res = await fetch(baseUrl, {
    method: 'POST',
    headers: {
      'Authorization': `DeepL-Auth-Key ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ text: [text], target_lang: targetCode }),
    signal: AbortSignal.timeout(12000),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || `DeepL HTTP ${res.status}`);
  }

  const data = await res.json();
  const translated = data?.translations?.[0]?.text;
  if (!translated) throw new Error('DeepL: hasil kosong');
  return translated;
}

// ── Main handler ──────────────────────────────────────────────────────────────
exports.translate = async (req, res) => {
  const { text, targetLang } = req.body;

  if (!text?.trim() || !targetLang) {
    return res.status(400).json({ message: 'text dan targetLang wajib diisi' });
  }
  if (text.length > 1000) {
    return res.status(400).json({ message: 'Teks terlalu panjang (maks 1000 karakter)' });
  }

  const langs = LANG_MAP[targetLang];
  if (!langs) {
    return res.status(400).json({ message: `Bahasa "${targetLang}" tidak didukung` });
  }

  // Urutan engine — semua gratis & tanpa kartu kredit
  const engines = [
    { name: 'DeepL',    fn: () => deeplTranslate(text, langs.g)     }, // opsional
    { name: 'Google',   fn: () => googleTranslate(text, langs.g)    }, // utama
    { name: 'MyMemory', fn: () => myMemoryTranslate(text, langs.m)  }, // fallback 1
    { name: 'Lingva',   fn: () => lingvaTranslate(text, langs.l)    }, // fallback 2
  ];

  const errors = [];
  for (const engine of engines) {
    try {
      console.log(`[translate] ⏳ ${engine.name}...`);
      const translated = await engine.fn();
      console.log(`[translate] ✅ ${engine.name} berhasil`);
      return res.json({ translated, targetLang, engine: engine.name });
    } catch (err) {
      if (err.message === 'NO_KEY') {
        // DeepL key tidak diset, skip diam-diam
      } else {
        console.warn(`[translate] ❌ ${engine.name}: ${err.message}`);
        errors.push(`${engine.name}: ${err.message}`);
      }
    }
  }

  res.status(503).json({
    message: 'Layanan terjemahan tidak tersedia. Pastikan server terhubung ke internet.',
    detail: errors,
  });
};
