# CV – Organizasyon Fit

CV'leri yükleyin; Google Gemini ile özetleyin veya bir organizasyon yapısına (başkan, başkan vekili, 5 komite) göre en uygun atamaları alın. Sonuçlar `fits.json` ve `summary.json` olarak kaydedilir.

## Özellikler

- **Fit:** Başkan, başkan vekili ve 5 komite (IT+HR, Hukuk+Akademik, Marketing, Girişimcilik+Proje, Etkinlik) için CV'ler arasından en uygun kişileri önerir. Komite başına üye sayısını siz belirlersiniz.
- **Özetleme:** Tüm CV'leri yapılandırılmış özet (özet metin, yetenekler, öne çıkan tecrübeler) olarak tek seferde çıkarır.
- **CV girişi:** Form ile tek tek ekleme, metin yapıştırma (`---` ile ayırarak) veya toplu dosya seçimi (.txt, .pdf).
- **Çıktı:** Fit sonucu `data/fits.json`, özet sonucu `data/summary.json` olarak hem sunucuda saklanır hem de sayfadan indirilebilir.

## Gereksinimler

- Node.js 18+
- [Google AI Studio](https://aistudio.google.com/app/apikey) API anahtarı (Gemini)

## Kurulum

```bash
git clone https://github.com/<kullanici-adiniz>/anka-icin.git
cd anka-icin
npm install
```

`.env` dosyasını oluşturup Gemini API anahtarınızı ekleyin:

```bash
cp .env.example .env
```

`.env` içeriği:

```
GEMINI_API_KEY=your_api_key_here
```

API anahtarı: [Google AI Studio – API Keys](https://aistudio.google.com/app/apikey)

## Çalıştırma

```bash
npm start
```

Tarayıcıda `http://localhost:3000` adresini açın. (Port meşgulse otomatik olarak 3001, 3002… denenir.)

## Kullanım

1. **CV'ler** bölümünde CV'leri ekleyin: form ile tek tek, metin yapıştırarak veya "Gözat" ile .txt/.pdf dosyalarını seçin.
2. **Fit** sekmesinde komite üye sayılarını girin ve **Analiz Et** ile organizasyona uygun atama önerilerini alın. Sonuç `data/fits.json` dosyasına yazılır; sayfadaki "fits.json indir" ile de indirebilirsiniz.
3. **Özetleme** sekmesinde **Özetle** ile tüm CV'lerin özetini alın. Sonuç `data/summary.json` dosyasına yazılır; "summary.json indir" ile indirebilirsiniz.

## Proje yapısı

```
anka-icin/
├── index.html    # Arayüz (navbar: Fit / Özetleme)
├── style.css     # Stiller
├── app.js        # Frontend (CV toplama, API çağrıları, sonuç gösterimi)
├── server.js     # Express sunucu, /api/analyze ve /api/summarize
├── prompts.js    # Gemini prompt’ları (fit + özetleme)
├── package.json
├── .env.example  # GEMINI_API_KEY şablonu
├── data/         # fits.json, summary.json (otomatik oluşturulur)
└── README.md
```

## Teknolojiler

- **Frontend:** HTML, CSS, JavaScript (vanilla). PDF.js (CDN) ile PDF’ten metin çıkarma.
- **Backend:** Node.js, Express.
- **AI:** Google Gemini API (`@google/generative-ai`), Fit için atama, Özetleme için toplu özet.

## Lisans

MIT
