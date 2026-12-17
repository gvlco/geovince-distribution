import { cacheLife } from "next/cache";
import { supabase } from "../lib/supabase";
import CatalogClient, { ProgramRecord } from "../components/CatalogClient";

async function getPublishedPrograms(): Promise<ProgramRecord[]> {
  "use cache";
  cacheLife("minutes");

  const { data: programs, error } = await supabase
    .from("programs")
    .select("*")
    .eq("status", "published")
    .order("release_year", { ascending: false, nullsFirst: false })
    .order("is_new", { ascending: false })
    .order("title_fr", { ascending: true });

  if (error) {
    console.error("Erreur Supabase:", error.message);
    return [];
  }

  return (programs as ProgramRecord[]) || [];
}

export default async function HomePage() {
  const programs = await getPublishedPrograms();

  return <CatalogClient initialPrograms={programs} />;
}

