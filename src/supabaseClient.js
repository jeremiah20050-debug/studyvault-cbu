import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://cxiggxrxtquksphvxsik.supabase.co";

const supabaseAnonKey = "sb_publishable_UgPVLUYhSdxGcM6UAEtVYA_ujgksWpa";

export const supabase = createClient(
  supabaseUrl,
  supabaseAnonKey
);