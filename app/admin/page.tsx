"use client";

import React, { useState, useEffect } from "react";
import { supabase } from "../../lib/supabase";
import * as XLSX from "xlsx";
import {
  ShieldCheck, Users, Film, Upload, Download, Plus, CheckCircle,
  XCircle, AlertTriangle, ArrowLeft, Video
} from "lucide-react";

export default function AdminDashboard() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [activeTab, setActiveTab] = useState<"programmes" | "acheteurs" | "import">("programmes");

  const [programs, setPrograms] = useState<any[]>([]);
  const [buyers, setBuyers] = useState<any[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Formulaire ajout programme
  const [titleFr, setTitleFr] = useState("");
  const [type, setType] = useState("Film");
  const [originCountry, setOriginCountry] = useState("Côte d'Ivoire");
  const [genre, setGenre] = useState("Drame");
  const [releaseYear, setReleaseYear] = useState("2026");
  const [durationText, setDurationText] = useState("90 min");
  const [frenchVersion, setFrenchVersion] = useState("VF");
  const [director, setDirector] = useState("");
  const [synopsisFr, setSynopsisFr] = useState("");
  const [rightsAvailable, setRightsAvailable] = useState("TV · VOD · FAST");
  const [rawVideoUrl, setRawVideoUrl] = useState("");
  const [isNew, setIsNew] = useState(true);

  useEffect(() => {
    verifyAdmin();
  }, []);

  async function verifyAdmin() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setIsAdmin(false);
      return;
    }
    const { data } = await supabase.from("pro_users").select("role").eq("id", user.id).single();
    if (data?.role === "admin") {
      setIsAdmin(true);
      loadData();
    } else {
      setIsAdmin(false);
    }
  }

  async function loadData() {
    const { data: progs } = await supabase.from("programs").select("*").order("created_at", { ascending: false });
    if (progs) setPrograms(progs);

    const { data: usersList } = await supabase.from("pro_users").select("*").order("created_at", { ascending: false });
    if (usersList) setBuyers(usersList);
  }

  // Détection automatique Vimeo / Drive (Point 3.5.2)
  function extractVideoInfo(url: string) {
    const vimeoMatch = url.match(/vimeo(?:pro)?\.com\/(?:.*\/)?(\d+)(?:\/([a-zA-Z0-9]+))?/);
    if (vimeoMatch) {
      return {
        source_type: "vimeo",
        video_external_id: vimeoMatch[1],
        vimeo_hash: vimeoMatch[2] || (url.match(/[?&]h=([a-zA-Z0-9]+)/)?.[1] || null),
      };
    }
    const driveMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (driveMatch) {
      return { source_type: "gdrive", video_external_id: driveMatch[1], vimeo_hash: null };
    }
    return null;
  }

  async function handleAddProgram(e: React.FormEvent) {
    e.preventDefault();
    const slug = titleFr.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString().slice(-4);
    const { data: inserted, error } = await supabase.from("programs").insert({
      slug,
      title_fr: titleFr,
      type,
      origin_country: originCountry,
      genre,
      release_year: Number(releaseYear) || null,
      duration_text: durationText,
      french_version: frenchVersion,
      director,
      synopsis_fr: synopsisFr,
      rights_available: rightsAvailable,
      is_new: isNew,
      status: "published",
    }).select().single();

    if (error) {
      setStatusMsg("Erreur : " + error.message);
      return;
    }

    if (inserted && rawVideoUrl.trim()) {
      const parsed = extractVideoInfo(rawVideoUrl.trim());
      if (parsed) {
        await supabase.from("program_videos").insert({
          program_id: inserted.id,
          label: "Screener (" + frenchVersion + ")",
          ...parsed,
          access_level: "pro_account",
        });
      }
    }

    setTitleFr("");
    setDirector("");
    setSynopsisFr("");
    setRawVideoUrl("");
    setStatusMsg("Programme publié avec succès !");
    loadData();
  }
  async function updateBuyerStatus(userId: string, newStatus: "approved" | "suspended") {
    await supabase.from("pro_users").update({ account_status: newStatus }).eq("id", userId);
    setStatusMsg(`Statut acheteur mis à jour : ${newStatus}`);
    loadData();
  }

  async function handleExcelImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows: any[] = XLSX.utils.sheet_to_json(sheet);

    let count = 0;
    for (const row of rows) {
      const title = row.Titre || row.title_fr || row.Programme;
      if (!title) continue;
      const slug = String(title).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-") + "-" + Math.floor(Math.random() * 9999);

      const { data: prog } = await supabase.from("programs").insert({
        slug,
        title_fr: String(title),
        type: row.Type || "Film",
        origin_country: row.Origine || row.Pays || "International",
        genre: row.Genre || "Drame",
        release_year: Number(row.Annee || row.Année) || null,
        duration_text: String(row.Duree || row.Durée || ""),
        french_version: row.Version || "VF",
        director: row.Realisateur || row.Réalisateur || "",
        synopsis_fr: row.Synopsis || "",
        rights_available: row.Droits || "TV · VOD",
        status: "published",
      }).select().single();

      const link = row.Lien || row.Video || row.Vimeo || row.Drive;
      if (prog && link) {
        const parsed = extractVideoInfo(String(link));
        if (parsed) {
          await supabase.from("program_videos").insert({
            program_id: prog.id,
            label: "Screener Import",
            ...parsed,
            access_level: "pro_account",
          });
        }
      }
      count++;
    }
    setStatusMsg(`${count} programme(s) importé(s) depuis votre fichier Excel/CSV !`);
    loadData();
  }

  function exportFullCatalog() {
    const worksheet = XLSX.utils.json_to_sheet(programs);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Catalogue GEOVINCE");
    XLSX.writeFile(workbook, "Catalogue_Complet_GEOVINCE_LIFE_CO.xlsx");
  }

  if (isAdmin === null) {
    return <div className="min-h-screen bg-[#09090B] text-white p-10">Vérification des droits administrateur...</div>;
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#09090B] text-white flex items-center justify-center p-4">
        <div className="bg-[#141418] border border-zinc-800 rounded-2xl max-w-md p-6 text-center space-y-4">
          <ShieldCheck className="w-10 h-10 text-rose-500 mx-auto" />
          <h1 className="text-lg font-bold">Accès Back-Office Réservé</h1>
          <p className="text-xs text-zinc-400">
            Connectez-vous d'abord sur <strong>/espace-pro</strong> avec votre compte administrateur GEOVINCE LIFE CO.
          </p>
          <a href="/espace-pro" className="inline-block px-4 py-2 rounded-lg bg-rose-600 text-xs font-semibold">
            Aller à la connexion Pro
          </a>
        </div>
      </div>
    );
  }

  const incompleteCount = programs.filter((p) => !p.synopsis_fr || !p.director).length;

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 p-4 sm:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-4">
          <div>
            <a href="/" className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-rose-400 mb-1">
              <ArrowLeft className="w-3.5 h-3.5" /> Retour au site public
            </a>
            <h1 className="text-2xl font-bold text-white">Back-Office GEOVINCE LIFE CO.</h1>
          </div>
          <button onClick={exportFullCatalog} className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold flex items-center gap-2">
            <Download className="w-4 h-4" /> Exporter le catalogue (.xlsx)
          </button>
        </div>

        {statusMsg && (
          <div className="p-3 rounded-lg bg-emerald-950/50 border border-emerald-500/40 text-xs text-emerald-300 flex justify-between">
            <span>{statusMsg}</span>
            <button onClick={() => setStatusMsg(null)}>✕</button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-[#141418] border border-zinc-800 p-4 rounded-xl">
            <div className="text-xs text-zinc-400">Programmes en ligne</div>
            <div className="text-2xl font-bold text-white mt-1">{programs.length}</div>
          </div>
          <div className="bg-[#141418] border border-zinc-800 p-4 rounded-xl">
            <div className="text-xs text-zinc-400">Comptes acheteurs en attente</div>
            <div className="text-2xl font-bold text-rose-500 mt-1">{buyers.filter((b) => b.account_status === "pending").length}</div>
          </div>
          <div className="bg-[#141418] border border-zinc-800 p-4 rounded-xl">
            <div className="text-xs text-zinc-400">Fiches incomplètes à enrichir</div>
            <div className="text-2xl font-bold text-amber-400 mt-1">{incompleteCount}</div>
          </div>
        </div>

        <div className="flex gap-2 border-b border-zinc-800 pb-3">
          <button onClick={() => setActiveTab("programmes")} className={`px-4 py-2 rounded-lg text-xs font-semibold ${activeTab === "programmes" ? "bg-rose-600 text-white" : "bg-zinc-900 text-zinc-400"}`}>
            Programmes & Ajout rapide
          </button>
          <button onClick={() => setActiveTab("acheteurs")} className={`px-4 py-2 rounded-lg text-xs font-semibold ${activeTab === "acheteurs" ? "bg-rose-600 text-white" : "bg-zinc-900 text-zinc-400"}`}>
            Validation Acheteurs ({buyers.length})
          </button>
          <button onClick={() => setActiveTab("import")} className={`px-4 py-2 rounded-lg text-xs font-semibold ${activeTab === "import" ? "bg-rose-600 text-white" : "bg-zinc-900 text-zinc-400"}`}>
            Import Excel / CSV en masse
          </button>
        </div>

        {activeTab === "programmes" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form onSubmit={handleAddProgram} className="bg-[#141418] border border-zinc-800 p-5 rounded-xl space-y-3 text-xs">
              <h2 className="font-bold text-sm text-white">Ajouter un programme</h2>
              <input required placeholder="Titre du programme *" value={titleFr} onChange={(e) => setTitleFr(e.target.value)} className="w-full p-2.5 rounded bg-zinc-900 border border-zinc-700 text-white" />
              <div className="grid grid-cols-2 gap-2">
                <select value={type} onChange={(e) => setType(e.target.value)} className="p-2.5 rounded bg-zinc-900 border border-zinc-700 text-white">
                  <option>Film</option><option>Série</option><option>Documentaire</option><option>Animation</option>
                </select>
                <input required placeholder="Pays d'origine *" value={originCountry} onChange={(e) => setOriginCountry(e.target.value)} className="p-2.5 rounded bg-zinc-900 border border-zinc-700 text-white" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input placeholder="Genre (ex: Drame)" value={genre} onChange={(e) => setGenre(e.target.value)} className="p-2.5 rounded bg-zinc-900 border border-zinc-700 text-white" />
                <input placeholder="Durée (ex: 52 min)" value={durationText} onChange={(e) => setDurationText(e.target.value)} className="p-2.5 rounded bg-zinc-900 border border-zinc-700 text-white" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input placeholder="Version (VF / VOST)" value={frenchVersion} onChange={(e) => setFrenchVersion(e.target.value)} className="p-2.5 rounded bg-zinc-900 border border-zinc-700 text-white" />
                <input placeholder="Année" value={releaseYear} onChange={(e) => setReleaseYear(e.target.value)} className="p-2.5 rounded bg-zinc-900 border border-zinc-700 text-white" />
              </div>
              <input placeholder="Réalisateur / Producteur" value={director} onChange={(e) => setDirector(e.target.value)} className="w-full p-2.5 rounded bg-zinc-900 border border-zinc-700 text-white" />
              <input placeholder="Droits disponibles" value={rightsAvailable} onChange={(e) => setRightsAvailable(e.target.value)} className="w-full p-2.5 rounded bg-zinc-900 border border-zinc-700 text-white" />
              <input placeholder="Lien Vimeo privé ou Google Drive (auto-détecté)" value={rawVideoUrl} onChange={(e) => setRawVideoUrl(e.target.value)} className="w-full p-2.5 rounded bg-zinc-900 border border-rose-500/40 text-white" />
              <textarea rows={3} placeholder="Synopsis" value={synopsisFr} onChange={(e) => setSynopsisFr(e.target.value)} className="w-full p-2.5 rounded bg-zinc-900 border border-zinc-700 text-white" />
              <label className="flex items-center gap-2 text-zinc-300">
                <input type="checkbox" checked={isNew} onChange={(e) => setIsNew(e.target.checked)} /> Marquer comme Nouveauté
              </label>
              <button type="submit" className="w-full py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 font-semibold text-white">Publier la fiche</button>
            </form>

            <div className="lg:col-span-2 bg-[#141418] border border-zinc-800 p-5 rounded-xl space-y-3">
              <h2 className="font-bold text-sm text-white">Liste des œuvres ({programs.length})</h2>
              <div className="divide-y divide-zinc-800 max-h-[550px] overflow-y-auto">
                {programs.map((p) => (
                  <div key={p.id} className="py-3 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-semibold text-white">{p.title_fr}</div>
                      <div className="text-zinc-400">{p.type} · {p.origin_country} · {p.duration_text}</div>
                    </div>
                    {(!p.synopsis_fr || !p.director) && (
                      <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 text-[11px]">Fiche à compléter</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === "acheteurs" && (
          <div className="bg-[#141418] border border-zinc-800 p-5 rounded-xl space-y-4">
            <h2 className="font-bold text-sm text-white">Validation des comptes acheteurs</h2>
            <div className="divide-y divide-zinc-800">
              {buyers.map((b) => (
                <div key={b.id} className="py-3 flex flex-wrap items-center justify-between gap-4 text-xs">
                  <div>
                    <div className="font-bold text-white">{b.company_name} — {b.full_name}</div>
                    <div className="text-zinc-400">{b.job_title} · {b.country} · {b.activity_type}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-1 rounded font-semibold ${b.account_status === "approved" ? "bg-emerald-500/20 text-emerald-400" : "bg-amber-500/20 text-amber-300"}`}>
                      {b.account_status}
                    </span>
                    <button onClick={() => updateBuyerStatus(b.id, "approved")} className="px-3 py-1.5 rounded bg-emerald-600 text-white font-semibold">Valider</button>
                    <button onClick={() => updateBuyerStatus(b.id, "suspended")} className="px-3 py-1.5 rounded bg-zinc-800 text-zinc-300">Suspendre</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "import" && (
          <div className="bg-[#141418] border border-zinc-800 p-6 rounded-xl space-y-4 text-xs">
            <h2 className="font-bold text-base text-white">Importer un fichier Excel (.xlsx) ou CSV</h2>
            <p className="text-zinc-400">Colonnes reconnues : <strong>Titre, Type, Origine, Genre, Annee, Duree, Version, Realisateur, Synopsis, Droits, Lien</strong>.</p>
            <input type="file" accept=".xlsx,.xls,.csv" onChange={handleExcelImport} className="block w-full text-zinc-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-rose-600 file:text-white file:font-semibold" />
          </div>
        )}
      </div>
    </div>
  );
}
