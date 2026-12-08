"use client";

import React, { useState, useEffect } from "react";
import { supabase } from "../../lib/supabase";
import { CheckCircle, Clock, LogOut, ArrowLeft } from "lucide-react";

export default function EspaceProPage() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [sessionUser, setSessionUser] = useState<any>(null);
  const [proProfile, setProProfile] = useState<any>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [country, setCountry] = useState("Côte d'Ivoire");
  const [activityType, setActivityType] = useState("chaine_tv");
  const [website, setWebsite] = useState("");

  useEffect(() => {
    checkUser();
  }, []);

  async function checkUser() {
    const { data: { user } } = await supabase.auth.getUser();
    setSessionUser(user);
    if (user) {
      const { data } = await supabase.from("pro_users").select("*").eq("id", user.id).single();
      setProProfile(data);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setError("Identifiants incorrects ou compte non confirmé.");
    } else {
      await checkUser();
    }
    setLoading(false);
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    const { data, error: signUpError } = await supabase.auth.signUp({ email, password });
    if (signUpError || !data.user) {
      setError(signUpError?.message || "Erreur lors de la création du compte.");
      setLoading(false);
      return;
    }

    const { error: profileError } = await supabase.from("pro_users").insert({
      id: data.user.id,
      full_name: fullName,
      company_name: companyName,
      job_title: jobTitle,
      country,
      activity_type: activityType,
      website,
      account_status: "pending",
      role: "buyer",
    });

    if (profileError) {
      setError("Compte créé, mais erreur profil : " + profileError.message);
    } else {
      setMessage("Demande enregistrée. GEOVINCE LIFE CO. validera votre compte sous 24h.");
      await checkUser();
    }
    setLoading(false);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setSessionUser(null);
    setProProfile(null);
  }

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 p-4 sm:p-8">
      <div className="max-w-xl mx-auto">
        <a href="/" className="inline-flex items-center gap-2 text-xs text-zinc-400 hover:text-rose-400 mb-8">
          <ArrowLeft className="w-4 h-4" />
          <span>Retour au catalogue GEOVINCE LIFE CO.</span>
        </a>

        {sessionUser ? (
          <div className="bg-[#141418] border border-zinc-800 rounded-2xl p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
              <div>
                <h1 className="text-xl font-bold text-white">Mon Espace Professionnel</h1>
                <p className="text-xs text-zinc-400">{sessionUser.email}</p>
              </div>
              <button onClick={handleLogout} className="px-3 py-1.5 rounded-lg bg-zinc-800 text-xs flex items-center gap-1.5">
                <LogOut className="w-3.5 h-3.5" />
                <span>Déconnexion</span>
              </button>
            </div>

            {proProfile?.account_status === "approved" || proProfile?.role === "admin" ? (
              <div className="bg-emerald-950/30 border border-emerald-500/30 rounded-xl p-4 flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div className="text-xs space-y-2">
                  <div className="font-bold text-emerald-300 text-sm">Compte Acheteur Accrédité</div>
                  <p className="text-zinc-300">Société : <strong>{proProfile.company_name}</strong>. Vous avez accès aux screeners intégrés.</p>
                  <div className="flex gap-2 pt-1">
                    <a href="/" className="px-4 py-2 rounded-lg bg-rose-600 text-white font-semibold">Voir le catalogue →</a>
                    {proProfile?.role === "admin" && (
                      <a href="/admin" className="px-4 py-2 rounded-lg bg-zinc-800 text-white font-semibold">Ouvrir le Back-Office →</a>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-amber-950/30 border border-amber-500/30 rounded-xl p-4 flex items-start gap-3">
                <Clock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <div className="font-bold text-amber-300 text-sm">Compte en attente de validation</div>
                  <p className="text-zinc-300">Votre demande ({proProfile?.company_name}) est en cours de vérification par GEOVINCE LIFE CO.</p>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-[#141418] border border-zinc-800 rounded-2xl p-6 space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-rose-600 flex items-center justify-center font-black text-white">GV</div>
              <div>
                <h1 className="text-xl font-bold text-white">Espace Professionnel Acheteurs</h1>
                <p className="text-xs text-zinc-400">Chaînes TV · Plateformes VOD/SVOD · Chaînes FAST</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 p-1 bg-zinc-900 rounded-lg text-xs font-semibold">
              <button onClick={() => setMode("login")} className={`py-2 rounded-md ${mode === "login" ? "bg-rose-600 text-white" : "text-zinc-400"}`}>Connexion</button>
              <button onClick={() => setMode("register")} className={`py-2 rounded-md ${mode === "register" ? "bg-rose-600 text-white" : "text-zinc-400"}`}>Demander un accès Pro</button>
            </div>

            {error && <div className="p-3 rounded-lg bg-red-950/50 border border-red-500/40 text-xs text-red-300">{error}</div>}
            {message && <div className="p-3 rounded-lg bg-emerald-950/50 border border-emerald-500/40 text-xs text-emerald-300">{message}</div>}

            {mode === "login" ? (
              <form onSubmit={handleLogin} className="space-y-4 text-xs">
                <input type="email" required placeholder="Email professionnel" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full p-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-white" />
                <input type="password" required placeholder="Mot de passe" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full p-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-white" />
                <button disabled={loading} type="submit" className="w-full py-3 rounded-lg bg-rose-600 hover:bg-rose-500 font-semibold text-white">
                  {loading ? "Connexion..." : "Se connecter"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <input required placeholder="Nom & Prénom *" value={fullName} onChange={(e) => setFullName(e.target.value)} className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-white" />
                  <input required placeholder="Fonction *" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-white" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input required placeholder="Société / Chaîne *" value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-white" />
                  <input required placeholder="Pays *" value={country} onChange={(e) => setCountry(e.target.value)} className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-white" />
                </div>
                <select value={activityType} onChange={(e) => setActivityType(e.target.value)} className="w-full p-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-white">
                  <option value="chaine_tv">Chaîne de télévision</option>
                  <option value="plateforme_vod">Plateforme VOD / SVOD / FAST</option>
                  <option value="operateur">Opérateur Télécom</option>
                  <option value="producteur">Producteur / Distributeur</option>
                </select>
                <input placeholder="Site web" value={website} onChange={(e) => setWebsite(e.target.value)} className="w-full p-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-white" />
                <input type="email" required placeholder="Email professionnel *" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full p-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-white" />
                <input type="password" required minLength={6} placeholder="Mot de passe (6 car. min.) *" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full p-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-white" />
                <button disabled={loading} type="submit" className="w-full py-3 rounded-lg bg-rose-600 hover:bg-rose-500 font-semibold text-white">
                  {loading ? "Envoi..." : "Soumettre ma demande d'accès"}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
