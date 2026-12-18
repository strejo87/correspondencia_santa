(() => {
  "use strict";

  /* =========================================================
     1. Efecto de Nieve en Canvas
     ========================================================= */
  const canvas = document.getElementById("snow-canvas");
  const ctx = canvas.getContext("2d");
  const toggleSnowBtn = document.getElementById("toggle-snow");

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let snowActive = !prefersReducedMotion;
  let animationFrameId = null;
  let snowflakes = [];

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function createSnowflakes() {
    const count = Math.min(130, Math.max(45, Math.floor(window.innerWidth / 12)));
    snowflakes = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      radius: Math.random() * 3.2 + 1.2,
      speedY: Math.random() * 1.1 + 0.45,
      speedX: Math.random() * 0.6 - 0.3,
      opacity: Math.random() * 0.55 + 0.3,
      swayPhase: Math.random() * Math.PI * 2,
    }));
  }

  function updateAndDrawSnow() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!snowActive) {
      return;
    }

    for (const flake of snowflakes) {
      flake.swayPhase += 0.015;
      flake.y += flake.speedY;
      flake.x += flake.speedX + Math.sin(flake.swayPhase) * 0.35;

      if (flake.y > canvas.height + 6) {
        flake.y = -6;
        flake.x = Math.random() * canvas.width;
      }
      if (flake.x > canvas.width + 6) {
        flake.x = -6;
      } else if (flake.x < -6) {
        flake.x = canvas.width + 6;
      }

      ctx.beginPath();
      ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${flake.opacity})`;
      ctx.fill();
    }

    animationFrameId = window.requestAnimationFrame(updateAndDrawSnow);
  }

  function updateSnowButton() {
    toggleSnowBtn.setAttribute("aria-pressed", String(snowActive));
    toggleSnowBtn.textContent = snowActive ? "❄️ Nieve: Activa" : "❄️ Nieve: Pausada";
  }

  toggleSnowBtn.addEventListener("click", () => {
    snowActive = !snowActive;
    updateSnowButton();
    if (snowActive) {
      updateAndDrawSnow();
    } else {
      if (animationFrameId !== null) {
        window.cancelAnimationFrame(animationFrameId);
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  });

  window.addEventListener("resize", () => {
    resizeCanvas();
    createSnowflakes();
  });

  resizeCanvas();
  createSnowflakes();
  updateSnowButton();
  if (snowActive) {
    updateAndDrawSnow();
  }

  /* =========================================================
     2. Validación de Formulario y Respuesta de Santa
     ========================================================= */
  const form = document.getElementById("santa-form");
  const nameInput = document.getElementById("sender-name");
  const cityInput = document.getElementById("sender-city");
  const emailInput = document.getElementById("sender-email");
  const messageInput = document.getElementById("sender-message");

  const errorName = document.getElementById("error-name");
  const errorCity = document.getElementById("error-city");
  const errorEmail = document.getElementById("error-email");
  const errorMessage = document.getElementById("error-message");
  const charCounter = document.getElementById("char-counter");
  const submitBtn = document.getElementById("submit-btn");

  const replySection = document.getElementById("santa-reply-section");
  const replyTicketId = document.getElementById("reply-ticket-id");
  const replyBody = document.getElementById("reply-body");
  const newLetterBtn = document.getElementById("new-letter-btn");

  messageInput.addEventListener("input", () => {
    charCounter.textContent = `${messageInput.value.length} / 1500`;
  });

  function clearFieldError(input, errorEl) {
    input.classList.remove("invalid");
    errorEl.textContent = "";
  }

  nameInput.addEventListener("input", () => clearFieldError(nameInput, errorName));
  cityInput.addEventListener("input", () => clearFieldError(cityInput, errorCity));
  emailInput.addEventListener("input", () => clearFieldError(emailInput, errorEmail));
  messageInput.addEventListener("input", () => clearFieldError(messageInput, errorMessage));

  function validateForm() {
    let valid = true;
    const name = nameInput.value.trim();
    const city = cityInput.value.trim();
    const email = emailInput.value.trim();
    const message = messageInput.value.trim();

    if (name.length < 2) {
      nameInput.classList.add("invalid");
      errorName.textContent = "Por favor escribe tu nombre para que los duendes sepan quién escribe.";
      valid = false;
    } else {
      clearFieldError(nameInput, errorName);
    }

    if (city.length < 2) {
      cityInput.classList.add("invalid");
      errorCity.textContent = "Escribe tu ciudad para ubicarla en el mapa del trineo.";
      valid = false;
    } else {
      clearFieldError(cityInput, errorCity);
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      emailInput.classList.add("invalid");
      errorEmail.textContent = "Ingresa un correo válido para enviarte la confirmación del Expreso Polar.";
      valid = false;
    } else {
      clearFieldError(emailInput, errorEmail);
    }

    if (message.length < 5) {
      messageInput.classList.add("invalid");
      errorMessage.textContent = "Tu carta está un poco cortita. ¡Cuéntale algo más a Santa!";
      valid = false;
    } else {
      clearFieldError(messageInput, errorMessage);
    }

    return valid;
  }

  const lastPickedIndex = {};

  function pickRandom(items, categoryKey) {
    if (items.length === 1) {
      return items[0];
    }
    const prev = lastPickedIndex[categoryKey];
    let idx = Math.floor(Math.random() * items.length);
    if (idx === prev) {
      idx = (idx + 1 + Math.floor(Math.random() * (items.length - 1))) % items.length;
    }
    lastPickedIndex[categoryKey] = idx;
    return items[idx];
  }

  function extractLetterReference(message) {
    const clean = message.replace(/\s+/g, " ").trim();

    // 1. Buscar frases explícitas de deseo o petición en español
    const wishPatterns = [
      /(?:quiero|quisiera|me gustar[ií]a(?:\s+tener|\s+recibir)?|te pido|deseo|tr[aá]eme|reg[aá]lame|necesito|sueño con|soñ[eé] con)\s+(?:que me traigas\s+)?([^.,;!?\n]{2,48})/i,
      /(?:ojal[aá]\s+(?:me traigas|pueda tener|tenga))\s+([^.,;!?\n]{2,48})/i,
    ];

    for (const pattern of wishPatterns) {
      const match = clean.match(pattern);
      if (match && match[1]) {
        let item = match[1]
          .split(/\s+(?:porque|ya que|para que|por favor|porfavor|y tambi[eé]n|aunque)\b/i)[0]
          .trim()
          .replace(/^[,:;\-]+|[,:;\-]+$/g, "");

        const words = item.split(/\s+/);
        if (words.length > 6) {
          item = words.slice(0, 6).join(" ");
        }
        if (item.length >= 2) {
          return item.toLowerCase();
        }
      }
    }

    // 2. Buscar sustantivos comunes de regalos o peticiones si no usó verbo explícito
    const knownItems = [
      "caballo", "caballito", "poni", "bicicleta", "bici", "patines", "patineta",
      "muñeca", "peluche", "dinosaurio", "robot", "consola", "videojuego", "nintendo",
      "playstation", "xbox", "computadora", "tablet", "celular", "libro", "guitarra",
      "piano", "batería", "pelota", "balón", "carro", "coche", "camión", "tren",
      "avión", "lego", "rompecabezas", "telescopio", "cámara", "mochila", "perrito",
      "gatito", "cachorro", "reloj", "patín",
    ];
    const lower = clean.toLowerCase();
    for (const word of knownItems) {
      const wordRegex = new RegExp(`\\b${word}s?\\b`, "i");
      const found = lower.match(wordRegex);
      if (found) {
        return found[0];
      }
    }

    // 3. Respaldo: citar un fragmento corto y natural del mensaje original
    const firstSentence = clean.split(/[.!?\n]/)[0].trim();
    const snippetWords = firstSentence.split(/\s+/);
    const snippet = snippetWords.length > 7
      ? `${snippetWords.slice(0, 7).join(" ")}…`
      : firstSentence;
    return snippet || null;
  }

  function buildSantaReply(name, email, message) {
    const lower = message.toLowerCase();
    const firstName = name.split(/\s+/)[0];

    const greetings = [
      `¡Jo, jo, jo! Querido/a ${firstName}:`,
      `¡Hola desde el taller nevado, ${firstName}!`,
      `¡Qué alegría leerte, ${firstName}!`,
      `¡Saludos con aroma a pino y canela, ${firstName}!`,
      `¡Atención en el andén 25, llegó carta de ${firstName}!`,
    ];

    const arrivals = [
      `Tu sobre acaba de bajar del vagón correo del Expreso Polar directo a mi escritorio, todavía con un poquito de escarcha en la esquina.`,
      `Los duendes ferroviarios tocaron la campana de la estación en cuanto recibieron tu mensaje; ¡ni el viento ártico detuvo este envío!`,
      `Estaba ajustando el reloj de la locomotora cuando el cartero jefe me entregó tu carta en bandeja de plata (bueno, en una charola de galletas).`,
      `Tu mensaje viajó en primera clase en el tren nocturno del Polo Norte y llegó más rápido que Rodolfo en bajada.`,
      `Apenas abrí tu carta, hasta los renos asomaron la cabeza por la ventana del establo para escuchar qué nos contabas.`,
    ];

    const topicPools = [
      {
        key: "train",
        regex: /(tren|expreso|vía|locomotora|ferrocarril|estación|boleto)/,
        lines: [
          "¡Veo que también te fascinan los trenes! El maquinista del Expreso del Polo Norte acaba de hacer sonar el silbato en tu honor y prometió reservarte un asiento junto a la ventana.",
          "Me encanta que menciones el ferrocarril: nuestra locomotora funciona con vapor de menta y villancicos, ¡y hoy va a toda máquina gracias a tu carta!",
          "Le conté al revisor del Expreso Polar sobre tu mensaje y ya te anotó como pasajero honorario del vagón panorámico.",
        ],
      },
      {
        key: "gifts",
        regex: /(regalo|juguete|bici|consola|videojuego|lego|muñec|libro|sorpresa)/,
        lines: [
          "Ya pasé tu nota al ala de empaque del Taller. Los duendes se pusieron sus gafas de aumento, aunque uno casi envuelve por error al gato del taller con papel brillante.",
          "Tus ideas ya están en la pizarra mágica de carpintería. Eso sí, los duendes discutieron diez minutos sobre qué color de moño combina mejor.",
          "Anoté tu petición en el gran libro dorado con pluma de ganso; ahora mismo suenan los martillitos de juguete en la sala de al lado.",
        ],
      },
      {
        key: "food",
        regex: /(galleta|leche|chocolate|dulce|turrón|cena|comida|postre)/,
        lines: [
          "¡Aprecio muchísimo cualquier mención a galletas! Rodolfo y yo tenemos un acuerdo serio: él guía el trineo entre la niebla y yo me encargo de la cata oficial de repostería.",
          "Hablando de cosas ricas, la Sra. Claus acaba de sacar una charola de jengibre del horno y casi me quemo los guantes por leer tu carta al mismo tiempo.",
          "Si hay chocolate caliente de por medio, tienes mi atención al cien por ciento. ¡Es el combustible oficial del taller después de la medianoche!",
        ],
      },
      {
        key: "coal",
        regex: /(carbón|mal|travesura|travieso|traviesa|regañ|portado)/,
        lines: [
          "No te preocupes por alguna travesura del año: aquí en el Polo Norte sabemos que nadie es perfecto. ¡Además, este año solo usamos carbón para alimentar la locomotora del Expreso Polar!",
          "Revisé la lista dos veces y vi un par de diabluras menores, pero tu buen corazón las borró de inmediato con una sonrisa.",
          "¿Carbón? ¡Para nada! Este diciembre decidimos que todo el carbón vaya directo a la caldera del tren para que no falte calefacción.",
        ],
      },
      {
        key: "family",
        regex: /(familia|mamá|papá|abuel|hermano|hermana|amig|salud|paz|amor)/,
        lines: [
          "Me llena de alegría leer deseos tan bonitos para las personas que quieres. Ese cariño hace que el motor mágico del trineo brille más que la estrella del árbol.",
          "Qué hermoso detalle pensar en los tuyos. La Sra. Claus se emocionó tanto que hasta le puso doble chispita de azúcar a los bastones de caramelo.",
          "Los deseos de salud, paz y buenos momentos son mis favoritos para cargar en el trineo: no pesan nada y caben en todas las casas.",
        ],
      },
      {
        key: "work",
        regex: /(trabajo|estudio|escuela|examen|universidad|dinero|suerte|proyecto)/,
        lines: [
          "Noté todo tu esfuerzo este año. Los duendes contadores revisaron tu expediente y dicen que mereces un buen descanso y un empujón de buena fortuna.",
          "Por tantas horas de dedicación, te ganaste un certificado oficial de «Resistencia Invernal» firmado por todo el equipo del Polo Norte.",
          "El próximo año pinta muy bien para ti: ya les pedí a las estrellas del norte que iluminen tus metas y te traigan oportunidades geniales.",
        ],
      },
      {
        key: "pets",
        regex: /(perro|gato|mascota|cachorro|mich|firulais)/,
        lines: [
          "¡Mándale un saludo enorme a los peludos de la casa! Los renos siempre preguntan por sus colegas de cuatro patas.",
          "Anota un premio extra para tu compañero peludo de mi parte; los animales siempre son los primeros en escuchar las campanillas del trineo.",
        ],
      },
      {
        key: "snow",
        regex: /(nieve|frío|invierno|navidad|árbol|luces|villancico)/,
        lines: [
          "Aquí afuera está cayendo una nevada preciosa mientras las luces del andén iluminan toda la villa. ¡Tu carta llegó en el momento más mágico!",
          "Me encanta cómo disfrutas esta temporada. Hasta el muñeco de nieve de la entrada levantó su bufanda para saludar cuando leí tu mensaje.",
        ],
      },
    ];

    const matchedRemarks = [];
    for (const pool of topicPools) {
      if (pool.regex.test(lower)) {
        matchedRemarks.push(pickRandom(pool.lines, `topic_${pool.key}`));
      }
    }

    const generalRemarks = [
      "Leí cada palabra de tu carta junto a la chimenea mientras tomaba un tazón gigante de chocolate con malvaviscos. ¡Tu espíritu navideño se siente hasta aquí!",
      "Tu mensaje nos sacó una gran carcajada y una sonrisa enorme en el taller; los duendes hasta dejaron de envolver cajas un segundo para escuchar.",
      "Me dio muchísimo gusto saber de ti. En medio del ajetreo de diciembre, leer cartas tan auténticas es el mejor regalo que me pueden hacer.",
      "Guardé un espacio especial en el buzón dorado para tu carta porque transmite una energía navideña contagiosa.",
    ];

    const specificItem = extractLetterReference(message);
    if (specificItem) {
      const itemTemplates = [
        `Leí con mucha atención lo que mencionaste sobre «${specificItem}». ¡Los duendes ya sacaron la cinta métrica para revisar cómo acomodarlo en el vagón especial del Expreso Polar!`,
        `¡Qué buena petición hiciste con «${specificItem}»! Lo anoté con tinta dorada en el registro del Taller (y hasta Rodolfo asomó la nariz para curiosear).`,
        `En cuanto vi «${specificItem}» en tu carta, llamé al jefe de inventario del Polo Norte; me dijo que el departamento de magia ya está trabajando en ello.`,
        `No pasó desapercibido tu comentario sobre «${specificItem}». Prometo revisarlo personalmente junto al árbol gigante de la estación antes de que salga el trineo.`,
      ];
      matchedRemarks.unshift(pickRandom(itemTemplates, "specific_item"));
    }

    if (matchedRemarks.length === 0) {
      matchedRemarks.push(pickRandom(generalRemarks, "general"));
    }

    const closings = [
      "Prometo cuidar tu mensaje en la bóveda de deseos del taller (después de sacudirle un poquito de nieve de la chimenea).",
      "Te mando un abrazo enorme desde el Círculo Polar y mis mejores deseos para que cierres el año con mucha alegría.",
      "Sigue manteniendo esa chispa tan especial; nos vemos muy pronto bajo las luces del árbol navideño.",
      "Aquí en el Polo Norte ya estamos preparando el itinerario nocturno y tu casa está marcada con una estrella brillante en el mapa.",
    ];

    const postscripts = [
      "P.D. El Expreso del Polo Norte salió puntual de la Estación Central con tu respuesta. Si escuchas un «¡Chú-chú!» a lo lejos esta noche, es que vamos en camino.",
      "P.D. Rodolfo me pidió que te recuerde que su nariz roja NO sirve para calentar malvaviscos, aunque los duendes sigan intentándolo.",
      "P.D. Guardé tu nota en la lista especial de amigos del Taller, justo al lado de la receta secreta de galletas de la Sra. Claus.",
      "P.D. Si ves caer nieve mágica cerca de tu ventana, no te asustes: es solo el vapor de menta del tren pasando por las nubes.",
      "P.D. Cometa y Trueno apostaron una zanahoria a quién llega primero a tu tejado este año; ¡va a ser una carrera épica!",
      "P.D. La Sra. Claus te manda saludos y dice que, si dejas galletas, por favor no sean de pasas porque los duendes hacen huelga.",
    ];

    const greeting = pickRandom(greetings, "greeting");
    const arrival = pickRandom(arrivals, "arrival");
    const bodyRemark = matchedRemarks.slice(0, 2).join(" ");
    const closing = pickRandom(closings, "closing");
    const randomPs = pickRandom(postscripts, "postscript");

    const ticketNum = `NP-${Math.floor(1000 + Math.random() * 9000)}`;
    replyTicketId.textContent = `Boleto Postal #${ticketNum}`;

    replyBody.innerHTML = "";

    const fullArrival = `${arrival} (Confirmación registrada para ${email}).`;
    const paragraphs = [greeting, fullArrival, bodyRemark, closing];

    for (const text of paragraphs) {
      const p = document.createElement("p");
      p.textContent = text;
      replyBody.appendChild(p);
    }

    const pd = document.createElement("p");
    pd.className = "reply-pd";
    pd.textContent = randomPs;
    replyBody.appendChild(pd);

    const publicReplyText = [greeting, arrival, bodyRemark, closing, randomPs].join("\n\n");

    return { ticketNum, publicReplyText };
  }

  /* =========================================================
     3. Guardado y Panel Derecho de Cartas (sin correo)
     ========================================================= */
  const STORAGE_KEY = "santa_polar_letters_v1";
  const historyList = document.getElementById("history-list");
  const historyCount = document.getElementById("history-count");
  const clearHistoryBtn = document.getElementById("clear-history-btn");

  function loadSavedLetters() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveLetters(letters) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(letters));
    } catch {
      // Si localStorage está lleno o bloqueado, continuamos sin interrumpir la experiencia
    }
  }

  function renderHistoryPanel() {
    const letters = loadSavedLetters();
    historyCount.textContent = String(letters.length);

    if (letters.length === 0) {
      clearHistoryBtn.classList.add("hidden");
      historyList.innerHTML = `
        <div class="history-empty">
          <span class="empty-emoji" aria-hidden="true">🚂</span>
          <p>El vagón postal aún está vacío.</p>
          <small>Envía tu primera carta para guardarla aquí junto con la respuesta de Santa.</small>
        </div>
      `;
      return;
    }

    clearHistoryBtn.classList.remove("hidden");
    historyList.innerHTML = "";

    for (const item of letters) {
      const card = document.createElement("article");
      card.className = "saved-letter-card";

      const header = document.createElement("div");
      header.className = "saved-card-header";

      const sender = document.createElement("span");
      sender.className = "saved-sender";
      sender.textContent = `✉️ ${item.name}`;

      const ticket = document.createElement("span");
      ticket.className = "saved-ticket";
      ticket.textContent = `#${item.ticket}`;

      header.appendChild(sender);
      header.appendChild(ticket);

      const originalBox = document.createElement("div");
      originalBox.className = "saved-original-box";

      const originalLabel = document.createElement("span");
      originalLabel.className = "saved-section-label";
      originalLabel.textContent = "Carta original";

      const originalText = document.createElement("p");
      originalText.className = "saved-original-text";
      originalText.textContent = item.message;

      originalBox.appendChild(originalLabel);
      originalBox.appendChild(originalText);

      const replyBox = document.createElement("div");
      replyBox.className = "saved-reply-box";

      const replyLabel = document.createElement("span");
      replyLabel.className = "saved-section-label";
      replyLabel.textContent = "Respuesta de Santa 🎅";

      const replyText = document.createElement("p");
      replyText.className = "saved-reply-text";
      replyText.textContent = item.reply;

      replyBox.appendChild(replyLabel);
      replyBox.appendChild(replyText);

      card.appendChild(header);
      card.appendChild(originalBox);
      card.appendChild(replyBox);
      historyList.appendChild(card);
    }
  }

  const santaToastOverlay = document.getElementById("santa-toast-overlay");
  let toastTimeoutId = null;

  function showGuardianNotification() {
    if (!santaToastOverlay) {
      return;
    }
    if (toastTimeoutId !== null) {
      window.clearTimeout(toastTimeoutId);
    }
    santaToastOverlay.classList.remove("show");
    void santaToastOverlay.offsetWidth;
    santaToastOverlay.classList.add("show");

    toastTimeoutId = window.setTimeout(() => {
      santaToastOverlay.classList.remove("show");
      toastTimeoutId = null;
    }, 2250);
  }

  clearHistoryBtn.addEventListener("click", () => {
    saveLetters([]);
    renderHistoryPanel();
  });

  function renderSantaRespuesta(respuestaText) {
    const ticketNum = `NP-${Math.floor(1000 + Math.random() * 9000)}`;
    replyTicketId.textContent = `Boleto Postal #${ticketNum}`;
    replyBody.innerHTML = "";

    const blocks = respuestaText
      .split(/\n{2,}/)
      .map((block) => block.trim())
      .filter(Boolean);

    for (const block of blocks) {
      const p = document.createElement("p");
      if (/^p\.?\s*d\.?/i.test(block)) {
        p.className = "reply-pd";
      }
      p.textContent = block;
      replyBody.appendChild(p);
    }

    return ticketNum;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!validateForm()) {
      return;
    }

    const name = nameInput.value.trim();
    const city = cityInput.value.trim();
    const message = messageInput.value.trim();

    const originalBtnHtml = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.textContent = "🚂 Enviando carta al Polo Norte...";

    try {
      const res = await fetch("/api/carta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: name,
          ciudad: city,
          carta: message,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.respuesta) {
        throw new Error(data.detail || data.error || "Error al conectar con el taller de Santa.");
      }

      const ticketNum = renderSantaRespuesta(data.respuesta);

      const letters = loadSavedLetters();
      letters.unshift({
        ticket: ticketNum,
        name,
        message,
        reply: data.respuesta,
      });
      saveLetters(letters);
      renderHistoryPanel();
      showGuardianNotification();

      replySection.classList.remove("hidden");
      replySection.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (err) {
      replyTicketId.textContent = "Aviso del Vagón Postal";
      replyBody.innerHTML = "";
      const p = document.createElement("p");
      p.textContent = `¡Vaya! El Expreso Polar tuvo un contratiempo en la vía: ${err.message}`;
      replyBody.appendChild(p);
      replySection.classList.remove("hidden");
      replySection.scrollIntoView({ behavior: "smooth", block: "start" });
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalBtnHtml;
    }
  });

  newLetterBtn.addEventListener("click", () => {
    form.reset();
    charCounter.textContent = "0 / 1500";
    clearFieldError(nameInput, errorName);
    clearFieldError(cityInput, errorCity);
    clearFieldError(emailInput, errorEmail);
    clearFieldError(messageInput, errorMessage);
    replySection.classList.add("hidden");
    nameInput.focus();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  renderHistoryPanel();
})();
