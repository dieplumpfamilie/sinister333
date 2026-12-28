"use client";

import { useEffect, useRef, useState } from "react";
import "./knete-extra.css";

type Hammer = { id: string; name: string; bild: string; preis: number; proKlick: number; proSekunde: number };
type Boost = { id: string; name: string; bild: string; preis: number; faktor: number; sekunden: number };
type Config = {
  waehrung: string; hammerBild: string;
  level: { name: string; ab: number; bild: string }[];
  haemmer: Hammer[]; boosts: Boost[];
  musik: string; schlagSound: string;
  huete: { id: string; name: string; bild: string; preis: number }[];
};
type Save = { bp: number; gesamt: number; besitz: Record<string, number>; hut?: string };

const KEY = "knete-save";

type Forum = { user: string[]; texte: string[] };
type Post = { name: string; text: string; ich?: boolean };
const zufall = (l: string[]) => l[Math.floor(Math.random() * l.length)];

export default function KneteGame() {
  const [tab, setTab] = useState<"spiel" | "forum">("spiel");
  const [forum, setForum] = useState<Forum | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [eingabe, setEingabe] = useState("");
  const [lautstaerke, setLautstaerke] = useState(0.5);
  const [sicher, setSicher] = useState(false);
  const [shop, setShop] = useState<{ id: string; name: string; preis: number }[]>([]);
  const chat = useRef<HTMLDivElement>(null);

  const [cfg, setCfg] = useState<Config | null>(null);
  const [save, setSave] = useState<Save>({ bp: 0, gesamt: 0, besitz: {} });
  const [aktiv, setAktiv] = useState<Record<string, number>>({});
  const [now, setNow] = useState(0);
  const [hit, setHit] = useState<{ x: number; y: number; n: number; plus: number } | null>(null);
  const [geladen, setGeladen] = useState(false);
  const [fehler, setFehler] = useState(false);

  const musik = useRef<HTMLAudioElement>(null);
  const [musikAn, setMusikAn] = useState(false);

  useEffect(() => {
    fetch("/knete/config.json", { cache: "no-store" })
      .then((r) => r.json()).then(setCfg).catch(() => setFehler(true));
    fetch("/knete/forum.json", { cache: "no-store" })
      .then((r) => r.json()).then(setForum).catch(() => {});
    fetch("/knete/shop.txt", { cache: "no-store" })
      .then((r) => (r.ok ? r.text() : ""))
      .then((t) => setShop(t.split("\n").map((z) => z.trim()).filter((z) => z && !z.startsWith("#")).map((z) => {
        const [name, preis] = z.split(";").map((x) => x.trim());
        // "10.000" und "10000" gehen beide; ohne Preis: 100
        return { id: "shop:" + name, name, preis: Number(preis?.replace(/\D/g, "")) || 100 };
      })))
      .catch(() => {});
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

  useEffect(() => {
    if (musik.current) musik.current.volume = lautstaerke;
  }, [lautstaerke, cfg]);

  const sende = () => {
    const text = eingabe.trim();
    if (!text || !forum) return;
    setPosts((p) => [...p, { name: "Du", text, ich: true }]);
    setEingabe("");
    // @name: genau diese User antworten, Groß-/Kleinschreibung egal
    const erwaehnt = (text.toLowerCase().match(/@[\p{L}\p{N}_-]+/gu) ?? []).map((m) => m.slice(1));
    const gemeint = forum.user.filter((u) => erwaehnt.includes(u.toLowerCase()));
    (gemeint.length ? gemeint : [zufall(forum.user)]).forEach((name) =>
      setTimeout(() => setPosts((p) => [...p, { name, text: zufall(forum.texte) }]), 700 + Math.random() * 1500)
    );
  };

  const zahl0 = (n: number) => Math.floor(n).toLocaleString("de-DE");
  const kaufeEinmal = (id: string, p: number) =>
    setSave((s) => s.besitz[id] || s.bp < p ? s : { ...s, bp: s.bp - p, besitz: { ...s.besitz, [id]: 1 } });

  const reset = () => {
    setSave({ bp: 0, gesamt: 0, besitz: {} });
    setAktiv({});
    setHit(null);
    setSicher(false);
  };

  useEffect(() => {
    if (!forum) return;
    let t: ReturnType<typeof setTimeout>;
    const plane = () => {
      // 30 %: nach 5-10 Sekunden, sonst nach 30-60 Sekunden
      const [min, max] = Math.random() < 0.3 ? [5, 10] : [30, 60];
      t = setTimeout(() => {
        setPosts((p) => [...p.slice(-99), { name: zufall(forum.user), text: zufall(forum.texte) }]);
        plane();
      }, (min + Math.random() * (max - min)) * 1000);
    };
    plane();
    return () => clearTimeout(t);
  }, [forum]);

  useEffect(() => {
    if (chat.current) chat.current.scrollTop = chat.current.scrollHeight;
  }, [posts, tab]);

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
    <>
      <audio ref={musik} src={cfg.musik} loop onPlay={() => setMusikAn(true)} onPause={() => setMusikAn(false)} />
      <div className="knete-leiste">
        <button aria-pressed={tab === "spiel"} onClick={() => setTab("spiel")}>Spiel</button>
        <button aria-pressed={tab === "forum"} onClick={() => setTab("forum")}>Forum</button>
        <label>
          Lautstärke
          <input type="range" min="0" max="1" step="0.05" value={lautstaerke} onChange={(e) => setLautstaerke(Number(e.target.value))} />
        </label>
        {sicher ? (
          <>
            <button onClick={reset}>Wirklich alles löschen</button>
            <button onClick={() => setSicher(false)}>Abbrechen</button>
          </>
        ) : (
          <button onClick={() => setSicher(true)}>Reset</button>
        )}
      </div>

      {tab === "forum" && (
        <section className="knete-forum">
          <div ref={chat} className="knete-posts" aria-live="polite">
            {posts.map((p, i) => (
              <p key={i} className={p.ich ? "ich" : ""}><b>{p.name}:</b> {p.text}</p>
            ))}
          </div>
          <input
            value={eingabe} maxLength={200} placeholder="Schreib etwas …" aria-label="Nachricht"
            onChange={(e) => setEingabe(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sende()}
          />
          <button onClick={sende}>Senden</button>

          <h3>Krimskrams-Laden ({zahl0(save.bp)} {cfg.waehrung})</h3>
          <div className="knete-shop">
            {shop.map((i) => {
              const gekauft = (save.besitz[i.id] ?? 0) > 0;
              return (
                <button key={i.id} disabled={gekauft || save.bp < i.preis} onClick={() => kaufeEinmal(i.id, i.preis)}>
                  <b>{i.name}</b>
                  <span>{gekauft ? "Gekauft" : `${zahl0(i.preis)} ${cfg.waehrung}`}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <section className="knete" hidden={tab !== "spiel"}>
      <div className="knete-stage">
        <button className="knete-item" onClick={() => (musikAn ? musik.current?.pause() : musik.current?.play())}>
          <span>{musikAn ? "Musik ausschalten" : "Musik einschalten"}</span>
        </button>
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
            new Audio(cfg.schlagSound).play().catch(() => {});
          }}
        >
          <img key={`k${hit?.n}`} className={hit ? "squash" : ""} src={level.bild} alt={level.name} draggable={false} />
          {cfg.huete.filter((h) => h.id === save.hut).map((h) => (
            <img key={h.id} className="knete-hut" src={h.bild} alt={h.name} />
          ))}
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
    </>
  );
}
