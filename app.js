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

  function drawRoundedRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  function wrapTextLines(ctx, text, maxWidth) {
    const words = text.split(/\s+/);
    const lines = [];
    let currentLine = "";

    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(testLine).width <= maxWidth) {
        currentLine = testLine;
      } else {
        if (currentLine) lines.push(currentLine);
        currentLine = word;
      }
    }
    if (currentLine) lines.push(currentLine);
    return lines;
  }

  function loadImageSafe(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  /**
   * Gera uma imagem PNG 1080x1920 (9:16 - Stories/Status).
   * Todo o conteúdo principal (card, versículo, referência e mensagem) fica
   * dentro da zona segura central 1080x1080 (y: 420..1500), garantindo que
   * mesmo em cortes 1:1 ou 4:5 (Post do Instagram) o versículo nunca seja cortado.
   */
  async function generateVerseImageBlob(verse) {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
        // Segue com fallback de fontes do sistema
      }
    }

    const logoImg = await loadImageSafe("./logo-mgk.jpg");

    const W = 1080;
    const H = 1920;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    // Fundo quente e ensolarado (9:16 completo)
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, "#FFFDF7");
    bgGrad.addColorStop(1, "#FFF2D6");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Formas suaves decorativas no fundo
    const drawSoftBlob = (cx, cy, r, color) => {
      const grad = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
      grad.addColorStop(0, color);
      grad.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    };

    drawSoftBlob(920, 220, 380, "rgba(253, 230, 138, 0.55)");
    drawSoftBlob(140, 1680, 360, "rgba(251, 207, 232, 0.45)");
    drawSoftBlob(940, 1460, 300, "rgba(167, 243, 208, 0.35)");

    // Elementos decorativos para Stories (fora da zona 1:1, não essenciais)
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#B45309";
    ctx.font = "700 32px Nunito, system-ui, -apple-system, sans-serif";
    ctx.fillText(currentDateEl.textContent || "", W / 2, 290);

    ctx.fillStyle = "#9A8875";
    ctx.font = "600 28px Nunito, system-ui, -apple-system, sans-serif";
    ctx.fillText("Que o seu dia seja leve e abençoado", W / 2, 1640);

    // Card principal estritamente dentro da zona segura central (y: 420..1500)
    const cardX = 80;
    const cardY = 430;
    const cardW = W - 160; // 920
    const cardH = 980; // termina em y = 1410, deixando espaço para os créditos dentro da zona 1:1

    ctx.save();
    ctx.shadowColor = "rgba(180, 110, 20, 0.14)";
    ctx.shadowBlur = 44;
    ctx.shadowOffsetY = 16;
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 48);
    ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
    ctx.fill();
    ctx.restore();

    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 48);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(245, 158, 11, 0.25)";
    ctx.stroke();

    // Pills superiores dentro do card
    const padX = 56;
    const topPillY = cardY + 54;
    const pillH = 52;

    // Pill "VERSÍCULO DO DIA"
    const badgeLabel = "VERSÍCULO DO DIA";
    ctx.font = "800 24px Nunito, system-ui, -apple-system, sans-serif";
    const badgeW = ctx.measureText(badgeLabel).width + 48;
    drawRoundedRect(ctx, cardX + padX, topPillY, badgeW, pillH, 26);
    ctx.fillStyle = "#FEF3C7";
    ctx.fill();
    ctx.fillStyle = "#B45309";
    ctx.textAlign = "center";
    ctx.fillText(badgeLabel, cardX + padX + badgeW / 2, topPillY + pillH / 2 + 1);

    // Pill Tema
    const themeLabel = verse.theme || "Esperança";
    ctx.font = "700 24px Nunito, system-ui, -apple-system, sans-serif";
    const themeW = ctx.measureText(themeLabel).width + 44;
    const themeX = cardX + cardW - padX - themeW;
    drawRoundedRect(ctx, themeX, topPillY, themeW, pillH, 26);
    ctx.fillStyle = "#D1FAE5";
    ctx.fill();
    ctx.fillStyle = "#047857";
    ctx.fillText(themeLabel, themeX + themeW / 2, topPillY + pillH / 2 + 1);

    // Ícone de sol desenhado no canvas
    const sunX = W / 2;
    const sunY = cardY + 158;
    ctx.save();
    ctx.fillStyle = "rgba(251, 191, 36, 0.28)";
    ctx.strokeStyle = "#F59E0B";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.lineCap = "round";
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      const r1 = 29;
      const r2 = 38;
      ctx.beginPath();
      ctx.moveTo(sunX + Math.cos(angle) * r1, sunY + Math.sin(angle) * r1);
      ctx.lineTo(sunX + Math.cos(angle) * r2, sunY + Math.sin(angle) * r2);
      ctx.stroke();
    }
    ctx.restore();

    // Área útil para o versículo, referência e nota
    const contentMaxW = cardW - 120; // 800
    const quoteTop = cardY + 230;
    const noteBoxH = 118;
    const noteBoxY = cardY + cardH - 52 - noteBoxH;
    const quoteBottomLimit = noteBoxY - 36;
    const availableQuoteH = quoteBottomLimit - quoteTop;

    // Ajuste dinâmico de fonte para garantir que nenhum versículo seja cortado
    const quotedText = `“${verse.text}”`;
    let fontSize = 48;
    let lineHeight = 68;
    let verseLines = [];

    while (fontSize >= 28) {
      lineHeight = Math.round(fontSize * 1.42);
      ctx.font = `500 ${fontSize}px Fraunces, Georgia, serif`;
      verseLines = wrapTextLines(ctx, quotedText, contentMaxW);
      const totalBlockH = verseLines.length * lineHeight + 28 + 42;
      if (totalBlockH <= availableQuoteH) {
        break;
      }
      fontSize -= 2;
    }

    const totalBlockH = verseLines.length * lineHeight + 28 + 42;
    let textY = quoteTop + Math.max(0, (availableQuoteH - totalBlockH) / 2) + lineHeight / 2;

    ctx.textAlign = "center";
    ctx.fillStyle = "#2D2318";
    ctx.font = `500 ${fontSize}px Fraunces, Georgia, serif`;
    for (const line of verseLines) {
      ctx.fillText(line, W / 2, textY);
      textY += lineHeight;
    }

    // Referência bíblica
    ctx.fillStyle = "#D97706";
    ctx.font = "800 32px Nunito, system-ui, -apple-system, sans-serif";
    ctx.fillText(`— ${verse.reference}`, W / 2, textY + 22);

    // Caixa da mensagem amigável na base do card
    drawRoundedRect(ctx, cardX + padX, noteBoxY, cardW - padX * 2, noteBoxH, 26);
    ctx.fillStyle = "rgba(254, 243, 199, 0.55)";
    ctx.fill();

    ctx.fillStyle = "#6B5B4B";
    ctx.font = "600 26px Nunito, system-ui, -apple-system, sans-serif";
    const noteLines = wrapTextLines(ctx, verse.note || "", cardW - padX * 2 - 48).slice(0, 2);
    const noteLineH = 36;
    let noteY = noteBoxY + noteBoxH / 2 - ((noteLines.length - 1) * noteLineH) / 2;
    for (const line of noteLines) {
      ctx.fillText(line, W / 2, noteY);
      noteY += noteLineH;
    }

    // Créditos + Logo MGK Create 3D dentro da zona segura 1:1 (y: 1418..1492)
    if (logoImg) {
      const logoSize = 68;
      const groupLeft = 175;
      const logoY = 1422;

      ctx.save();
      drawRoundedRect(ctx, groupLeft, logoY, logoSize, logoSize, 16);
      ctx.fillStyle = "#000000";
      ctx.fill();
      ctx.clip();
      ctx.drawImage(logoImg, groupLeft + 4, logoY + 4, logoSize - 8, logoSize - 8);
      ctx.restore();

      const textX = groupLeft + logoSize + 20;
      ctx.textAlign = "left";
      ctx.fillStyle = "#6B5B4B";
      ctx.font = "700 23px Nunito, system-ui, -apple-system, sans-serif";
      ctx.fillText("Oferecido por MGK Create 3D  •  @mgkcreate3d", textX, logoY + 22);

      ctx.fillStyle = "#B45309";
      ctx.font = "800 22px Nunito, system-ui, -apple-system, sans-serif";
      ctx.fillText("Seus sonhos impressos em 3D ✨", textX, logoY + 52);
    } else {
      ctx.textAlign = "center";
      ctx.fillStyle = "#6B5B4B";
      ctx.font = "700 24px Nunito, system-ui, -apple-system, sans-serif";
      ctx.fillText("Oferecido por MGK Create 3D  •  Instagram: @mgkcreate3d", W / 2, 1446);

      ctx.fillStyle = "#B45309";
      ctx.font = "800 23px Nunito, system-ui, -apple-system, sans-serif";
      ctx.fillText("Seus sonhos impressos em 3D ✨", W / 2, 1478);
    }

    return new Promise((resolve, reject) => {
      try {
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob);
            else reject(new Error("Falha ao gerar imagem"));
          },
          "image/png"
        );
      } catch (err) {
        reject(err);
      }
    });
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function shareCurrentVerse() {
    const verse = verses[currentVerseIndex];
    if (!verse) return;

    const originalLabel = shareBtn.querySelector("span").textContent;
    shareBtn.disabled = true;
    shareBtn.querySelector("span").textContent = "Gerando...";

    try {
      const blob = await generateVerseImageBlob(verse);
      const file = new File([blob], "versiculo-do-dia.png", { type: "image/png" });
      const shareData = {
        files: [file],
        title: "Versículo do Dia ✨",
        text: `“${verse.text}” — ${verse.reference}`
      };

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share(shareData);
        return;
      }

      // Fallback para navegadores sem suporte a compartilhamento de arquivos
      downloadBlob(blob, "versiculo-do-dia.png");
      showToast("Imagem salva! Agora é só compartilhar ✨");
    } catch (err) {
      if (err && err.name === "AbortError") {
        return;
      }
      // Se o compartilhamento de arquivo falhar por restrição do navegador, baixa a imagem
      try {
        const blob = await generateVerseImageBlob(verse);
        downloadBlob(blob, "versiculo-do-dia.png");
        showToast("Imagem salva! Agora é só compartilhar ✨");
      } catch {
        await copyCurrentVerse();
      }
    } finally {
      shareBtn.disabled = false;
      shareBtn.querySelector("span").textContent = originalLabel;
    }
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
