(function () {
  const SEPARATOR = "---";
  const cvListEl = document.getElementById("cvList");
  const addCvBtn = document.getElementById("addCvBtn");
  const cvFormMode = document.getElementById("cvFormMode");
  const cvPasteMode = document.getElementById("cvPasteMode");
  const cvPasteArea = document.getElementById("cvPasteArea");
  const analyzeBtn = document.getElementById("analyzeBtn");
  const loadingFit = document.getElementById("loadingFit");
  const errorFit = document.getElementById("errorFit");
  const resultsSection = document.getElementById("resultsSection");
  const resultsEl = document.getElementById("results");
  const downloadFitsBtn = document.getElementById("downloadFitsBtn");
  const sectionFit = document.getElementById("sectionFit");
  const sectionOzetleme = document.getElementById("sectionOzetleme");
  const navFit = document.getElementById("navFit");
  const navOzetleme = document.getElementById("navOzetleme");
  const summarizeBtn = document.getElementById("summarizeBtn");
  const loadingSummary = document.getElementById("loadingSummary");
  const errorSummary = document.getElementById("errorSummary");
  const summaryResultsSection = document.getElementById("summaryResultsSection");
  const summaryResultsEl = document.getElementById("summaryResults");
  const downloadSummaryBtn = document.getElementById("downloadSummaryBtn");

  let lastFitsJson = null;
  let lastSummaryJson = null;

  let cvCounter = 0;

  function getCvsFromForm() {
    const items = cvListEl.querySelectorAll(".cv-item");
    return Array.from(items).map((item) => {
      const id = item.dataset.id;
      const name = item.querySelector(".cv-name").value.trim();
      const link = (item.querySelector(".cv-link") && item.querySelector(".cv-link").value.trim()) || "";
      const content = item.querySelector(".cv-content").value.trim();
      return { id, name, content, link };
    }).filter((c) => c.name || c.content);
  }

  function getCvsFromPaste() {
    const text = cvPasteArea.value.trim();
    if (!text) return [];
    const blocks = text.split(new RegExp("\\s*" + SEPARATOR + "\\s*", "i"));
    return blocks
      .map((block, i) => {
        const lines = block.trim().split("\n").filter(Boolean);
        const name = lines[0] || "İsimsiz " + (i + 1);
        const content = lines.slice(1).join("\n").trim() || block.trim();
        return { id: String(i + 1), name, content };
      })
      .filter((c) => c.content);
  }

  function getCvs() {
    const isPaste = document.querySelector('input[name="cvMode"]:checked').value === "paste";
    return isPaste ? getCvsFromPaste() : getCvsFromForm();
  }

  const KOMITE_IDS = [
    { key: "1_IT_HR", label: "Komite 1 – IT + HR" },
    { key: "2_Hukuk_Akademik", label: "Komite 2 – Hukuk + Akademik" },
    { key: "3_Marketing", label: "Komite 3 – Marketing" },
    { key: "4_Girisimcilik_Proje", label: "Komite 4 – Girişimcilik + Proje" },
    { key: "5_Etkinlik", label: "Komite 5 – Etkinlik (max 2)" },
  ];

  function addCvItem(initialName, initialContent) {
    cvCounter += 1;
    const id = "cv-" + cvCounter;
    const item = document.createElement("div");
    item.className = "cv-item";
    item.dataset.id = id;
    item.innerHTML =
      '<label>Ad Soyad <input type="text" class="cv-name" placeholder="Ad Soyad" /></label>' +
      '<label>CV linki <input type="url" class="cv-link" placeholder="https://... (opsiyonel)" /></label>' +
      '<label>CV metni <textarea class="cv-content" rows="4" placeholder="CV içeriği..."></textarea></label>' +
      '<button type="button" class="btn-remove" aria-label="Kaldır">×</button>';
    if (initialName) item.querySelector(".cv-name").value = initialName;
    if (initialContent) item.querySelector(".cv-content").value = initialContent;
    const removeBtn = item.querySelector(".btn-remove");
    removeBtn.addEventListener("click", () => item.remove());
    cvListEl.appendChild(item);
  }

  function readFileAsText(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => reject(new Error("Dosya okunamadı: " + file.name));
      r.readAsText(file, "UTF-8");
    });
  }

  function readPdfAsText(file) {
    if (typeof pdfjsLib === "undefined") return Promise.resolve("[PDF metni çıkarılamadı – tarayıcı desteği yok]");
    if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    }
    return file.arrayBuffer().then((buf) => {
      return pdfjsLib.getDocument({ data: buf }).promise.then((doc) => {
        const numPages = doc.numPages;
        const parts = [];
        const next = (n) => {
          if (n > numPages) return Promise.resolve();
          return doc.getPage(n).then((page) => page.getTextContent()).then((content) => {
            parts.push(content.items.map((it) => (it.str || "")).join(" "));
            return next(n + 1);
          });
        };
        return next(1).then(() => parts.join("\n\n"));
      });
    });
  }

  function addCvsFromFiles(files) {
    if (!files || files.length === 0) return;
    const list = Array.from(files);
    let done = 0;
    const showProgress = () => {
      browseCvBtn.textContent = "Yükleniyor… " + done + "/" + list.length;
    };
    browseCvBtn.disabled = true;
    showProgress();
    const processOne = (file) => {
      const ext = (file.name.split(".").pop() || "").toLowerCase();
      const baseName = file.name.replace(/\.[^.]+$/, "").trim() || file.name;
      const promise = ext === "pdf" ? readPdfAsText(file) : readFileAsText(file);
      return promise
        .then((content) => {
          addCvItem(baseName, content);
          done += 1;
          showProgress();
        })
        .catch(() => {
          addCvItem(baseName, "[İçerik okunamadı]");
          done += 1;
          showProgress();
        });
    };
    let p = Promise.resolve();
    list.forEach((f) => { p = p.then(() => processOne(f)); });
    p.finally(() => {
      browseCvBtn.disabled = false;
      browseCvBtn.textContent = "Gözat – Dosyalardan toplu ekle (.txt, .pdf)";
    });
  }

  const cvFileInput = document.getElementById("cvFileInput");
  const browseCvBtn = document.getElementById("browseCvBtn");
  if (browseCvBtn && cvFileInput) {
    browseCvBtn.addEventListener("click", () => cvFileInput.click());
    cvFileInput.addEventListener("change", (e) => {
      addCvsFromFiles(e.target.files);
      e.target.value = "";
    });
  }

  function getCommitteeCounts() {
    const out = {};
    KOMITE_IDS.forEach(({ key }) => {
      const input = document.getElementById("count-" + key);
      if (input) {
        const val = parseInt(input.value, 10);
        out[key] = isNaN(val) || val < 0 ? 0 : Math.min(val, key === "5_Etkinlik" ? 2 : 99);
      }
    });
    return out;
  }

  function initCommitteeCounts() {
    const container = document.getElementById("committeeCounts");
    if (!container) return;
    container.innerHTML = KOMITE_IDS.map(
      ({ key, label }) =>
        '<label class="committee-count-label">' +
        escapeHtml(label) +
        ' <input type="number" id="count-' + key + '" class="committee-count-input" min="0" max="' + (key === "5_Etkinlik" ? 2 : 20) + '" value="' + (key === "5_Etkinlik" ? 1 : 2) + '" /></label>'
    ).join("");
  }
  initCommitteeCounts();

  addCvBtn.addEventListener("click", () => addCvItem());

  if (navFit && navOzetleme && sectionFit && sectionOzetleme) {
    navFit.addEventListener("click", (e) => {
      e.preventDefault();
      navFit.classList.add("nav-link-active");
      navOzetleme.classList.remove("nav-link-active");
      sectionFit.classList.remove("hidden");
      sectionOzetleme.classList.add("hidden");
    });
    navOzetleme.addEventListener("click", (e) => {
      e.preventDefault();
      navOzetleme.classList.add("nav-link-active");
      navFit.classList.remove("nav-link-active");
      sectionOzetleme.classList.remove("hidden");
      sectionFit.classList.add("hidden");
    });
  }

  document.querySelectorAll('input[name="cvMode"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      const isPaste = radio.value === "paste";
      cvFormMode.classList.toggle("hidden", isPaste);
      cvPasteMode.classList.toggle("hidden", !isPaste);
    });
  });

  analyzeBtn.addEventListener("click", async () => {
    const cvs = getCvs();
    if (cvs.length === 0) {
      showErrorFit("En az bir CV girin veya yapıştırın.");
      return;
    }
    const withIds = cvs.map((c, i) => ({ ...c, id: c.id || String(i + 1) }));
    const committeeCounts = getCommitteeCounts();
    hideErrorFit();
    loadingFit.classList.remove("hidden");
    resultsSection.classList.add("hidden");
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cvs: withIds, committeeCounts }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Analiz isteği başarısız.");
      }
      lastFitsJson = data;
      renderResults(data);
      resultsSection.classList.remove("hidden");
      if (downloadFitsBtn) {
        downloadFitsBtn.classList.remove("hidden");
        downloadFitsBtn.href = "data:application/json;charset=utf-8," + encodeURIComponent(JSON.stringify(data, null, 2));
      }
    } catch (e) {
      showErrorFit(e.message || "Bir hata oluştu.");
    } finally {
      loadingFit.classList.add("hidden");
    }
  });

  if (summarizeBtn) {
    summarizeBtn.addEventListener("click", async () => {
      const cvs = getCvs();
      if (cvs.length === 0) {
        showErrorSummary("En az bir CV girin veya yapıştırın.");
        return;
      }
      const withIds = cvs.map((c, i) => ({ ...c, id: c.id || String(i + 1) }));
      hideErrorSummary();
      loadingSummary.classList.remove("hidden");
      summaryResultsSection.classList.add("hidden");
      try {
        const res = await fetch("/api/summarize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cvs: withIds }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Özetleme başarısız.");
        }
        lastSummaryJson = data;
        renderSummaryResults(data);
        summaryResultsSection.classList.remove("hidden");
        if (downloadSummaryBtn) {
          downloadSummaryBtn.classList.remove("hidden");
          downloadSummaryBtn.href = "data:application/json;charset=utf-8," + encodeURIComponent(JSON.stringify(data, null, 2));
        }
      } catch (e) {
        showErrorSummary(e.message || "Bir hata oluştu.");
      } finally {
        loadingSummary.classList.add("hidden");
      }
    });
  }

  function showErrorFit(msg) {
    if (errorFit) { errorFit.textContent = msg; errorFit.classList.remove("hidden"); }
  }
  function hideErrorFit() {
    if (errorFit) errorFit.classList.add("hidden");
  }
  function showErrorSummary(msg) {
    if (errorSummary) { errorSummary.textContent = msg; errorSummary.classList.remove("hidden"); }
  }
  function hideErrorSummary() {
    if (errorSummary) errorSummary.classList.add("hidden");
  }

  const KOMITE_LABELS = Object.fromEntries(KOMITE_IDS.map(({ key, label }) => [key, label]));

  function renderPerson(obj) {
    if (!obj || !obj.adSoyad) return "";
    const g = (obj.gerekce || "").trim();
    const tecrubeler = Array.isArray(obj.oneCikanTecrubeler) ? obj.oneCikanTecrubeler.filter(Boolean) : [];
    const tecrubeHtml =
      tecrubeler.length > 0
        ? '<p class="person-tecrubeler-label">Öne çıkan tecrübe' + (tecrubeler.length > 1 ? "ler" : "") + ':</p><ul class="person-tecrubeler">' +
          tecrubeler.map((t) => "<li>" + escapeHtml(String(t).trim()) + "</li>").join("") +
          "</ul>"
        : "";
    return (
      '<div class="person">' +
      '<span class="person-name">' + escapeHtml(obj.adSoyad) + '</span>' +
      (g ? '<p class="person-gerekce">' + escapeHtml(g) + '</p>' : '') +
      tecrubeHtml +
      "</div>"
    );
  }

  function escapeHtml(s) {
    const div = document.createElement("div");
    div.textContent = s;
    return div.innerHTML;
  }

  function renderResults(data) {
    let html = "";

    if (data.baskan) {
      html += '<div class="result-card result-baskan"><h3>Başkan</h3>' + renderPerson(data.baskan) + "</div>";
    }
    if (data.baskanVekili) {
      html += '<div class="result-card result-baskan-vekili"><h3>Başkan Vekili</h3>' + renderPerson(data.baskanVekili) + "</div>";
    }

    if (data.komiteler && typeof data.komiteler === "object") {
      for (const [key, komite] of Object.entries(data.komiteler)) {
        const title = KOMITE_LABELS[key] || key;
        let body = "";
        if (komite.baskan) {
          body += "<h4>Başkan</h4>" + renderPerson(komite.baskan);
        }
        if (Array.isArray(komite.uyeler) && komite.uyeler.length > 0) {
          body += "<h4>Üyeler</h4>";
          komite.uyeler.forEach((u) => {
            body += renderPerson(u);
          });
        }
        html += '<div class="result-card result-komite"><h3>' + escapeHtml(title) + "</h3>" + body + "</div>";
      }
    }

    resultsEl.innerHTML = html || "<p>Sonuç bulunamadı.</p>";
  }

  function renderSummaryResults(data) {
    if (!summaryResultsEl) return;
    const list = data.ozetler || [];
    if (list.length === 0) {
      summaryResultsEl.innerHTML = "<p>Özet bulunamadı.</p>";
      return;
    }
    summaryResultsEl.innerHTML = list.map((o) => {
      const yetenekler = Array.isArray(o.anaYetenekler) ? o.anaYetenekler : [];
      const tecrubeler = Array.isArray(o.oneCikanTecrubeler) ? o.oneCikanTecrubeler : [];
      return (
        '<div class="summary-card">' +
        '<h4>' + escapeHtml((o.adSoyad || o.cvId || "").toString()) + '</h4>' +
        (o.ozet ? '<p class="summary-text">' + escapeHtml(o.ozet) + '</p>' : '') +
        (yetenekler.length > 0 ? '<p><strong>Yetenekler:</strong> ' + escapeHtml(yetenekler.join(", ")) + '</p>' : '') +
        (tecrubeler.length > 0 ? '<p><strong>Öne çıkan:</strong> ' + escapeHtml(tecrubeler.join("; ")) + '</p>' : '') +
        "</div>"
      );
    }).join("");
  }

  addCvItem();
})();
