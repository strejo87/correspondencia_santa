"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";

interface RecentLetter {
  id: string;
  nombre: string;
  ciudad: string;
  respuesta: string;
  nivel_espiritu_navideno?: number | null;
  personalidad?: string | null;
  createdAt: string | null;
}

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  speedX: number;
  opacity: number;
  swayPhase: number;
}

function formatCreatedAt(isoString: string | null): string {
  if (!isoString) {
    return "Recién recibida";
  }
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return "Recién recibida";
  }
  return new Intl.DateTimeFormat("es-MX", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(parsed);
}

export default function SantaMailApp() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const replySectionRef = useRef<HTMLElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);

  const [snowActive, setSnowActive] = useState(true);
  const [showToast, setShowToast] = useState(false);

  const [nombre, setNombre] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [email, setEmail] = useState("");
  const [carta, setCarta] = useState("");

  const [errorName, setErrorName] = useState("");
  const [errorCity, setErrorCity] = useState("");
  const [errorEmail, setErrorEmail] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [replyVisible, setReplyVisible] = useState(false);
  const [replyTicketId, setReplyTicketId] = useState("Boleto Postal #NP-2026");
  const [replyBlocks, setReplyBlocks] = useState<string[]>([]);
  const [replySpirit, setReplySpirit] = useState<number | null>(null);
  const [replyPersonality, setReplyPersonality] = useState<string | null>(null);

  const [recentLetters, setRecentLetters] = useState<RecentLetter[]>([]);
  const [loadingRecent, setLoadingRecent] = useState(true);
  const [recentError, setRecentError] = useState<string | null>(null);

  const snowActiveRef = useRef(snowActive);

  useEffect(() => {
    snowActiveRef.current = snowActive;
    const canvas = canvasRef.current;
    if (!snowActive && canvas) {
      const ctx = canvas.getContext("2d");
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, [snowActive]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }

    let cancelled = false;
    let animationFrameId: number | null = null;
    let snowflakes: Snowflake[] = [];

    const getViewportSize = () => ({
      width: window.innerWidth || document.documentElement.clientWidth || 1200,
      height: window.innerHeight || document.documentElement.clientHeight || 800,
    });

    const createSnowflakes = () => {
      const width = canvas.width || 1200;
      const height = canvas.height || 800;
      const count = Math.min(140, Math.max(55, Math.floor(width / 10)));
      snowflakes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() * 3.2 + 1.5,
        speedY: Math.random() * 1.1 + 0.5,
        speedX: Math.random() * 0.6 - 0.3,
        opacity: Math.random() * 0.55 + 0.35,
        swayPhase: Math.random() * Math.PI * 2,
      }));
    };

    const syncCanvasSize = (forceCreate = false) => {
      const { width, height } = getViewportSize();
      const sizeChanged =
        width > 0 &&
        height > 0 &&
        (canvas.width !== width || canvas.height !== height);

      if (sizeChanged) {
        canvas.width = width;
        canvas.height = height;
      }

      if (forceCreate || sizeChanged || snowflakes.length === 0) {
        createSnowflakes();
      }
    };

    const tick = () => {
      if (cancelled) {
        return;
      }

      if (canvas.width === 0 || canvas.height === 0) {
        syncCanvasSize(true);
      }

      if (snowActiveRef.current) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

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
      }

      animationFrameId = window.requestAnimationFrame(tick);
    };

    const handleResize = () => {
      syncCanvasSize(false);
    };

    syncCanvasSize(true);
    animationFrameId = window.requestAnimationFrame(tick);
    window.addEventListener("resize", handleResize);

    return () => {
      cancelled = true;
      window.removeEventListener("resize", handleResize);
      if (animationFrameId !== null) {
        window.cancelAnimationFrame(animationFrameId);
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current !== null) {
        window.clearTimeout(toastTimeoutRef.current);
      }
    };
  }, []);

  const fetchRecentLetters = useCallback(async () => {
    setLoadingRecent(true);
    setRecentError(null);
    try {
      const res = await fetch("/api/cartas", { cache: "no-store" });
      const data = (await res.json()) as {
        cartas?: RecentLetter[];
        error?: string;
        unavailableReason?: string;
      };
      if (!res.ok) {
        throw new Error(
          data.error || "No se pudieron cargar las cartas recientes."
        );
      }
      const list = Array.isArray(data.cartas) ? data.cartas : [];
      setRecentLetters(list);
      if (list.length === 0 && data.unavailableReason) {
        setRecentError(data.unavailableReason);
      }
    } catch (err) {
      setRecentError(
        err instanceof Error
          ? err.message
          : "No se pudieron cargar las cartas recientes."
      );
    } finally {
      setLoadingRecent(false);
    }
  }, []);

  useEffect(() => {
    fetchRecentLetters();
  }, [fetchRecentLetters]);

  const triggerGuardianToast = () => {
    if (toastTimeoutRef.current !== null) {
      window.clearTimeout(toastTimeoutRef.current);
    }
    setShowToast(false);
    window.requestAnimationFrame(() => {
      setShowToast(true);
      toastTimeoutRef.current = window.setTimeout(() => {
        setShowToast(false);
        toastTimeoutRef.current = null;
      }, 2250);
    });
  };

  const validateForm = (): boolean => {
    let valid = true;
    const cleanName = nombre.trim();
    const cleanCity = ciudad.trim();
    const cleanEmail = email.trim();
    const cleanMessage = carta.trim();

    if (cleanName.length < 2) {
      setErrorName(
        "Por favor escribe tu nombre para que los duendes sepan quién escribe."
      );
      valid = false;
    } else {
      setErrorName("");
    }

    if (cleanCity.length < 2) {
      setErrorCity("Escribe tu ciudad para ubicarla en el mapa del trineo.");
      valid = false;
    } else {
      setErrorCity("");
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      setErrorEmail(
        "Ingresa un correo válido para enviarte la confirmación del Expreso Polar."
      );
      valid = false;
    } else {
      setErrorEmail("");
    }

    if (cleanMessage.length < 5) {
      setErrorMessage(
        "Tu carta está un poco cortita. ¡Cuéntale algo más a Santa!"
      );
      valid = false;
    } else {
      setErrorMessage("");
    }

    return valid;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validateForm()) {
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch("/api/carta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: nombre.trim(),
          ciudad: ciudad.trim(),
          carta: carta.trim(),
        }),
      });

      const data = (await res.json()) as {
        respuesta?: string;
        nivel_espiritu_navideno?: number;
        personalidad?: string;
        detail?: string;
        error?: string;
      };

      if (!res.ok || !data.respuesta) {
        throw new Error(
          data.detail ||
            data.error ||
            "Error al conectar con el taller de Santa."
        );
      }

      const ticketNum = `NP-${Math.floor(1000 + Math.random() * 9000)}`;
      const blocks = data.respuesta
        .split(/\n{2,}/)
        .map((block) => block.trim())
        .filter(Boolean);

      setReplyTicketId(`Boleto Postal #${ticketNum}`);
      setReplyBlocks(blocks);
      setReplySpirit(
        typeof data.nivel_espiritu_navideno === "number"
          ? data.nivel_espiritu_navideno
          : null
      );
      setReplyPersonality(
        typeof data.personalidad === "string" && data.personalidad.trim()
          ? data.personalidad.trim()
          : null
      );
      setReplyVisible(true);
      triggerGuardianToast();
      void fetchRecentLetters();

      window.setTimeout(() => {
        replySectionRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 60);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Error desconocido en el envío.";
      setReplyTicketId("Aviso del Vagón Postal");
      setReplyBlocks([
        `¡Vaya! El Expreso Polar tuvo un contratiempo en la vía: ${message}`,
      ]);
      setReplySpirit(null);
      setReplyPersonality(null);
      setReplyVisible(true);
      window.setTimeout(() => {
        replySectionRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 60);
    } finally {
      setSubmitting(false);
    }
  };

  const handleNewLetter = () => {
    setNombre("");
    setCiudad("");
    setEmail("");
    setCarta("");
    setErrorName("");
    setErrorCity("");
    setErrorEmail("");
    setErrorMessage("");
    setReplySpirit(null);
    setReplyPersonality(null);
    setReplyVisible(false);
    nameInputRef.current?.focus();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      <canvas ref={canvasRef} id="snow-canvas" aria-hidden="true" />

      <div
        id="santa-toast-overlay"
        className={`santa-toast-overlay${showToast ? " show" : ""}`}
        aria-hidden="true"
      >
        <div className="santa-toast-badge">
          <svg
            className="guardian-santa-svg"
            viewBox="0 0 240 240"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <circle cx="120" cy="120" r="102" fill="url(#guardianGlow)" />
            <circle
              cx="120"
              cy="120"
              r="92"
              stroke="#d4a345"
              strokeWidth="3"
              strokeDasharray="8 6"
            />

            <g stroke="#dce6f0" strokeWidth="6" strokeLinecap="round">
              <line x1="48" y1="54" x2="192" y2="186" />
              <line x1="192" y1="54" x2="48" y2="186" />
            </g>
            <g stroke="#d4a345" strokeWidth="7" strokeLinecap="round">
              <line x1="42" y1="176" x2="62" y2="194" />
              <line x1="178" y1="194" x2="198" y2="176" />
            </g>

            <path
              d="M52 204 C56 156, 82 140, 120 140 C158 140, 184 156, 188 204 Z"
              fill="#8f171b"
              stroke="#d4a345"
              strokeWidth="3"
            />
            <path
              d="M66 152 Q120 174 174 152 Q166 132 120 134 Q74 132 66 152 Z"
              fill="#d9dfe6"
              stroke="#9aa5b1"
              strokeWidth="2"
            />
            <ellipse
              cx="64"
              cy="176"
              rx="18"
              ry="13"
              transform="rotate(-18 64 176)"
              fill="#f3c6a5"
              stroke="#b98362"
              strokeWidth="2"
            />
            <ellipse
              cx="176"
              cy="176"
              rx="18"
              ry="13"
              transform="rotate(18 176 176)"
              fill="#f3c6a5"
              stroke="#b98362"
              strokeWidth="2"
            />
            <path
              d="M54 174 Q64 170 73 175"
              stroke="#2c4a6b"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d="M167 175 Q176 170 186 174"
              stroke="#2c4a6b"
              strokeWidth="2.5"
              strokeLinecap="round"
            />

            <circle cx="120" cy="100" r="36" fill="#f3c6a5" />
            <ellipse
              cx="98"
              cy="106"
              rx="7"
              ry="4.5"
              fill="rgba(214, 72, 72, 0.35)"
            />
            <ellipse
              cx="142"
              cy="106"
              rx="7"
              ry="4.5"
              fill="rgba(214, 72, 72, 0.35)"
            />

            <circle cx="105" cy="94" r="4" fill="#1d3557" />
            <circle cx="135" cy="94" r="4" fill="#1d3557" />
            <circle cx="106.5" cy="92.5" r="1.3" fill="#ffffff" />
            <circle cx="136.5" cy="92.5" r="1.3" fill="#ffffff" />
            <path
              d="M92 85 Q105 78 115 86"
              stroke="#f8fafc"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <path
              d="M125 86 Q135 78 148 85"
              stroke="#f8fafc"
              strokeWidth="6"
              strokeLinecap="round"
            />

            <path
              d="M84 104 C80 144, 100 172, 120 176 C140 172, 160 144, 156 104 C146 118, 134 122, 120 122 C106 122, 94 118, 84 104 Z"
              fill="#f8fafc"
              stroke="#cbd5e1"
              strokeWidth="2"
            />
            <path
              d="M120 107 C106 102, 90 108, 82 119 C96 120, 110 118, 120 113 C130 118, 144 120, 158 119 C150 108, 134 102, 120 107 Z"
              fill="#ffffff"
              stroke="#cbd5e1"
              strokeWidth="1.5"
            />
            <ellipse cx="120" cy="101" rx="7" ry="5.5" fill="#e5988b" />

            <path
              d="M84 74 C88 46, 152 46, 156 74 Z"
              fill="#9e1b1b"
              stroke="#d4a345"
              strokeWidth="2.5"
            />
            <rect
              x="78"
              y="64"
              width="84"
              height="20"
              rx="10"
              fill="#cbd5e1"
              stroke="#94a3b8"
              strokeWidth="2"
            />

            <defs>
              <radialGradient
                id="guardianGlow"
                cx="0"
                cy="0"
                r="1"
                gradientUnits="userSpaceOnUse"
                gradientTransform="translate(120 120) rotate(90) scale(102)"
              >
                <stop stopColor="#2c5364" />
                <stop offset="1" stopColor="#0b1d26" stopOpacity="0.92" />
              </radialGradient>
            </defs>
          </svg>
          <div className="santa-toast-text">¡Carta enviada al Taller!</div>
        </div>
      </div>

      <button
        id="toggle-snow"
        className="snow-toggle"
        type="button"
        aria-pressed={snowActive}
        title="Pausar o activar la nieve"
        onClick={() => setSnowActive((prev) => !prev)}
      >
        {snowActive ? "❄️ Nieve: Activa" : "❄️ Nieve: Pausada"}
      </button>

      <div className="page-wrapper">
        <header className="station-header">
          <div className="station-badge">
            <span className="badge-dot" />
            ESTACIÓN CENTRAL DEL POLO NORTE • ANDÉN 25
          </div>
          <h1>Correo Oficial de Santa Claus</h1>
          <p className="subtitle">
            Servicio Postal Aéreo y Ferroviario del <strong>Expreso Polar</strong>{" "}
            — Entregando cartas directo al taller entre montañas de nieve y
            chocolate caliente.
          </p>

          <div
            className="railway-board"
            aria-label="Información del tren del Polo Norte"
          >
            <div className="board-item">
              <span className="board-label">TREN</span>
              <span className="board-value">Expreso del Norte #1225</span>
            </div>
            <div className="board-item">
              <span className="board-label">RUTA</span>
              <span className="board-value">Tu Casa ➔ Taller de Santa</span>
            </div>
            <div className="board-item">
              <span className="board-label">COMBUSTIBLE</span>
              <span className="board-value">Vapor de Menta y Villancicos</span>
            </div>
            <div className="board-item">
              <span className="board-label">ESTADO</span>
              <span className="board-value status-ontime">
                ● En Vía (A Tiempo)
              </span>
            </div>
          </div>

          <div className="train-scene" aria-hidden="true">
            <div className="train-track-wrapper">
              <svg
                className="polar-train"
                viewBox="0 0 640 120"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <circle
                  className="steam steam-1"
                  cx="135"
                  cy="24"
                  r="10"
                  fill="rgba(255,255,255,0.65)"
                />
                <circle
                  className="steam steam-2"
                  cx="155"
                  cy="16"
                  r="13"
                  fill="rgba(255,255,255,0.45)"
                />
                <circle
                  className="steam steam-3"
                  cx="180"
                  cy="12"
                  r="16"
                  fill="rgba(255,255,255,0.28)"
                />

                <g transform="translate(360, 28)">
                  <rect
                    x="0"
                    y="12"
                    width="165"
                    height="52"
                    rx="6"
                    fill="#8f1d1d"
                    stroke="#d4a345"
                    strokeWidth="2.5"
                  />
                  <rect
                    x="-4"
                    y="6"
                    width="173"
                    height="10"
                    rx="4"
                    fill="#1b4d3e"
                    stroke="#d4a345"
                    strokeWidth="2"
                  />
                  <rect
                    x="16"
                    y="24"
                    width="22"
                    height="18"
                    rx="3"
                    fill="#ffe799"
                    stroke="#d4a345"
                    strokeWidth="1.5"
                  />
                  <rect
                    x="127"
                    y="24"
                    width="22"
                    height="18"
                    rx="3"
                    fill="#ffe799"
                    stroke="#d4a345"
                    strokeWidth="1.5"
                  />
                  <text
                    x="82.5"
                    y="38"
                    textAnchor="middle"
                    fill="#fdf6e7"
                    fontFamily="Playfair Display, serif"
                    fontSize="10.5"
                    fontWeight="700"
                  >
                    CORREO POLAR
                  </text>
                  <text
                    x="82.5"
                    y="51"
                    textAnchor="middle"
                    fill="#f7d58b"
                    fontFamily="Nunito, sans-serif"
                    fontSize="7.5"
                    fontWeight="700"
                  >
                    ★ CARTAS PARA SANTA ★
                  </text>
                  <circle
                    cx="30"
                    cy="70"
                    r="10"
                    fill="#222"
                    stroke="#d4a345"
                    strokeWidth="2.5"
                  />
                  <circle cx="30" cy="70" r="3" fill="#d4a345" />
                  <circle
                    cx="135"
                    cy="70"
                    r="10"
                    fill="#222"
                    stroke="#d4a345"
                    strokeWidth="2.5"
                  />
                  <circle cx="135" cy="70" r="3" fill="#d4a345" />
                </g>

                <rect x="342" y="74" width="22" height="5" rx="2" fill="#d4a345" />

                <g transform="translate(245, 38)">
                  <rect
                    x="0"
                    y="14"
                    width="98"
                    height="40"
                    rx="5"
                    fill="#1b4d3e"
                    stroke="#d4a345"
                    strokeWidth="2.5"
                  />
                  <rect
                    x="14"
                    y="3"
                    width="18"
                    height="13"
                    rx="2"
                    fill="#c92a2a"
                    stroke="#ffd43b"
                    strokeWidth="1.5"
                  />
                  <rect
                    x="38"
                    y="0"
                    width="22"
                    height="16"
                    rx="2"
                    fill="#d4a345"
                    stroke="#fff"
                    strokeWidth="1.5"
                  />
                  <rect
                    x="66"
                    y="4"
                    width="16"
                    height="12"
                    rx="2"
                    fill="#e67700"
                    stroke="#ffd43b"
                    strokeWidth="1.5"
                  />
                  <circle
                    cx="24"
                    cy="60"
                    r="10"
                    fill="#222"
                    stroke="#d4a345"
                    strokeWidth="2.5"
                  />
                  <circle
                    cx="74"
                    cy="60"
                    r="10"
                    fill="#222"
                    stroke="#d4a345"
                    strokeWidth="2.5"
                  />
                </g>

                <rect x="227" y="74" width="22" height="5" rx="2" fill="#d4a345" />

                <g transform="translate(80, 22)">
                  <rect
                    x="92"
                    y="12"
                    width="54"
                    height="58"
                    rx="4"
                    fill="#9e1b1b"
                    stroke="#d4a345"
                    strokeWidth="2.5"
                  />
                  <rect
                    x="86"
                    y="6"
                    width="66"
                    height="9"
                    rx="3"
                    fill="#1b4d3e"
                    stroke="#d4a345"
                    strokeWidth="2"
                  />
                  <rect
                    x="104"
                    y="22"
                    width="28"
                    height="22"
                    rx="3"
                    fill="#ffe799"
                    stroke="#d4a345"
                    strokeWidth="2"
                  />
                  <rect
                    x="26"
                    y="30"
                    width="68"
                    height="38"
                    rx="6"
                    fill="#1b4d3e"
                    stroke="#d4a345"
                    strokeWidth="2.5"
                  />
                  <rect
                    x="26"
                    y="30"
                    width="14"
                    height="38"
                    rx="4"
                    fill="#222"
                    stroke="#d4a345"
                    strokeWidth="2"
                  />
                  <path
                    d="M44 10 L58 10 L55 30 L47 30 Z"
                    fill="#222"
                    stroke="#d4a345"
                    strokeWidth="2"
                  />
                  <rect
                    x="41"
                    y="7"
                    width="20"
                    height="5"
                    rx="2"
                    fill="#d4a345"
                  />
                  <circle
                    cx="22"
                    cy="44"
                    r="6"
                    fill="#ffe799"
                    stroke="#d4a345"
                    strokeWidth="2"
                  />
                  <polygon
                    points="26,68 4,76 26,76"
                    fill="#9e1b1b"
                    stroke="#d4a345"
                    strokeWidth="2"
                  />
                  <circle
                    cx="46"
                    cy="74"
                    r="10"
                    fill="#222"
                    stroke="#d4a345"
                    strokeWidth="2.5"
                  />
                  <circle
                    cx="76"
                    cy="74"
                    r="10"
                    fill="#222"
                    stroke="#d4a345"
                    strokeWidth="2.5"
                  />
                  <circle
                    cx="118"
                    cy="72"
                    r="13"
                    fill="#222"
                    stroke="#d4a345"
                    strokeWidth="3"
                  />
                  <circle cx="118" cy="72" r="4" fill="#d4a345" />
                </g>

                <line
                  x1="10"
                  y1="106"
                  x2="630"
                  y2="106"
                  stroke="#d4a345"
                  strokeWidth="3"
                />
                <line
                  x1="10"
                  y1="112"
                  x2="630"
                  y2="112"
                  stroke="rgba(255,255,255,0.55)"
                  strokeWidth="4"
                  strokeDasharray="14 10"
                />
              </svg>
            </div>
          </div>
        </header>

        <div className="workspace-layout">
          <main className="mail-container">
            <section className="letter-card" aria-labelledby="form-title">
              <div className="airmail-border" aria-hidden="true" />

              <div className="letter-header">
                <div className="postmark">
                  <span className="postmark-ring">POLO NORTE</span>
                  <span className="postmark-sub">VÍA EXPRESO</span>
                </div>
                <div>
                  <h2 id="form-title">Escribe tu Carta a Santa</h2>
                  <p className="letter-intro">
                    Sube tu mensaje al próximo vagón postal. ¡Los duendes
                    clasificadores y Santa leen cada carta con lupa mágica!
                  </p>
                </div>
              </div>

              <form id="santa-form" noValidate onSubmit={handleSubmit}>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="sender-name">Tu Nombre</label>
                    <input
                      ref={nameInputRef}
                      type="text"
                      id="sender-name"
                      name="name"
                      placeholder="Ej. Sofía Martínez"
                      required
                      maxLength={80}
                      value={nombre}
                      className={errorName ? "invalid" : undefined}
                      onChange={(e) => {
                        setNombre(e.target.value);
                        if (errorName) setErrorName("");
                      }}
                    />
                    <span className="field-error" id="error-name" role="alert">
                      {errorName}
                    </span>
                  </div>

                  <div className="form-group">
                    <label htmlFor="sender-city">Tu Ciudad</label>
                    <input
                      type="text"
                      id="sender-city"
                      name="ciudad"
                      placeholder="Ej. Ciudad de México"
                      required
                      maxLength={80}
                      value={ciudad}
                      className={errorCity ? "invalid" : undefined}
                      onChange={(e) => {
                        setCiudad(e.target.value);
                        if (errorCity) setErrorCity("");
                      }}
                    />
                    <span className="field-error" id="error-city" role="alert">
                      {errorCity}
                    </span>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="sender-email">Tu Correo Electrónico</label>
                  <input
                    type="email"
                    id="sender-email"
                    name="email"
                    placeholder="Ej. sofia@ejemplo.com"
                    required
                    maxLength={120}
                    value={email}
                    className={errorEmail ? "invalid" : undefined}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errorEmail) setErrorEmail("");
                    }}
                  />
                  <span className="field-error" id="error-email" role="alert">
                    {errorEmail}
                  </span>
                </div>

                <div className="form-group">
                  <label htmlFor="sender-message">Tu Mensaje para Santa</label>
                  <textarea
                    id="sender-message"
                    name="message"
                    rows={5}
                    placeholder="Querido Santa, este año me he portado (casi siempre) bien y me gustaría contarte..."
                    required
                    maxLength={1500}
                    value={carta}
                    className={errorMessage ? "invalid" : undefined}
                    onChange={(e) => {
                      setCarta(e.target.value);
                      if (errorMessage) setErrorMessage("");
                    }}
                  />
                  <div className="textarea-footer">
                    <span
                      className="field-error"
                      id="error-message"
                      role="alert"
                    >
                      {errorMessage}
                    </span>
                    <span className="char-counter" id="char-counter">
                      {carta.length} / 1500
                    </span>
                  </div>
                </div>

                <div className="form-actions">
                  <button
                    type="submit"
                    className="btn-send"
                    id="submit-btn"
                    disabled={submitting}
                  >
                    {submitting ? (
                      "🚂 Enviando carta al Polo Norte..."
                    ) : (
                      <>
                        <span className="btn-icon">🚂</span>
                        Enviar Carta por el Expreso Polar
                      </>
                    )}
                  </button>
                </div>
              </form>
            </section>

            <section
              ref={replySectionRef}
              id="santa-reply-section"
              className={`reply-card${replyVisible ? "" : " hidden"}`}
              aria-live="polite"
              aria-labelledby="reply-title"
            >
              <div
                className="wax-seal"
                aria-hidden="true"
                title="Sello Oficial de Santa"
              >
                <span>S</span>
              </div>

              <div className="reply-meta">
                <span className="reply-stamp">
                  📬 RESPUESTA URGENTE DEL POLO NORTE
                </span>
                <span className="reply-ticket" id="reply-ticket-id">
                  {replyTicketId}
                </span>
              </div>

              <h2 id="reply-title" className="reply-heading">
                ¡Jo, jo, jo! Carta recibida en el Taller
              </h2>

              {replySpirit !== null || replyPersonality ? (
                <div className="saved-fun-tags reply-fun-tags">
                  {replySpirit !== null ? (
                    <span className="saved-spirit-badge">
                      ✨ Espíritu navideño: {replySpirit}/10
                    </span>
                  ) : null}
                  {replyPersonality ? (
                    <span className="saved-personality-badge">
                      🎄 {replyPersonality}
                    </span>
                  ) : null}
                </div>
              ) : null}

              <div id="reply-body" className="reply-body">
                {replyBlocks.map((block, index) => (
                  <p
                    key={index}
                    className={/^p\.?\s*d\.?/i.test(block) ? "reply-pd" : undefined}
                  >
                    {block}
                  </p>
                ))}
              </div>

              <div className="reply-signature">
                <p className="signature-text">
                  Con cariño navideño y aroma a galletas de jengibre,
                </p>
                <p className="signature-name">Santa Claus 🎅</p>
                <p className="signature-role">
                  Conductor Honorario del Expreso del Polo Norte
                </p>
              </div>

              <div className="reply-actions">
                <button
                  type="button"
                  id="new-letter-btn"
                  className="btn-secondary"
                  onClick={handleNewLetter}
                >
                  ✉️ Escribir otra carta
                </button>
              </div>
            </section>
          </main>

          <aside className="history-panel" aria-labelledby="history-title">
            <div className="history-header">
              <div className="history-title-group">
                <span className="history-icon" aria-hidden="true">
                  📮
                </span>
                <div>
                  <h2 id="history-title">Cartas recientes</h2>
                  <p className="history-subtitle">
                    Últimas respuestas del Polo Norte
                  </p>
                </div>
              </div>
              <div className="history-controls">
                <span id="history-count" className="history-count">
                  {recentLetters.length}
                </span>
                <button
                  type="button"
                  className="btn-clear-history"
                  onClick={() => void fetchRecentLetters()}
                  disabled={loadingRecent}
                  title="Actualizar cartas recientes"
                >
                  {loadingRecent ? "..." : "Actualizar"}
                </button>
              </div>
            </div>

            <div
              id="history-list"
              className="history-list"
              aria-live="polite"
            >
              {loadingRecent && recentLetters.length === 0 ? (
                <div className="history-empty">
                  <span className="empty-emoji" aria-hidden="true">
                    🚂
                  </span>
                  <p>Cargando cartas recientes...</p>
                  <small>
                    Consultando el registro postal del Polo Norte.
                  </small>
                </div>
              ) : recentError && recentLetters.length === 0 ? (
                <div className="history-empty">
                  <span className="empty-emoji" aria-hidden="true">
                    ❄️
                  </span>
                  <p>Registro postal temporalmente fuera de línea.</p>
                  <small>{recentError}</small>
                </div>
              ) : recentLetters.length === 0 ? (
                <div className="history-empty">
                  <span className="empty-emoji" aria-hidden="true">
                    🚂
                  </span>
                  <p>El vagón postal aún está vacío.</p>
                  <small>
                    Envía tu primera carta para ver aquí las respuestas de
                    Santa.
                  </small>
                </div>
              ) : (
                recentLetters.map((item) => (
                  <article key={item.id} className="saved-letter-card">
                    <div className="saved-card-header">
                      <span className="saved-sender">✉️ {item.nombre}</span>
                      {item.ciudad ? (
                        <span className="saved-ticket">{item.ciudad}</span>
                      ) : null}
                      <span className="saved-date">
                        {formatCreatedAt(item.createdAt)}
                      </span>
                    </div>

                    {item.nivel_espiritu_navideno !== undefined &&
                    item.nivel_espiritu_navideno !== null ||
                    item.personalidad ? (
                      <div className="saved-fun-tags">
                        {item.nivel_espiritu_navideno !== undefined &&
                        item.nivel_espiritu_navideno !== null ? (
                          <span className="saved-spirit-badge">
                            ✨ Espíritu navideño: {item.nivel_espiritu_navideno}/10
                          </span>
                        ) : null}
                        {item.personalidad ? (
                          <span className="saved-personality-badge">
                            🎄 {item.personalidad}
                          </span>
                        ) : null}
                      </div>
                    ) : null}

                    <div className="saved-reply-box">
                      <span className="saved-section-label">
                        Respuesta de Santa 🎅
                      </span>
                      <p className="saved-reply-text">{item.respuesta}</p>
                    </div>
                  </article>
                ))
              )}
            </div>
          </aside>
        </div>

        <footer className="station-footer">
          <p>
            🚂 Estación Ferroviaria del Polo Norte • Despacho Postal de Santa
            Claus • ¡Feliz Navidad!
          </p>
        </footer>
      </div>
    </>
  );
}
