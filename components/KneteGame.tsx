"use client";

<<<<<<< HEAD
import { useEffect, useRef, useState } from "react";
=======
import { useEffect, useState } from "react";
>>>>>>> fa5a0f9b42c29016373d34a765950ea285ba74ee

type Hammer = { id: string; name: string; bild: string; preis: number; proKlick: number; proSekunde: number };
type Boost = { id: string; name: string; bild: string; preis: number; faktor: number; sekunden: number };
type Config = {
  waehrung: string; hammerBild: string;
  level: { name: string; ab: number; bild: string }[];
  haemmer: Hammer[]; boosts: Boost[];
<<<<<<< HEAD
  musik: string; schlagSound: string;
  huete: { id: string; name: string; bild: string; preis: number }[];
};
type Save = { bp: number; gesamt: number; besitz: Record<string, number>; hut?: string };
=======
};
type Save = { bp: number; gesamt: number; besitz: Record<string, number> };
>>>>>>> fa5a0f9b42c29016373d34a765950ea285ba74ee

const KEY = "knete-save";

export default function KneteGame() {
  const [cfg, setCfg] = useState<Config | null>(null);
  const [save, setSave] = useState<Save>({ bp: 0, gesamt: 0, besitz: {} });
  const [aktiv, setAktiv] = useState<Record<string, number>>({});
  const [now, setNow] = useState(0);
  const [hit, setHit] = useState<{ x: number; y: number; n: number; plus: number } | null>(null);
  const [geladen, setGeladen] = useState(false);
  const [fehler, setFehler] = useState(false);

<<<<<<< HEAD
  const musik = useRef<HTMLAudioElement>(null);
  const [musikAn, setMusikAn] = useState(false);

=======
>>>>>>> fa5a0f9b42c29016373d34a765950ea285ba74ee
  useEffect(() => {
    fetch("/knete/config.json", { cache: "no-store" })
      .then((r) => r.json()).then(setCfg).catch(() => setFehler(true));
    try {
      const s = localStorage.getItem(KEY);
      if (s) setSave(JSON.parse(s));
    } catch {}
    setGeladen(true);
  }, []);

  useEffect(() => {
    if (!geladen) return;
    try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {}
  }, [save, geladen]);

  const faktor = cfg?.boosts.reduce((f, b) => ((aktiv[b.id] ?? 0) > now ? f * b.faktor : f), 1) ?? 1;
  const summe = (k: "proKlick" | "proSekunde") =>
    cfg?.haemmer.reduce((s, h) => s + h[k] * (save.besitz[h.id] ?? 0), 0) ?? 0;
  const proKlick = (1 + summe("proKlick")) * faktor;
  const proSek = summe("proSekunde") * faktor;

  const verdiene = (n: number) => setSave((s) => ({ ...s, bp: s.bp + n, gesamt: s.gesamt + n }));

  useEffect(() => {
    const t = setInterval(() => {
      setNow(Date.now());
      if (proSek) verdiene(proSek / 5);
    }, 200);
    return () => clearInterval(t);
  }, [proSek]);

  if (fehler) return <p>Prüfe die Datei public/knete/config.json.</p>;
  if (!cfg) return <p>Lädt …</p>;

  const index = cfg.level.reduce((a, l, i) => (save.gesamt >= l.ab ? i : a), 0);
  const level = cfg.level[index];
  const next = cfg.level[index + 1];
  const zahl = (n: number) => Math.floor(n).toLocaleString("de-DE");
  const preis = (h: Hammer) => Math.ceil(h.preis * 1.15 ** (save.besitz[h.id] ?? 0));

  const kaufe = (id: string, p: number) =>
    setSave((s) => s.bp < p ? s : { ...s, bp: s.bp - p, besitz: { ...s.besitz, [id]: (s.besitz[id] ?? 0) + 1 } });

  return (
    <section className="knete">
      <div className="knete-stage">
<<<<<<< HEAD
        <audio ref={musik} src={cfg.musik} loop onPlay={() => setMusikAn(true)} onPause={() => setMusikAn(false)} />
        <button className="knete-item" onClick={() => (musikAn ? musik.current?.pause() : musik.current?.play())}>
          <span>{musikAn ? "Musik ausschalten" : "Musik einschalten"}</span>
        </button>
=======
>>>>>>> fa5a0f9b42c29016373d34a765950ea285ba74ee
        <h2>{zahl(save.bp)} {cfg.waehrung}</h2>
        <p>Level {index + 1}: {level.name} ({zahl(proKlick)} pro Schlag, {zahl(proSek)} pro Sekunde)</p>
        <progress value={next ? save.gesamt - level.ab : 1} max={next ? next.ab - level.ab : 1} />
        <button
          className="knete-kopf"
          aria-label="Auf den Knetkopf hauen"
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const tastatur = e.detail === 0;
            setHit({
              x: tastatur ? r.width / 2 : e.clientX - r.left,
              y: tastatur ? r.height / 2 : e.clientY - r.top,
              n: (hit?.n ?? 0) + 1, plus: proKlick,
            });
            verdiene(proKlick);
<<<<<<< HEAD
            new Audio(cfg.schlagSound).play().catch(() => {});
          }}
        >
          <img key={`k${hit?.n}`} className={hit ? "squash" : ""} src={level.bild} alt={level.name} draggable={false} />
          {cfg.huete.filter((h) => h.id === save.hut).map((h) => (
            <img key={h.id} className="knete-hut" src={h.bild} alt={h.name} />
          ))}
