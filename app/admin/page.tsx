"use client";
import React, { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

export default function AdminPage() {
  const [status, setStatus] = useState("loading");
  const [users, setUsers] = useState<any[]>([]);
  const [programs, setPrograms] = useState<any[]>([]);
  const [msg, setMsg] = useState("");

  useEffect(() => { init(); }, []);

  async function init() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return setStatus("denied");
    const { data: p } = await supabase.from("pro_users").select("role,account_status").eq("id", user.id).single();
    if (p?.role !== "admin" || p?.account_status !== "approved") return setStatus("denied");
    setStatus("ok");
    load();
  }

  async function load() {
    const u = await supabase.from("pro_users").select("*").order("created_at", { ascending: false });
    if (u.data) setUsers(u.data);
    const pr = await supabase.from("programs").select("id,title_fr,type,origin_country").order("created_at", { ascending: false });
    if (pr.data) setPrograms(pr.data);
  }

  async function setUserState(id: string, account_status: string) {
    await supabase.from("pro_users").update({ account_status }).eq("id", id);
    setMsg("Compte mis a jour.");
    load();
  }

  async function addProg(e: any) {
    e.preventDefault();
    const f = new FormData(e.target);
    const title_fr = String(f.get("title_fr"));
    const slug = title_fr.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString().slice(-4);
    const { error } = await supabase.from("programs").insert({
      slug, title_fr, type: f.get("type"), origin_country: f.get("origin_country"),
      genre: f.get("genre"), duration_text: f.get("duration_text"), french_version: "VF",
      synopsis_fr: f.get("synopsis_fr"), rights_available: "TV, VOD, SVOD", status: "published"
    });
    setMsg(error ? error.message : "Programme ajoute !");
    if (!error) { e.target.reset(); load(); }
  }

  async function addVid(e: any) {
    e.preventDefault();
    const f = new FormData(e.target);
    const { error } = await supabase.from("program_videos").insert({
      program_id: f.get("program_id"), label: f.get("label") || "Screener VF",
      source_type: f.get("source_type"), video_external_id: String(f.get("video_external_id")).trim(),
      vimeo_hash: f.get("vimeo_hash") || null, access_level: f.get("access_level"), display_order: 1
    });
    setMsg(error ? error.message : "Video rattachee !");
    if (!error) e.target.reset();
  }

  if (status === "loading") return <div className="min-h-screen bg-[#09090B] text-white p-10">Chargement...</div>;
  if (status === "denied") return <div className="min-h-screen bg-[#09090B] text-white p-10 text-center space-y-4"><p>Acces reserve aux administrateurs GEOVINCE.</p><a href="/espace-pro" className="px-4 py-2 bg-rose-600 rounded">Connexion Espace Pro</a></div>;

  return (
    <div className="min-h-screen bg-[#09090B] text-white p-6 max-w-5xl mx-auto space-y-8 text-xs">
      <div className="flex justify-between items-center border-b border-zinc-800 pb-4">
        <h1 className="text-xl font-bold text-rose-500">Administration GEOVINCE LIFE CO.</h1>
        <a href="/" className="px-3 py-1.5 bg-zinc-800 rounded">Retour site</a>
      </div>
      {msg && <p className="p-3 bg-emerald-900/40 border border-emerald-500 rounded text-emerald-300">{msg}</p>}
      <section className="space-y-2">
        <h2 className="text-sm font-bold">1. Comptes Acheteurs Pros ({users.length})</h2>
        {users.map((u) => (
          <div key={u.id} className="p-3 bg-zinc-900 rounded flex justify-between items-center">
            <span><strong>{u.full_name}</strong> ({u.company_name} - {u.country}) · <em>{u.account_status}</em></span>
            <span className="space-x-2">
              <button onClick={() => setUserState(u.id, "approved")} className="px-2 py-1 bg-emerald-600 rounded">Valider</button>
              <button onClick={() => setUserState(u.id, "rejected")} className="px-2 py-1 bg-zinc-700 rounded">Refuser</button>
            </span>
          </div>
        ))}
      </section>
      <form onSubmit={addProg} className="p-4 bg-zinc-900 rounded space-y-3">
        <h2 className="text-sm font-bold">2. Ajouter un programme ({programs.length})</h2>
        <div className="grid grid-cols-2 gap-2">
          <input name="title_fr" required placeholder="Titre" className="p-2 bg-black border border-zinc-700 rounded" />
          <select name="type" className="p-2 bg-black border border-zinc-700 rounded"><option>Film</option><option>Série</option><option>Documentaire</option><option>Animation</option></select>
          <input name="origin_country" required placeholder="Pays" className="p-2 bg-black border border-zinc-700 rounded" />
          <input name="genre" required placeholder="Genre" className="p-2 bg-black border border-zinc-700 rounded" />
          <input name="duration_text" placeholder="Duree (ex: 90 min)" className="p-2 bg-black border border-zinc-700 rounded" />
          <input name="synopsis_fr" placeholder="Synopsis court" className="p-2 bg-black border border-zinc-700 rounded" />
        </div>
        <button type="submit" className="px-4 py-2 bg-rose-600 rounded font-bold">Publier</button>
      </form>
      <form onSubmit={addVid} className="p-4 bg-zinc-900 rounded space-y-3">
        <h2 className="text-sm font-bold">3. Rattacher un lien video</h2>
        <select name="program_id" required className="w-full p-2 bg-black border border-zinc-700 rounded">
          {programs.map((p) => <option key={p.id} value={p.id}>{p.title_fr} ({p.origin_country})</option>)}
        </select>
        <div className="grid grid-cols-2 gap-2">
          <select name="source_type" className="p-2 bg-black border border-zinc-700 rounded"><option value="vimeo">Vimeo</option><option value="gdrive">Google Drive</option><option value="youtube">YouTube</option></select>
          <input name="video_external_id" required placeholder="ID Video" className="p-2 bg-black border border-zinc-700 rounded" />
          <input name="vimeo_hash" placeholder="Hash Vimeo (optionnel)" className="p-2 bg-black border border-zinc-700 rounded" />
          <select name="access_level" className="p-2 bg-black border border-zinc-700 rounded"><option value="pro_account">Pro uniquement</option><option value="public">Public</option></select>
        </div>
        <button type="submit" className="px-4 py-2 bg-rose-600 rounded font-bold">Ajouter la video</button>
      </form>
    </div>
  );
}
