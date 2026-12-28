import KneteGame from "@/components/KneteGame";
import SiteNav from "@/components/SiteNav";

export default function KnetePage() {
  return (
    <main className="shell">
      <header className="site-header">
        <h1 className="site-title">BONESHMASH <span>KLICKER</span></h1>
        <SiteNav />
      </header>
      <KneteGame />
    </main>
  );
}
