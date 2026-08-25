import React, { useState, useEffect, useRef, useCallback } from "react";

const FONTS = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,600&family=Manrope:wght@400;500;600;700;800&display=swap');
`;

const LIGHT = {
  bg: "#EAF4FC",
  panel: "#FFFFFF",
  panel2: "#F2F9FF",
  ink: "#17293B",
  muted: "#6C8299",
  blue: "#3F9FDE",
  blueDeep: "#1F6FA8",
  blueSoft: "#CFE9FA",
  glow: "rgba(63,159,222,0.35)",
  onAccent: "#FFFFFF",
};

const DARK = {
  bg: "#0A1420",
  panel: "#121D2C",
  panel2: "#16233480",
  panel2solid: "#162334",
  ink: "#E9F2FA",
  muted: "#87A0B6",
  blue: "#5FB3EE",
  blueDeep: "#3E92CE",
  blueSoft: "#1D3A52",
  glow: "rgba(95,179,238,0.32)",
  onAccent: "#0A1420",
};

function shortAddr(a) {
  if (!a) return "";
  return a.slice(0, 6) + "…" + a.slice(-4);
}

function fmtDate(dateStrOrTs) {
  try {
    const d = typeof dateStrOrTs === "number" ? new Date(dateStrOrTs) : new Date(dateStrOrTs);
    return d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  } catch {
    return "";
  }
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function fileToCompressedDataUrl(file, maxDim = 900, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Could not load image"));
      img.onload = () => {
        let { width, height } = img;
        if (width > height && width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else if (height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function FlameIcon({ size = 16, className = "", color }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path
        d="M12 2c1 3-3 4-3 8a3 3 0 006 0c0-1.5-1-2-1-3.2 1.6 1 2.5 2.9 2.5 4.9A5 5 0 017 11.7C7 7 12 6 12 2z"
        fill={color}
      />
    </svg>
  );
}

function WalletIcon({ size = 16, color }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <rect x="2.5" y="6" width="19" height="13" rx="2.5" stroke={color} strokeWidth="1.4" />
      <path d="M2.5 9.5h19" stroke={color} strokeWidth="1.4" />
      <circle cx="17.5" cy="14" r="1.4" fill={color} />
    </svg>
  );
}

function SunIcon({ size = 16, color }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="4" stroke={color} strokeWidth="1.6" />
      <path
        d="M12 2.5v2.2M12 19.3v2.2M4.2 4.2l1.6 1.6M18.2 18.2l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.2 19.8l1.6-1.6M18.2 5.8l1.6-1.6"
        stroke={color}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MoonIcon({ size = 16, color }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path
        d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z"
        fill={color}
      />
    </svg>
  );
}

function ArrowIcon({ size = 14, color }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path d="M9 5l7 7-7 7" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Beloved() {
  const [darkMode, setDarkMode] = useState(false);
  const [prefLoaded, setPrefLoaded] = useState(false);
  const COLORS = darkMode ? DARK : LIGHT;

  const [wallet, setWallet] = useState(null);
  const [connecting, setConnecting] = useState(false);
  const [showWalletChooser, setShowWalletChooser] = useState(false);
  const [memories, setMemories] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [toast, setToast] = useState(null);
  const [busy, setBusy] = useState(false);
  const fileInputRef = useRef(null);
  const renewInputRef = useRef(null);
  const renewTargetId = useRef(null);

  const [draftName, setDraftName] = useState("");
  const [draftType, setDraftType] = useState("person");
  const [draftPhoto, setDraftPhoto] = useState(null);
  const [draftDate, setDraftDate] = useState(todayISO());

  // iOS Safari notch / home-indicator safe areas
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "viewport";
    meta.content = "width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover";
    document.head.appendChild(meta);
    return () => {
      if (meta.parentNode) meta.parentNode.removeChild(meta);
    };
  }, []);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }, []);

  // Load memories + theme preference
  useEffect(() => {
    try {
      const raw = localStorage.getItem("beloved:memories");
      if (raw) setMemories(JSON.parse(raw));
    } catch {
      // no data yet
    } finally {
      setLoaded(true);
    }
    try {
      const pref = localStorage.getItem("beloved:darkMode");
      if (pref) setDarkMode(pref === "true");
      else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
        setDarkMode(true);
      }
    } catch {
      if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
        setDarkMode(true);
      }
    } finally {
      setPrefLoaded(true);
    }
  }, []);

  const persist = useCallback(
    async (list) => {
      try {
        localStorage.setItem("beloved:memories", JSON.stringify(list));
      } catch {
        showToast("Could not save — please try again");
      }
    },
    [showToast]
  );

  function toggleDarkMode() {
    const next = !darkMode;
    setDarkMode(next);
    try {
      localStorage.setItem("beloved:darkMode", String(next));
    } catch {
      // theme still applies for this session even if it can't be saved
    }
  }

  async function connectWallet() {
    // Already inside a wallet's built-in browser (or desktop extension) —
    // window.ethereum is really injected here, so connect for real.
    if (typeof window.ethereum !== "undefined") {
      setConnecting(true);
      try {
        const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
        setWallet(accounts[0]);
        showToast("Wallet connected");
      } catch (e) {
        showToast("Connection cancelled");
      } finally {
        setConnecting(false);
      }
      return;
    }
    // Plain mobile Safari has no injected provider — offer to hop into
    // a wallet app's own browser, where a real connection is possible.
    setShowWalletChooser(true);
  }

  function openInWalletBrowser(target) {
    const fullUrl = window.location.href;
    const bareUrl = fullUrl.replace(/^https?:\/\//, "");
    let link;
    if (target === "metamask") {
      link = `https://metamask.app.link/dapp/${bareUrl}`;
    } else if (target === "coinbase") {
      link = `https://go.cb-w.com/dapp?cb_url=${encodeURIComponent(fullUrl)}`;
    } else if (target === "trust") {
      link = `https://link.trustwallet.com/open_url?coin_id=60&url=${encodeURIComponent(fullUrl)}`;
    }
    if (link) window.location.href = link;
    setShowWalletChooser(false);
  }

  function useDemoIdentity() {
    const demo =
      "0x" +
      Array.from({ length: 40 }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");
    setWallet(demo);
    setShowWalletChooser(false);
    showToast("Using a demo identity");
  }

  function disconnectWallet() {
    setWallet(null);
    showToast("Disconnected");
  }

  async function handleDraftPhoto(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToCompressedDataUrl(file, 900, 0.82);
      setDraftPhoto(dataUrl);
    } catch {
      showToast("Could not process that image");
    }
  }

  async function addMemory() {
    if (!draftName.trim() || !draftPhoto) {
      showToast("Add a name and photo first");
      return;
    }
    setBusy(true);
    const entry = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name: draftName.trim(),
      type: draftType,
      photo: draftPhoto,
      photoDate: draftDate || todayISO(),
      addedAt: Date.now(),
      updatedAt: Date.now(),
      renewCount: 0,
    };
    const next = [entry, ...memories];
    setMemories(next);
    await persist(next);
    setBusy(false);
    setShowForm(false);
    setDraftName("");
    setDraftType("person");
    setDraftPhoto(null);
    setDraftDate(todayISO());
    showToast("Memory saved");
  }

  function triggerRenew(id) {
    renewTargetId.current = id;
    renewInputRef.current?.click();
  }

  async function handleRenewPhoto(e) {
    const file = e.target.files?.[0];
    const id = renewTargetId.current;
    if (!file || !id) return;
    try {
      const dataUrl = await fileToCompressedDataUrl(file, 900, 0.82);
      const next = memories.map((m) =>
        m.id === id
          ? { ...m, photo: dataUrl, photoDate: todayISO(), updatedAt: Date.now(), renewCount: (m.renewCount || 0) + 1 }
          : m
      );
      setMemories(next);
      await persist(next);
      showToast("Photo renewed");
    } catch {
      showToast("Could not renew the photo");
    } finally {
      e.target.value = "";
    }
  }

  async function removeMemory(id) {
    const next = memories.filter((m) => m.id !== id);
    setMemories(next);
    await persist(next);
    showToast("Memory deleted");
  }

  return (
    <div
      dir="ltr"
      lang="en"
      style={{
        fontFamily: "'Manrope', sans-serif",
        background: darkMode
          ? `radial-gradient(1200px 600px at 50% -10%, ${COLORS.blueSoft} 0%, ${COLORS.bg} 60%)`
          : `radial-gradient(1200px 600px at 50% -10%, ${COLORS.blueSoft} 0%, ${COLORS.bg} 55%)`,
        color: COLORS.ink,
        minHeight: "100%",
        width: "100%",
        WebkitTapHighlightColor: "transparent",
        transition: "background 0.3s ease, color 0.3s ease",
      }}
      className="relative"
    >
      <style>{FONTS}</style>
      <style>{`
        * { -webkit-tap-highlight-color: transparent; }
        input, select, textarea, button { font-size: 16px; }
        @keyframes beloved-breathe {
          0%, 100% { box-shadow: 0 0 0 0 ${COLORS.glow}, 0 0 22px 2px ${darkMode ? "rgba(95,179,238,0.18)" : "rgba(63,159,222,0.14)"}; }
          50% { box-shadow: 0 0 0 6px ${darkMode ? "rgba(95,179,238,0.08)" : "rgba(63,159,222,0.06)"}, 0 0 32px 6px ${darkMode ? "rgba(95,179,238,0.36)" : "rgba(63,159,222,0.28)"}; }
        }
        .beloved-frame { animation: beloved-breathe 4.5s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .beloved-frame { animation: none; } }
        .beloved-serif { font-family: 'Fraunces', serif; }
        .beloved-scroll::-webkit-scrollbar { width: 6px; }
        .beloved-scroll::-webkit-scrollbar-thumb { background: ${COLORS.glow}; border-radius: 4px; }
        .beloved-btn { min-height: 44px; touch-action: manipulation; -webkit-user-select: none; user-select: none; }
        .beloved-safe-top { padding-top: max(1.1rem, env(safe-area-inset-top)); }
        .beloved-safe-bottom { padding-bottom: env(safe-area-inset-bottom); }
        input[type="date"] { -webkit-appearance: none; appearance: none; color-scheme: ${darkMode ? "dark" : "light"}; }
      `}</style>

      {/* Header */}
      <header
        className="beloved-safe-top flex items-center justify-between px-5 md:px-12 py-4 sticky top-0 z-20 backdrop-blur-md"
        style={{
          background: darkMode ? "rgba(10,20,32,0.7)" : "rgba(234,244,252,0.75)",
          borderBottom: `1px solid ${COLORS.glow}`,
        }}
      >
        <div className="flex items-center gap-2">
          <FlameIcon size={22} color={COLORS.blue} />
          <span className="beloved-serif text-xl md:text-2xl tracking-wide" style={{ color: COLORS.ink }}>
            Beloved
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={toggleDarkMode}
            aria-label="Toggle dark mode"
            className="beloved-btn flex items-center justify-center rounded-full active:scale-95 transition-transform"
            style={{ width: 44, background: COLORS.panel, border: `1px solid ${COLORS.glow}` }}
          >
            {darkMode ? <SunIcon size={16} color={COLORS.blue} /> : <MoonIcon size={16} color={COLORS.blueDeep} />}
          </button>
          {wallet ? (
            <button
              onClick={disconnectWallet}
              className="beloved-btn flex items-center gap-2 px-4 rounded-full text-sm transition-colors active:scale-95"
              style={{ background: COLORS.panel, border: `1px solid ${COLORS.glow}`, color: COLORS.ink }}
            >
              <WalletIcon size={14} color={COLORS.ink} />
              {shortAddr(wallet)}
            </button>
          ) : (
            <button
              onClick={connectWallet}
              disabled={connecting}
              className="beloved-btn flex items-center gap-2 px-4 rounded-full text-sm font-semibold transition-transform active:scale-95 disabled:opacity-60"
              style={{ background: `linear-gradient(135deg, ${COLORS.blue}, ${COLORS.blueDeep})`, color: COLORS.onAccent }}
            >
              <WalletIcon size={14} color={COLORS.onAccent} />
              {connecting ? "Connecting…" : "Connect Wallet"}
            </button>
          )}
        </div>
      </header>

      {/* Hero */}
      <section className="px-5 md:px-12 pt-10 md:pt-14 pb-8 md:pb-10 text-center max-w-2xl mx-auto">
        <p className="text-xs md:text-sm tracking-[0.25em] uppercase mb-3" style={{ color: COLORS.blueDeep }}>
          A memory kept, not lost
        </p>
        <h1 className="beloved-serif text-3xl md:text-5xl leading-[1.3] mb-4">
          Keep a photo of who you love —<br />a person, or a small companion
        </h1>
        <p className="text-sm md:text-lg" style={{ color: COLORS.muted }}>
          Every memory is tied to your wallet and stays with you. Renew the photo any time — the date always travels with it.
        </p>
        <button
          onClick={() => {
            if (!wallet) {
              showToast("Connect your wallet first");
              return;
            }
            setShowForm(true);
          }}
          className="beloved-btn mt-8 px-7 rounded-full text-base font-bold transition-transform active:scale-95"
          style={{ background: `linear-gradient(135deg, ${COLORS.blueDeep}, ${COLORS.blue})`, color: COLORS.onAccent }}
        >
          + Add a Memory
        </button>
      </section>

      {/* Add form */}
      {showForm && (
        <div
          className="fixed inset-0 z-30 flex items-end md:items-center justify-center"
          style={{ background: darkMode ? "rgba(0,0,0,0.6)" : "rgba(23,41,59,0.45)" }}
          onClick={() => setShowForm(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="beloved-scroll beloved-safe-bottom w-full md:max-w-md rounded-t-2xl md:rounded-2xl p-6 overflow-y-auto"
            style={{ background: COLORS.panel, border: `1px solid ${COLORS.glow}`, maxHeight: "90vh" }}
          >
            <div className="mx-auto mb-4 md:hidden" style={{ width: 40, height: 4, borderRadius: 2, background: COLORS.glow }} />
            <h2 className="beloved-serif text-2xl mb-5" style={{ color: COLORS.ink }}>
              New Memory
            </h2>

            <label className="block text-sm mb-1" style={{ color: COLORS.muted }}>
              Name
            </label>
            <input
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              placeholder="Name of the person or pet"
              className="w-full mb-4 px-4 py-3 rounded-lg outline-none"
              style={{ background: COLORS.panel2solid || COLORS.panel2, color: COLORS.ink, border: `1px solid ${COLORS.glow}` }}
            />

            <label className="block text-sm mb-2" style={{ color: COLORS.muted }}>
              Type
            </label>
            <div className="flex gap-2 mb-4">
              {[
                { key: "person", label: "Person" },
                { key: "pet", label: "Pet" },
              ].map((opt) => (
                <button
                  key={opt.key}
                  onClick={() => setDraftType(opt.key)}
                  className="beloved-btn flex-1 rounded-lg text-sm font-medium transition-colors active:scale-95"
                  style={{
                    background: draftType === opt.key ? COLORS.blue : (COLORS.panel2solid || COLORS.panel2),
                    color: draftType === opt.key ? COLORS.onAccent : COLORS.ink,
                    border: `1px solid ${COLORS.glow}`,
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <label className="block text-sm mb-1" style={{ color: COLORS.muted }}>
              Photo date
            </label>
            <input
              type="date"
              value={draftDate}
              onChange={(e) => setDraftDate(e.target.value)}
              max={todayISO()}
              className="w-full mb-4 px-4 py-3 rounded-lg outline-none"
              style={{ background: COLORS.panel2solid || COLORS.panel2, color: COLORS.ink, border: `1px solid ${COLORS.glow}` }}
            />

            <label className="block text-sm mb-2" style={{ color: COLORS.muted }}>
              Photo
            </label>
            <div
              onClick={() => fileInputRef.current?.click()}
              className="beloved-btn mb-5 rounded-lg flex items-center justify-center cursor-pointer overflow-hidden active:scale-[0.99] transition-transform"
              style={{
                height: 170,
                background: COLORS.panel2solid || COLORS.panel2,
                border: `1.5px dashed ${COLORS.glow}`,
                backgroundImage: draftPhoto ? `url(${draftPhoto})` : "none",
                backgroundSize: "cover",
                backgroundPosition: "center",
              }}
            >
              {!draftPhoto && (
                <span className="text-sm" style={{ color: COLORS.muted }}>
                  Tap to choose a photo
                </span>
              )}
            </div>
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleDraftPhoto} />

            <div className="flex gap-3">
              <button
                onClick={() => setShowForm(false)}
                className="beloved-btn flex-1 rounded-lg text-sm active:scale-95"
                style={{ background: "transparent", border: `1px solid ${COLORS.glow}`, color: COLORS.muted }}
              >
                Cancel
              </button>
              <button
                onClick={addMemory}
                disabled={busy}
                className="beloved-btn flex-1 rounded-lg text-sm font-bold disabled:opacity-60 active:scale-95"
                style={{ background: `linear-gradient(135deg, ${COLORS.blueDeep}, ${COLORS.blue})`, color: COLORS.onAccent }}
              >
                {busy ? "Saving…" : "Save Memory"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Wallet chooser — Safari has no injected provider, so hop into a wallet's own browser */}
      {showWalletChooser && (
        <div
          className="fixed inset-0 z-30 flex items-end md:items-center justify-center"
          style={{ background: darkMode ? "rgba(0,0,0,0.6)" : "rgba(23,41,59,0.45)" }}
          onClick={() => setShowWalletChooser(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="beloved-safe-bottom w-full md:max-w-sm rounded-t-2xl md:rounded-2xl p-6"
            style={{ background: COLORS.panel, border: `1px solid ${COLORS.glow}` }}
          >
            <div className="mx-auto mb-4 md:hidden" style={{ width: 40, height: 4, borderRadius: 2, background: COLORS.glow }} />
            <h2 className="beloved-serif text-xl mb-1" style={{ color: COLORS.ink }}>
              Connect a wallet
            </h2>
            <p className="text-sm mb-5" style={{ color: COLORS.muted }}>
              Safari can't talk to a wallet directly. Open this page inside your
              wallet app's browser to connect for real.
            </p>

            <div className="flex flex-col gap-2 mb-4">
              {[
                { key: "metamask", label: "Open in MetaMask" },
                { key: "coinbase", label: "Open in Coinbase Wallet" },
                { key: "trust", label: "Open in Trust Wallet" },
              ].map((w) => (
                <button
                  key={w.key}
                  onClick={() => openInWalletBrowser(w.key)}
                  className="beloved-btn flex items-center justify-between px-4 rounded-lg text-sm font-medium active:scale-95 transition-transform"
                  style={{ background: COLORS.panel2solid || COLORS.panel2, border: `1px solid ${COLORS.glow}`, color: COLORS.ink }}
                >
                  {w.label}
                  <ArrowIcon size={14} color={COLORS.blueDeep} />
                </button>
              ))}
            </div>

            <button
              onClick={useDemoIdentity}
              className="beloved-btn w-full rounded-lg text-sm"
              style={{ background: "transparent", border: `1px solid ${COLORS.glow}`, color: COLORS.muted }}
            >
              Skip — use a demo identity instead
            </button>
          </div>
        </div>
      )}

      {/* Gallery */}
      <section className="px-5 md:px-12 pb-24 max-w-5xl mx-auto">
        {!loaded ? (
          <p className="text-center py-10" style={{ color: COLORS.muted }}>
            Loading memories…
          </p>
        ) : memories.length === 0 ? (
          <div className="text-center py-14 md:py-16 rounded-2xl" style={{ background: COLORS.panel, border: `1px solid ${COLORS.glow}` }}>
            <FlameIcon size={28} color={COLORS.blue} />
            <p className="beloved-serif text-xl mt-4 mb-1" style={{ color: COLORS.ink }}>
              No memories yet
            </p>
            <p className="text-sm" style={{ color: COLORS.muted }}>
              {wallet ? "Add your first memory to keep it here." : "Connect your wallet, then add your first memory."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6">
            {memories.map((m) => (
              <div key={m.id} className="rounded-2xl overflow-hidden beloved-frame" style={{ background: COLORS.panel, border: `1px solid ${COLORS.glow}` }}>
                <div
                  className="w-full"
                  style={{ height: 220, backgroundImage: `url(${m.photo})`, backgroundSize: "cover", backgroundPosition: "center" }}
                />
                <div className="p-4">
                  <div className="flex items-center justify-between mb-1 gap-2">
                    <h3 className="beloved-serif text-lg truncate" style={{ color: COLORS.ink }}>
                      {m.name}
                    </h3>
                    <span className="text-[11px] px-2 py-0.5 rounded-full shrink-0" style={{ background: COLORS.blueSoft, color: darkMode ? COLORS.blue : COLORS.blueDeep }}>
                      {m.type === "pet" ? "Pet" : "Person"}
                    </span>
                  </div>
                  <p className="text-xs mb-3" style={{ color: COLORS.muted }}>
                    Photo dated {fmtDate(m.photoDate)}
                    {m.renewCount > 0 && ` · renewed ${m.renewCount} time${m.renewCount === 1 ? "" : "s"}`}
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => triggerRenew(m.id)}
                      className="beloved-btn flex-1 flex items-center justify-center gap-1.5 rounded-lg text-xs font-medium active:scale-95"
                      style={{ background: COLORS.panel2solid || COLORS.panel2, border: `1px solid ${COLORS.glow}`, color: COLORS.ink }}
                    >
                      <FlameIcon size={12} color={COLORS.blue} />
                      Renew Photo
                    </button>
                    <button
                      onClick={() => removeMemory(m.id)}
                      className="beloved-btn px-3 rounded-lg text-xs active:scale-95"
                      style={{ background: "transparent", border: `1px solid ${COLORS.glow}`, color: COLORS.blueDeep }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <input ref={renewInputRef} type="file" accept="image/*" className="hidden" onChange={handleRenewPhoto} />

      {toast && (
        <div
          className="beloved-safe-bottom fixed bottom-4 left-1/2 -translate-x-1/2 px-5 py-2.5 rounded-full text-sm z-40 max-w-[90vw] text-center"
          style={{ background: COLORS.panel, border: `1px solid ${COLORS.glow}`, color: COLORS.ink }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
