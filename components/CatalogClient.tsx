"use client";

import React, { useState, useMemo } from "react";
import { supabase } from "../lib/supabase";
import {
  Search, Play, Plus, Check, Lock, Download, Send, X,
  Award, Phone, Mail, MapPin
} from "lucide-react";

export type ProgramRecord = {
  id: string;
  slug: string;
  title_fr: string;
  type: "Film" | "Série" | "Documentaire" | "Animation";
  origin_country: string;
  genre: string;
  theme: string | null;
  release_year: number | null;
  duration_text: string | null;
  episodes_count: number;
  original_language: string | null;
  french_version: string | null;
  director: string | null;
  synopsis_fr: string | null;
  rights_available: string | null;
  awards: string | null;
  license_note: string | null;
  poster_url?: string | null;
  is_new: boolean;
};

export default function CatalogClient({ initialPrograms }: { initialPrograms: ProgramRecord[] }) {
  const [lang, setLang] = useState<"FR" | "EN">("FR");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string>("Tous");
  const [selectedOrigin, setSelectedOrigin] = useState<string>("Toutes");
  const [onlyNew, setOnlyNew] = useState(false);

  const [activeProgram, setActiveProgram] = useState<ProgramRecord | null>(null);
  const [selectionList, setSelectionList] = useState<ProgramRecord[]>([]);
  const [showSelectionDrawer, setShowSelectionDrawer] = useState(false);
  const [showProducerModal, setShowProducerModal] = useState(false);

  const [proVideos, setProVideos] = useState<any[]>([]);
  const [activeVideoUrl, setActiveVideoUrl] = useState<string | null>(null);
  const [videoLoading, setVideoLoading] = useState(false);

  async function openProgramSheet(program: ProgramRecord) {
    setActiveProgram(program);
    setProVideos([]);
    setActiveVideoUrl(null);
    setVideoLoading(true);

    const { data } = await supabase
      .from("program_videos")
      .select("*")
      .eq("program_id", program.id)
      .order("display_order", { ascending: true });

    if (data && data.length > 0) {
      setProVideos(data);
    }
    setVideoLoading(false);
  }

  async function launchSecurePlayer(video: any) {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await supabase.from("screening_logs").insert({ user_id: user.id, program_id: video.program_id });
    }

        if (video.source_type === "vimeo") {
      const h = video.vimeo_hash ? `?h=${video.vimeo_hash}&dnt=1` : "?dnt=1";
      setActiveVideoUrl(["https://", "player.vimeo", ".com/video/", video.video_external_id, h].join(""));
    } else if (video.source_type === "gdrive") {
      setActiveVideoUrl(["https://", "drive.google", ".com/file/d/", video.video_external_id, "/preview"].join(""));
    } else if (video.source_type === "youtube") {
      setActiveVideoUrl(["https://", "www.youtube-nocookie", ".com/embed/", video.video_external_id].join(""));
    }
  }

  const origins = useMemo(() => {
    const set = new Set(initialPrograms.map((p) => p.origin_country).filter(Boolean));
    return ["Toutes", ...Array.from(set).sort()];
  }, [initialPrograms]);

  const filteredPrograms = useMemo(() => {
    return initialPrograms.filter((item) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        item.title_fr.toLowerCase().includes(q) ||
        (item.synopsis_fr && item.synopsis_fr.toLowerCase().includes(q)) ||
        (item.director && item.director.toLowerCase().includes(q)) ||
        item.origin_country.toLowerCase().includes(q);
      const matchesType = selectedType === "Tous" || item.type === selectedType;
      const matchesOrigin = selectedOrigin === "Toutes" || item.origin_country === selectedOrigin;
      const matchesNew = !onlyNew || item.is_new;
      return matchesSearch && matchesType && matchesOrigin && matchesNew;
    });
  }, [initialPrograms, searchQuery, selectedType, selectedOrigin, onlyNew]);

  const toggleSelection = (program: ProgramRecord) => {
    setSelectionList((prev) =>
      prev.some((p) => p.id === program.id)
        ? prev.filter((p) => p.id !== program.id)
        : [...prev, program]
    );
  };

  const exportSelectionCSV = () => {
    const headers = ["Titre;Type;Origine;Annee;Duree;Version_FR;Droits"];
    const rows = selectionList.map(
      (p) =>
        `"${p.title_fr}";"${p.type}";"${p.origin_country}";"${p.release_year || ""}";"${p.duration_text || ""}";"${p.french_version || ""}";"${p.rights_available || ""}"`
    );
    const blob = new Blob(["\uFEFF" + [headers, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "Selection_GEOVINCE_LIFE_CO.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 font-sans">
      <header className="sticky top-0 z-40 bg-[#09090B]/95 backdrop-blur-md border-b border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-rose-600 flex items-center justify-center font-black text-xl text-white">GV</div>
            <div>
              <span className="font-bold tracking-wide text-white block leading-none">GEOVINCE LIFE CO.</span>
              <span className="text-[11px] text-rose-400 uppercase tracking-widest">GeoVince Distribution</span>
            </div>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-300">
            <a href="#catalogue" className="hover:text-rose-400 transition">Catalogue</a>
            <button onClick={() => setShowProducerModal(true)} className="hover:text-rose-400 transition">
              {lang === "FR" ? "Producteurs : Confiez-nous vos œuvres" : "Producers: Submit content"}
            </button>
            <a href="#apropos" className="hover:text-rose-400 transition">{lang === "FR" ? "Qui sommes-nous" : "About us"}</a>
          </nav>
          <div className="flex items-center gap-2.5">
            <button onClick={() => setLang(lang === "FR" ? "EN" : "FR")} className="px-2.5 py-1 text-xs font-semibold rounded border border-zinc-700 hover:border-rose-500 text-zinc-300">
              {lang === "FR" ? "EN" : "FR"}
            </button>
            <button onClick={() => setShowSelectionDrawer(true)} className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white flex items-center gap-1.5">
              <span>{lang === "FR" ? "Ma sélection" : "My list"}</span>
              {selectionList.length > 0 && <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-rose-600 text-white">{selectionList.length}</span>}
            </button>
            <a href="/espace-pro" className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-500 text-white flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" />
              <span>Espace Pro</span>
            </a>
          </div>
        </div>
      </header>

      <section className="border-b border-zinc-800/80 bg-gradient-to-b from-rose-950/20 via-[#09090B] to-[#09090B] py-14 sm:py-20 px-4">
        <div className="max-w-5xl mx-auto text-center">
          <span className="inline-block px-3 py-1 mb-4 text-xs font-semibold tracking-wider uppercase rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20">
            Abidjan · Afrique · International · MIPCOM · FESPACO · DISCOP
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white mb-5 leading-tight">
            {lang === "FR" ? "La vitrine du cinéma africain et des meilleurs programmes internationaux." : "The showcase for African cinema and top international content."}
          </h1>
          <p className="text-zinc-400 max-w-2xl mx-auto text-base sm:text-lg mb-8">
            Plus de 500 heures de films, séries et documentaires disponibles en VF et VOST pour chaînes TV, plateformes VOD/SVOD et chaînes FAST.
          </p>
          <div className="max-w-2xl mx-auto relative flex items-center">
            <Search className="w-5 h-5 text-zinc-400 absolute left-4" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher un titre, un pays (Côte d'Ivoire, Nollywood, Corée...), un réalisateur..."
              className="w-full pl-12 pr-4 py-3.5 rounded-xl bg-zinc-900 border border-zinc-700 focus:border-rose-500 focus:outline-none text-sm text-white placeholder-zinc-500"
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-3xl mx-auto mt-10 pt-8 border-t border-zinc-800/80">
            <div><div className="text-2xl font-bold text-white">500+</div><div className="text-xs text-zinc-400 uppercase">Heures de programmes</div></div>
            <div><div className="text-2xl font-bold text-rose-500">{initialPrograms.length}</div><div className="text-xs text-zinc-400 uppercase">Titres en ligne</div></div>
            <div><div className="text-2xl font-bold text-white">{Math.max(0, origins.length - 1)}</div><div className="text-xs text-zinc-400 uppercase">Pays & Origines</div></div>
            <div><div className="text-2xl font-bold text-rose-500">TV · VOD · FAST</div><div className="text-xs text-zinc-400 uppercase">Droits disponibles</div></div>
          </div>
        </div>
      </section>

      <main id="catalogue" className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold text-white">Catalogue des programmes</h2>
            <p className="text-sm text-zinc-400">{filteredPrograms.length} programme(s) trouvé(s)</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {["Tous", "Film", "Série", "Documentaire", "Animation"].map((type) => (
              <button key={type} onClick={() => setSelectedType(type)} className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition ${selectedType === type ? "bg-rose-600 text-white" : "bg-zinc-900 text-zinc-300 border border-zinc-800 hover:border-zinc-700"}`}>
                {type}
              </button>
            ))}
            <select value={selectedOrigin} onChange={(e) => setSelectedOrigin(e.target.value)} className="px-3 py-1.5 rounded-lg text-xs bg-zinc-900 border border-zinc-800 text-zinc-200 focus:border-rose-500 focus:outline-none">
              {origins.map((orig) => (
                <option key={orig} value={orig}>{orig === "Toutes" ? "Toutes origines" : orig}</option>
              ))}
            </select>
            <button onClick={() => setOnlyNew(!onlyNew)} className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${onlyNew ? "bg-rose-500/20 border-rose-500 text-rose-300" : "bg-zinc-900 border-zinc-800 text-zinc-400"}`}>
              ✦ Nouveautés
            </button>
          </div>
        </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
          {filteredPrograms.map((program) => {
            const isSelected = selectionList.some((p) => p.id === program.id);
            return (
              <div key={program.id} className="group bg-[#111116] border border-white/5 hover:border-rose-500/40 rounded-2xl overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-rose-950/20">
                <div onClick={() => openProgramSheet(program)} className="relative aspect-[2/3] bg-gradient-to-b from-rose-950/60 via-[#15151C] to-[#09090D] p-3.5 flex flex-col justify-between cursor-pointer overflow-hidden">
                  {program.poster_url && (
                    <img src={program.poster_url} alt={program.title_fr} className="absolute inset-0 w-full h-full object-cover opacity-75 group-hover:scale-105 transition duration-500" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#09090D] via-black/30 to-black/40" />
                  <div className="relative z-10 flex items-center justify-between gap-1.5">
                    <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded-md bg-black/70 backdrop-blur-md text-zinc-200 border border-white/10">
                      {program.type}
                    </span>
                    {program.is_new && (
                      <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-md bg-rose-600 text-white shadow-md">
                        Nouveau
                      </span>
                    )}
                  </div>
                  <div className="relative z-10 my-auto text-center px-1">
                    {!program.poster_url && (
                      <>
                        <div className="text-[10px] uppercase tracking-[0.2em] text-rose-400/90 font-semibold mb-1.5 line-clamp-1">
                          {program.genre}
                        </div>
                        <div className="font-display text-sm sm:text-base font-extrabold text-white uppercase leading-snug line-clamp-3">
                          {program.title_fr}
                        </div>
                      </>
                    )}
                    <div className="w-10 h-10 rounded-full bg-rose-600/90 group-hover:bg-rose-500 text-white flex items-center justify-center mx-auto mt-3 opacity-90 group-hover:opacity-100 group-hover:scale-110 transition shadow-lg">
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    </div>
                  </div>
                  <div className="relative z-10 flex items-center justify-between text-[10px] text-zinc-300 bg-black/65 backdrop-blur-md px-2 py-1 rounded-md border border-white/5">
                    <span className="truncate">{program.origin_country}</span>
                    <span className="font-semibold text-rose-300 shrink-0 ml-1.5">{program.french_version || "VF"}</span>
                  </div>
                </div>
                <div className="p-3.5 flex-1 flex flex-col justify-between bg-[#111116]">
                  <div>
                    <h3 onClick={() => openProgramSheet(program)} className="font-display font-bold text-xs sm:text-sm text-white group-hover:text-rose-400 transition cursor-pointer line-clamp-1 mb-1">
                      {program.title_fr}
                    </h3>
                    <div className="text-[11px] text-zinc-400 line-clamp-1">
                      {program.duration_text || program.genre} {program.release_year ? `· ${program.release_year}` : ""}
                    </div>
                  </div>
                  <div className="pt-3 mt-3 border-t border-white/5 flex items-center justify-between gap-2">
                    <button onClick={() => openProgramSheet(program)} className="text-[11px] font-semibold text-zinc-300 hover:text-rose-400 transition">
                      Fiche →
                    </button>
                    <button onClick={() => toggleSelection(program)} className={`px-2 py-1 rounded-md text-[11px] font-medium flex items-center gap-1 transition ${isSelected ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30" : "bg-white/5 hover:bg-white/10 text-zinc-300"}`}>
                      {isSelected ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                      <span>{isSelected ? "Ajouté" : "Sélection"}</span>
                    </button>
                  </div>
               </div>
              </div>
          );
        })}
        </div>
      </main>
            <section className="border-t border-white/5 bg-[#0A0A0E] py-16 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto space-y-12">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-rose-400 mb-1">Réseau de diffusion</div>
            <h2 className="font-display text-2xl font-bold text-white mb-6">Diffuseurs & Plateformes Partenaires</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
              {[
                { name: "RTI", tag: "Côte d'Ivoire", file: "rti.png", color: "from-orange-500/20 to-emerald-500/20" },
                { name: "NCI", tag: "Télévision", file: "nci.png", color: "from-rose-500/20 to-purple-500/20" },
                { name: "LIFE TV", tag: "Côte d'Ivoire", file: "lifetv.png", color: "from-amber-500/20 to-rose-500/20" },
                { name: "C3", tag: "Chaîne TV", file: "c3.png", color: "from-blue-500/20 to-cyan-500/20" },
                { name: "STARTIMES", tag: "Bouquet TV", file: "startimes.png", color: "from-orange-500/20 to-red-500/20" },
                { name: "SONATEL", tag: "Télécom / VOD", file: "sonatel.png", color: "from-orange-500/20 to-amber-500/20" },
                { name: "DIGITAL VIRGO", tag: "Mobile & VOD", file: "digitalvirgo.png", color: "from-indigo-500/20 to-blue-500/20" },
                { name: "SAVANNAH TV", tag: "Afrique", file: "savannahtv.png", color: "from-emerald-500/20 to-teal-500/20" },
                { name: "MAÏSHA TV", tag: "Afrique", file: "maishatv.png", color: "from-rose-500/20 to-pink-500/20" },
                { name: "ALSHANA CI", tag: "Distribution", file: "alshana.png", color: "from-violet-500/20 to-fuchsia-500/20" },
                { name: "GCTV", tag: "Télévision", file: "gctv.png", color: "from-cyan-500/20 to-blue-500/20" },
                { name: "SOURCE AFRICA TV", tag: "Chaîne TV", file: "sourceafrica.png", color: "from-amber-500/20 to-orange-500/20" },
              ].map((partner) => (
                <div key={partner.name} className="group bg-[#121218] border border-white/5 hover:border-rose-500/40 rounded-xl p-4 flex flex-col items-center justify-center text-center transition hover:-translate-y-0.5">
                  <div className={`w-full h-14 rounded-lg bg-gradient-to-br ${partner.color} flex items-center justify-center mb-2.5 px-2 overflow-hidden relative`}>
                    <img
                      src={`/logos/${partner.file}`}
                      alt={partner.name}
                      onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
                      className="max-h-10 max-w-full object-contain relative z-10"
                    />
                    <span className="font-display font-black text-xs tracking-wider text-white/90 uppercase">
                      {partner.name}
                    </span>
                  </div>
                  <span className="text-[10px] text-zinc-400 uppercase tracking-wider">{partner.tag}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-4 border-t border-white/5">
            <div>
              <h3 className="font-display text-base font-bold text-white mb-4">Producteurs & Studios Fournisseurs</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  { name: "Waves Film Production", file: "waves.png" },
                  { name: "Caracol Televisión", file: "caracol.png" },
                  { name: "Televisa Internacional", file: "televisa.png" },
                  { name: "Prime Entertainment", file: "prime.png" },
                  { name: "Pyramide Distribution", file: "pyramide.png" },
                  { name: "CINAF", file: "cinaf.png" },
                  { name: "Dobox", file: "dobox.png" },
                  { name: "Montparnasse TV", file: "montparnasse.png" },
                  { name: "Yobo Studios", file: "yobo.png" },
                ].map((s) => (
                  <div key={s.name} className="bg-[#121218] border border-white/5 rounded-xl p-3 flex items-center justify-center text-center h-16 relative overflow-hidden">
                    <img
                      src={`/logos/${s.file}`}
                      alt={s.name}
                      onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
                      className="max-h-10 max-w-full object-contain relative z-10"
                    />
                    <span className="font-display font-bold text-[11px] text-zinc-200">{s.name}</span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-display text-base font-bold text-white mb-4">Marchés & Festivals Internationaux</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  { name: "MIPCOM Cannes", file: "mipcom.png" },
                  { name: "FESPACO", file: "fespaco.png" },
                  { name: "DISCOP Africa", file: "discop.png" },
                  { name: "MIP Africa", file: "mipafrica.png" },
                  { name: "NISA", file: "nisa.png" },
                  { name: "Clap Ivoire", file: "clapivoire.png" },
                  { name: "FESTILAG", file: "festilag.png" },
                  { name: "Monts Kabyè", file: "kabye.png" },
                ].map((f) => (
                  <div key={f.name} className="bg-rose-950/15 border border-rose-500/20 rounded-xl p-3 flex items-center justify-center text-center h-16 relative overflow-hidden">
                    <img
                      src={`/logos/${f.file}`}
                      alt={f.name}
                      onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
                      className="max-h-10 max-w-full object-contain relative z-10"
                    />
                    <span className="font-display font-bold text-[11px] text-rose-200">{f.name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer id="apropos" className="bg-[#111115] border-t border-zinc-800 py-12 px-4 sm:px-6 mt-12">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 text-sm">
          <div>
            <div className="font-bold text-white text-base mb-3">GEOVINCE LIFE CO.</div>
                        <p className="text-zinc-400 text-xs leading-relaxed mb-4">Fondée en 2019 à Abidjan par Geoffroy Boutchoue et Vincent Koffi, GEOVINCE LIFE CO. accompagne les diffuseurs TV, plateformes VOD et producteurs.</p>
          </div>
          <div>
            <div className="font-bold text-white text-base mb-3">Contacts Officiels</div>
            <ul className="space-y-2 text-xs text-zinc-400">
              <li className="flex items-center gap-2"><MapPin className="w-4 h-4 text-rose-500" /> Abidjan, Côte d'Ivoire · 21 BP 572 Abidjan 21</li>
              <li className="flex items-center gap-2"><Mail className="w-4 h-4 text-rose-500" /> geovincedistribution@gmail.com</li>
                         <li className="flex items-center gap-2"><Phone className="w-4 h-4 text-rose-500" /> +225 27 23 25 50 95 / +225 01 51 59 31 23 / +225 07 08 84 59 59</li>
            </ul>
          </div>
        </div>
          <div>
            <div className="font-bold text-white text-base mb-3">Mentions Légales & Droits</div>
            <ul className="space-y-2 text-xs text-zinc-400">
              <li><strong className="text-zinc-200">Raison sociale :</strong> GEOVINCE LIFE CO. (GeoVince Distribution)</li>
              <li><strong className="text-zinc-200">Siège :</strong> Abidjan, Côte d'Ivoire — 21 BP 572 Abidjan 21</li>
              <li><strong className="text-zinc-200">Protection des œuvres :</strong> Extraits et screeners réservés strictement aux acheteurs professionnels accrédités (TV, VOD/SVOD, FAST). Toute reproduction ou diffusion sans contrat de licence est interdite.</li>
            </ul>
          </div>
      </footer>

      {activeProgram && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="bg-[#141418] border border-zinc-700 rounded-2xl max-w-3xl w-full p-6 space-y-4">
            <div className="flex justify-between items-center border-b border-zinc-800 pb-3">
              <span className="text-xs font-bold text-rose-400">{activeProgram.type} · {activeProgram.origin_country}</span>
              <button onClick={() => setActiveProgram(null)}><X className="w-5 h-5 text-zinc-400" /></button>
            </div>
            <div className="bg-black rounded-xl border border-zinc-800 aspect-video flex flex-col items-center justify-center overflow-hidden">
              {videoLoading ? <p className="text-xs text-zinc-400">Vérification accès...</p> : activeVideoUrl ? (
                <iframe src={activeVideoUrl} className="w-full h-full border-0" allow="autoplay; fullscreen" allowFullScreen />
              ) : proVideos.length > 0 ? (
                <button onClick={() => launchSecurePlayer(proVideos[0])} className="px-5 py-3 rounded-xl bg-rose-600 text-white text-xs font-bold flex items-center gap-2">
                  <Play className="w-4 h-4 fill-current" /> Lire le screener ({proVideos[0].label})
                </button>
              ) : (
                              <div className="p-5 text-center space-y-3">
                <Lock className="w-8 h-8 text-rose-500 mx-auto" />
                <p className="text-xs text-zinc-200 font-medium">
                  Screener complet réservé aux acheteurs accrédités ou disponible sur demande.
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  <a
                    href={`mailto:geovincedistribution@https://gmail.com{encodeURIComponent(activeProgram.title_fr)}`}
                    className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white"
                  >
                    Demander le screener
                  </a>
                  <a
                    href="https://wa.me"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
                  >
                    WhatsApp Pro
                  </a>
                  <a
                    href="/espace-pro"
                    className="px-3.5 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-200"
                  >
                    Connexion Espace Pro
                  </a>
                </div>
              </div>

              )}
            </div>
            <h3 className="text-xl font-bold text-white">{activeProgram.title_fr}</h3>
            <p className="text-xs text-zinc-300">{activeProgram.synopsis_fr}</p>
            <div className="text-xs text-rose-400 font-semibold">Droits : {activeProgram.rights_available}</div>
          </div>
        </div>
      )}

      {showSelectionDrawer && (
        <div className="fixed inset-0 z-50 bg-black/80 flex justify-end">
          <div className="bg-[#141418] border-l border-zinc-800 w-full max-w-md p-6 flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center pb-4 border-b border-zinc-800">
                <h3 className="font-bold text-white">Ma sélection ({selectionList.length})</h3>
                <button onClick={() => setShowSelectionDrawer(false)}><X className="w-5 h-5 text-zinc-400" /></button>
              </div>
              <ul className="divide-y divide-zinc-800 mt-4">
                {selectionList.map((item) => (
                  <li key={item.id} className="py-2 flex justify-between text-xs">
                    <span>{item.title_fr}</span>
                    <button onClick={() => toggleSelection(item)} className="text-rose-400">Retirer</button>
                  </li>
                ))}
              </ul>
            </div>
            {selectionList.length > 0 && (
              <button onClick={exportSelectionCSV} className="w-full py-2.5 rounded-lg bg-rose-600 text-xs font-semibold text-white">
                Exporter en Excel / CSV
              </button>
            )}
          </div>
        </div>
      )}

      {showProducerModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#141418] border border-zinc-700 rounded-2xl max-w-md w-full p-6 space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-white">Proposer un programme</h3>
              <button onClick={() => setShowProducerModal(false)}><X className="w-5 h-5 text-zinc-400" /></button>
            </div>
            <p className="text-xs text-zinc-400">Contact acquisitions : geovincedistribution@gmail.com</p>
            <button onClick={() => setShowProducerModal(false)} className="w-full py-2 rounded-lg bg-rose-600 text-xs font-semibold text-white">Fermer</button>
          </div>
        </div>
      )}
    </div>
  );
}

