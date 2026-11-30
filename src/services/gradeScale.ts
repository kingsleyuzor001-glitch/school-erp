import { supabase } from "../lib/supabase";

export interface GradeBand {
  grade: string;
  min_score: number;
  max_score: number;
  remark: string | null;
}

export async function getSchoolGradeScale(): Promise<GradeBand[]> {
  const { data, error } = await supabase.rpc("get_school_grade_scale");

  if (error) throw error;

  return (data ?? []) as GradeBand[];
}