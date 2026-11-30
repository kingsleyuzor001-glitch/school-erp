import { supabase } from "../lib/supabase";

export interface EditableScore {
  id: string;
  subject: string;
  assignment: number | null;
  classwork: number | null;
  ca: number | null;
  exam: number | null;
  total: number | null;
  grade: string | null;
  status: string;
}

export async function listReportCardScores(
  studentId: string,
  termId: string
): Promise<EditableScore[]> {
  const { data, error } = await supabase.rpc("list_report_card_scores", {
    p_student_id: studentId,
    p_term_id: termId
  });

  if (error) throw error;

  return (data ?? []) as EditableScore[];
}

export async function adminUpdateResultScore(input: {
  scoreId: string;
  assignment: number | null;
  classwork: number | null;
  ca: number | null;
  exam: number | null;
}) {
  const { error } = await supabase.rpc("admin_update_result_score", {
    p_score_id: input.scoreId,
    p_assignment: input.assignment,
    p_classwork: input.classwork,
    p_ca: input.ca,
    p_exam: input.exam
  });

  if (error) throw error;
}