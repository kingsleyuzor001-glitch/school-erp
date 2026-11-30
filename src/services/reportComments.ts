import { supabase } from "../lib/supabase";
import type { ReportCard } from "./results";

export type ReportCardWithMeta = ReportCard & {
  comments_meta?: {
    class_teacher_manual: boolean;
    principal_manual: boolean;
  };
};

// undefined / null = leave unchanged, "" = clear the manual text (auto comment returns)
export async function saveReportCardComment(input: {
  studentId: string;
  termId: string;
  classTeacherComment?: string | null;
  principalComment?: string | null;
}) {
  const { error } = await supabase.rpc("save_report_card_comment", {
    p_student_id: input.studentId,
    p_term_id: input.termId,
    p_class_teacher_comment: input.classTeacherComment ?? null,
    p_principal_comment: input.principalComment ?? null
  });

  if (error) throw error;
}