import { supabase } from "../lib/supabase";
import CatalogClient, { ProgramRecord } from "../components/CatalogClient";

export default async function HomePage() {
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
