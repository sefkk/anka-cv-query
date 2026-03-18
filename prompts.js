/**
 * Gemini'ye gönderilecek sistem/ana prompt.
 * Organizasyon yapısı ve çıktı JSON şeması burada tanımlı.
 */

const KOMITE_META = {
  "1_IT_HR": "Komite 1 (IT + HR)",
  "2_Hukuk_Akademik": "Komite 2 (Hukuk Danışmanlık + Akademik destek)",
  "3_Marketing": "Komite 3 (Marketing)",
  "4_Girisimcilik_Proje": "Komite 4 (Girişimcilik + Proje yazma)",
  "5_Etkinlik": "Komite 5 (Etkinlik Düzenleme)",
};

function buildAnalysisPrompt(cvs, committeeCounts = {}) {
  const cvListText = cvs
    .map(
      (c) => {
        const linkLine = c.link ? `\nLink: ${c.link}` : "";
        return `--- CV ID: ${c.id} | Ad Soyad: ${c.name}${linkLine} ---\n${c.content}\n`;
      }
    )
    .join("\n");

  const komiteSayilari =
    Object.keys(KOMITE_META)
      .map((key) => {
        const n = committeeCounts[key];
        const num = typeof n === "number" && n >= 0 ? n : (key === "5_Etkinlik" ? 1 : 2);
        const maxNote = key === "5_Etkinlik" ? " (en fazla 2)" : "";
        return `- ${KOMITE_META[key]}: ${num} üye${maxNote}`;
      })
      .join("\n") || "- Her komite: 2 üye (Komite 5 en fazla 2)";

  return `Sen bir insan kaynakları danışmanısın. Verilen CV'lere göre aşağıdaki organizasyondaki pozisyonlara en uygun adayları seçiyorsun.

ORGANİZASYON YAPISI:
- Başkan: 1 kişi
- Başkan Vekili: 1 kişi
- Her komitede: 1 başkan + aşağıdaki kadar üye

ÜYE SAYILARI (başkan hariç, her komite için):
${komiteSayilari}

KURALLAR:
- Her pozisyon için CV'lerden en uygun kişiyi/kişileri seç. Mümkünse bir kişi yalnızca bir ana rolde olsun; ancak gerekirse aynı kişi birden fazla komitede yer alabilir.
- Komite 5'te üye sayısı kesinlikle en fazla 2 olsun.
- Her atama için kısa bir gerekçe yaz (neden bu kişi bu pozisyona uygun).
- Her atanan kişi için CV'sinden öne çıkan 1 veya 2 tecrübeyi "oneCikanTecrubeler" alanında kısa cümlelerle yaz (ör. iş deneyimi, proje, eğitim veya gönüllülük).

Aşağıda CV'ler verilmiştir. Bu CV'leri incele ve aşağıdaki JSON yapısında yanıt ver. Yanıtında SADECE bu JSON'u döndür, başında veya sonunda ek açıklama, markdown kodu veya başka metin ekleme.

İSTENEN JSON YAPISI (bu anahtarları ve formatta kullan):
Her kişi nesnesi: "cvId", "adSoyad", "gerekce", "oneCikanTecrubeler" (1-2 öğeli dizi, örn. ["...", "..."]) içermeli.

{
  "baskan": { "cvId": "id", "adSoyad": "Ad Soyad", "gerekce": "kısa gerekçe", "oneCikanTecrubeler": ["tecrübe 1", "tecrübe 2"] },
  "baskanVekili": { "cvId": "id", "adSoyad": "Ad Soyad", "gerekce": "kısa gerekçe", "oneCikanTecrubeler": ["...", "..."] },
  "komiteler": {
    "1_IT_HR": { "baskan": { "cvId": "id", "adSoyad": "Ad Soyad", "gerekce": "gerekçe", "oneCikanTecrubeler": ["...", "..."] }, "uyeler": [ { "cvId": "id", "adSoyad": "Ad Soyad", "gerekce": "gerekçe", "oneCikanTecrubeler": ["...", "..."] }, ... ] },
    "2_Hukuk_Akademik": { "baskan": { ... }, "uyeler": [ ... ] },
    "3_Marketing": { "baskan": { ... }, "uyeler": [ ... ] },
    "4_Girisimcilik_Proje": { "baskan": { ... }, "uyeler": [ ... ] },
    "5_Etkinlik": { "baskan": { ... }, "uyeler": [ ... ] }
  }
}

uyeler dizisinde her eleman { "cvId": "...", "adSoyad": "...", "gerekce": "...", "oneCikanTecrubeler": ["en fazla 2 kısa cümle"] } formatında olsun. Komite 5'te uyeler en fazla 2 eleman içersin.

--- CV'LER ---

${cvListText}`;
}

/**
 * Tüm CV'leri tek seferde özetleyen prompt. Çıktı: { "ozetler": [ { "cvId", "adSoyad", "ozet", "anaYetenekler", "oneCikanTecrubeler" }, ... ] }
 */
function buildSummaryPrompt(cvs) {
  const cvListText = cvs
    .map(
      (c) => {
        const linkLine = c.link ? `\nLink: ${c.link}` : "";
        return `--- CV ID: ${c.id} | Ad Soyad: ${c.name}${linkLine} ---\n${c.content}\n`;
      }
    )
    .join("\n");

  return `Sen bir CV özetleme asistanısın. Aşağıda verilen her CV'yi yapılandırılmış şekilde özetle.

Her CV için:
- "ozet": 2-4 cümlelik genel özet
- "anaYetenekler": En fazla 5 maddelik yetenek/alan listesi (dizi)
- "oneCikanTecrubeler": Öne çıkan 1-2 tecrübe (kısa cümleler, dizi)

Yanıtında SADECE aşağıdaki JSON'u döndür, başka metin ekleme. "ozetler" dizisinde her öğe sırasıyla CV ID'leriyle eşleşmeli.

{
  "ozetler": [
    { "cvId": "id", "adSoyad": "Ad Soyad", "ozet": "2-4 cümle...", "anaYetenekler": ["...", "..."], "oneCikanTecrubeler": ["...", "..."] }
  ]
}

--- CV'LER ---

${cvListText}`;
}

module.exports = { buildAnalysisPrompt, buildSummaryPrompt };
