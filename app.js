(() => {
  const verses = window.DAILY_VERSES || [];

  const greetingIconEl = document.getElementById("greeting-icon");
  const greetingTextEl = document.getElementById("greeting-text");
  const currentDateEl = document.getElementById("current-date");
  const verseBadgeEl = document.getElementById("verse-badge");
  const themeTagEl = document.getElementById("theme-tag");
  const verseTextEl = document.getElementById("verse-text");
  const verseReferenceEl = document.getElementById("verse-reference");
  const verseNoteEl = document.getElementById("verse-note");
  const verseCardEl = document.querySelector(".verse-card");

  const shareBtn = document.getElementById("share-btn");
  const copyBtn = document.getElementById("copy-btn");
  const anotherBtn = document.getElementById("another-btn");
  const todayBtn = document.getElementById("today-btn");
  const toastEl = document.getElementById("toast");

  let currentVerseIndex = 0;
  let todayVerseIndex = 0;
  let toastTimeout = null;

  /**
   * Calcula o índice do dia no ano (0 a 364) com base na data local do aparelho.
   * Assim, cada dia do ano tem seu próprio versículo fixo e consistente.
   * Em anos bissextos, o dia 366 (index 365) retorna suavemente ao início via módulo.
   */
  function getDayOfYearIndex(date) {
    if (!verses.length) return 0;
    const startOfYear = Date.UTC(date.getFullYear(), 0, 1);
    const currentLocalAsUtc = Date.UTC(
      date.getFullYear(),
      date.getMonth(),
      date.getDate()
    );
    const dayOfYear = Math.floor((currentLocalAsUtc - startOfYear) / 86400000);
    return ((dayOfYear % verses.length) + verses.length) % verses.length;
  }

  function updateGreetingAndDate(now) {
    const hour = now.getHours();

    if (hour >= 5 && hour < 12) {
      greetingIconEl.textContent = "☀️";
      greetingTextEl.textContent = "Bom dia!";
    } else if (hour >= 12 && hour < 18) {
      greetingIconEl.textContent = "🌤️";
      greetingTextEl.textContent = "Boa tarde!";
    } else {
      greetingIconEl.textContent = "🌙";
      greetingTextEl.textContent = "Boa noite!";
    }

    const formattedDate = new Intl.DateTimeFormat("pt-BR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    }).format(now);

    currentDateEl.textContent = formattedDate;
  }

  function renderVerse(index, isToday) {
    if (!verses.length) return;

    const verse = verses[index];
    currentVerseIndex = index;

    verseCardEl.classList.remove("updating");
    void verseCardEl.offsetWidth;
    verseCardEl.classList.add("updating");

    verseBadgeEl.textContent = isToday ? "Versículo do Dia" : "Inspiração Extra";
    themeTagEl.textContent = verse.theme;
    verseTextEl.textContent = verse.text;
    verseReferenceEl.textContent = `— ${verse.reference}`;
    verseNoteEl.textContent = verse.note;

    todayBtn.classList.toggle("hidden", isToday);
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add("show");

    if (toastTimeout) {
      clearTimeout(toastTimeout);
    }

    toastTimeout = setTimeout(() => {
      toastEl.classList.remove("show");
    }, 2600);
  }

  function getFormattedShareText() {
    const verse = verses[currentVerseIndex];
    if (!verse) return "";
    return `“${verse.text}”\n— ${verse.reference}\n\n✨ ${verse.note}`;
  }

  async function copyCurrentVerse() {
    const text = getFormattedShareText();
    if (!text) return;

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const tempInput = document.createElement("textarea");
        tempInput.value = text;
        tempInput.setAttribute("readonly", "");
        tempInput.style.position = "absolute";
        tempInput.style.left = "-9999px";
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand("copy");
        document.body.removeChild(tempInput);
      }
      showToast("Versículo copiado! ✨");
    } catch {
      showToast("Não foi possível copiar agora.");
    }
  }

  async function shareCurrentVerse() {
    const text = getFormattedShareText();
    if (!text) return;

    if (navigator.share) {
      try {
        await navigator.share({
          title: "Versículo do Dia ✨",
          text
        });
        return;
      } catch (err) {
        if (err && err.name === "AbortError") {
          return;
        }
      }
    }

    await copyCurrentVerse();
  }

  function showAnotherVerse() {
    if (verses.length <= 1) return;

    let nextIndex = currentVerseIndex;
    while (nextIndex === currentVerseIndex) {
      nextIndex = Math.floor(Math.random() * verses.length);
    }

    renderVerse(nextIndex, nextIndex === todayVerseIndex);
  }

  function init() {
    const now = new Date();
    updateGreetingAndDate(now);

    if (verses.length > 0) {
      todayVerseIndex = getDayOfYearIndex(now);
      renderVerse(todayVerseIndex, true);
    }
  }

  shareBtn.addEventListener("click", shareCurrentVerse);
  copyBtn.addEventListener("click", copyCurrentVerse);
  anotherBtn.addEventListener("click", showAnotherVerse);
  todayBtn.addEventListener("click", () => renderVerse(todayVerseIndex, true));

  // Atualiza automaticamente caso o usuário deixe a aba aberta após a meia-noite
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      const now = new Date();
      updateGreetingAndDate(now);

      if (verses.length > 0) {
        const newTodayIndex = getDayOfYearIndex(now);
        if (newTodayIndex !== todayVerseIndex) {
          todayVerseIndex = newTodayIndex;
          renderVerse(todayVerseIndex, true);
        }
      }
    }
  });

  init();
})();
