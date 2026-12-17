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
    .order("is_new", { ascending: false })
    .order("created_at", { ascending: false });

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

