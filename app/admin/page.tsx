import { Suspense } from "react";
import { supabase } from "../lib/supabase";
import CatalogClient, { ProgramRecord } from "../components/CatalogClient";

async function CatalogLoader() {
  const { data: programs, error } = await supabase
    .from("programs")
    .select("*")
    .eq("status", "published")
    .order("is_new", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Erreur Supabase:", error.message);
  }

  return <CatalogClient initialPrograms={(programs as ProgramRecord[]) || []} />;
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#09090B] text-white p-10 text-center">Chargement du catalogue GEOVINCE LIFE CO...</div>}>
      <CatalogLoader />
    </Suspense>
  );
}