=======
          }}
        >
          <img key={`k${hit?.n}`} className={hit ? "squash" : ""} src={level.bild} alt={level.name} draggable={false} />
>>>>>>> fa5a0f9b42c29016373d34a765950ea285ba74ee
          {hit && (
            <span key={hit.n} style={{ left: hit.x, top: hit.y }} className="knete-hit">
              <img src={cfg.hammerBild} alt="" />
              <b>+{zahl(hit.plus)}</b>
            </span>
          )}
        </button>
      </div>

      <div>
        <h3>Hämmer</h3>
        {cfg.haemmer.map((h) => (
          <button key={h.id} className="knete-item" disabled={save.bp < preis(h)} onClick={() => kaufe(h.id, preis(h))}>
            <img src={h.bild} alt="" />
            <span>{h.name} (×{save.besitz[h.id] ?? 0})</span>
            <span>{zahl(preis(h))} {cfg.waehrung}</span>
          </button>
        ))}
<<<<<<< HEAD
        <h3>Hüte</h3>
        {cfg.huete.map((h) => {
          const gekauft = (save.besitz[h.id] ?? 0) > 0;
          return (
            <button
              key={h.id} className="knete-item" disabled={!gekauft && save.bp < h.preis}
              onClick={() => setSave((s) => {
                if (s.besitz[h.id]) return { ...s, hut: s.hut === h.id ? undefined : h.id };
                if (s.bp < h.preis) return s;
                return { ...s, bp: s.bp - h.preis, hut: h.id, besitz: { ...s.besitz, [h.id]: 1 } };
              })}
            >
              <img src={h.bild} alt="" />
              <span>{h.name}</span>
              <span>{!gekauft ? `${zahl(h.preis)} ${cfg.waehrung}` : save.hut === h.id ? "Absetzen" : "Aufsetzen"}</span>
            </button>
          );
        })}
=======
>>>>>>> fa5a0f9b42c29016373d34a765950ea285ba74ee
        <h3>Cremes und Pillen</h3>
        {cfg.boosts.map((b) => {
          const rest = Math.ceil(((aktiv[b.id] ?? 0) - now) / 1000);
          return (
            <button
              key={b.id} className="knete-item" disabled={rest > 0 || save.bp < b.preis}
              onClick={() => {
                setSave((s) => ({ ...s, bp: s.bp - b.preis }));
                setNow(Date.now());
                setAktiv((a) => ({ ...a, [b.id]: Date.now() + b.sekunden * 1000 }));
              }}
            >
              <img src={b.bild} alt="" />
              <span>{b.name} (×{b.faktor}, {b.sekunden}s)</span>
              <span>{rest > 0 ? `aktiv: ${rest}s` : `${zahl(b.preis)} ${cfg.waehrung}`}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
