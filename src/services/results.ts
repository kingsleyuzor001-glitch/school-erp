import { supabase } from "../lib/supabase";

export interface ResultScore {
  id: string;
  student_id: string;
  assignment_score: number | null;
  classwork_score: number | null;
  ca_score: number | null;
  exam_score: number | null;
  total_score: number;
  grade: string | null;
  status: "draft" | "submitted" | "approved" | "published";
  teacher_comment: string | null;
}

export interface ReportCardSubject {
  subject: string;
  assignment: number | null;
  classwork: number | null;
  ca: number | null;
  exam: number | null;
  total: number | null;
  grade: string | null;
  remark: string | null;
  teacher_comment: string | null;
  status: string;
  subject_position: number | null;
  no_of_candidates: number | null;
  class_highest: number | null;
  class_lowest: number | null;
}

export interface ReportCardSchool {
  name: string | null;
  slug: string | null;
  logo_url: string | null;
  motto: string | null;
  website: string | null;
  address: string | null;
  brand_primary_color: string | null;
  brand_secondary_color: string | null;
  principal_signature_url: string | null;
  official_stamp_url: string | null;
  show_class_position: boolean;
}

export interface ReportCardStudent {
  full_name: string | null;
  admission_number: string | null;
  passport_url: string | null;
}

export interface ReportCardClass {
  id: string | null;
  name: string | null;
  arm: string | null;
}

export interface ReportCardGradeSummary {
  grade: string;
  count: number;
}

export interface ReportCardAttendance {
  days_opened: number;
  days_present: number;
  days_absent: number;
  percent: number | null;
}

export interface ReportCard {
  school: ReportCardSchool;
  student: ReportCardStudent;
  session_name: string | null;
  term_name: string | null;
  class: ReportCardClass;
  class_teacher_name: string | null;
  principal_name: string | null;
  vacation_date: string | null;
  resumption_date: string | null;
  subjects: ReportCardSubject[];
  position: number | null;
  class_size: number | null;
  total_score: number | null;
  average_score: number | null;
  class_highest_total: number | null;
  class_lowest_total: number | null;
  class_highest_average: number | null;
  class_lowest_average: number | null;
  grade_summary: ReportCardGradeSummary[];
  attendance: ReportCardAttendance;
  comments: {
    principal_comment?: string;
    class_teacher_comment?: string;
  };
}

export async function listMyResultClasses() {
  const { data, error } = await supabase.rpc(
    "get_my_result_classes"
  );

  if (error) throw error;

  return data || [];
}

export async function listMyResultSubjects(
  classId: string
) {
  const { data, error } = await supabase.rpc(
    "get_my_result_subjects",
    {
      p_class_id: classId
    }
  );

  if (error) throw error;

  return data || [];
}

export async function listResultsForEntry(
  classId: string,
  subjectId: string,
  termId: string
) {
  const { data, error } = await supabase
    .from("result_scores")
    .select(
      "id, student_id, assignment_score, classwork_score, ca_score, exam_score, total_score, grade, status, teacher_comment"
    )
    .eq("class_id", classId)
    .eq("subject_id", subjectId)
    .eq("term_id", termId);

  if (error) throw error;

  return data as ResultScore[];
}

export async function saveScore(input: {
  schoolId: string;
  studentId: string;
  subjectId: string;
  classId: string;
  sessionId: string;
  termId: string;
  assignment: number | null;
  classwork: number | null;
  ca: number | null;
  exam: number | null;
  teacherComment: string;
  enteredBy: string;
}) {
  return supabase
    .from("result_scores")
    .upsert(
      {
        school_id: input.schoolId,
        student_id: input.studentId,
        subject_id: input.subjectId,
        class_id: input.classId,
        session_id: input.sessionId,
        term_id: input.termId,
        assignment_score: input.assignment,
        classwork_score: input.classwork,
        ca_score: input.ca,
        exam_score: input.exam,
        teacher_comment: input.teacherComment,
        entered_by: input.enteredBy,
        status: "draft"
      },
      {
        onConflict: "student_id,subject_id,term_id"
      }
    );
}

export const submitResults = async (
  classId: string,
  termId: string
) =>
  supabase.rpc("submit_class_results", {
    p_class_id: classId,
    p_term_id: termId
  });

export const approveResults = async (
  classId: string,
  subjectId: string,
  termId: string
) =>
  supabase.rpc("approve_results", {
    p_class_id: classId,
    p_subject_id: subjectId,
    p_term_id: termId
  });

export const publishResults = async (
  classId: string,
  termId: string
) =>
  supabase.rpc("publish_results", {
    p_class_id: classId,
    p_term_id: termId
  });

export async function getReportCard(
  studentId: string,
  termId: string
): Promise<ReportCard> {
  const { data, error } = await supabase.rpc(
    "get_report_card",
    {
      p_student_id: studentId,
      p_term_id: termId
    }
  );

  if (error) throw error;

  return data as ReportCard;
}

export async function listPendingBatches(
  status: "submitted" | "approved",
  termId: string
) {
  const { data, error } = await supabase
    .from("result_scores")
    .select(
      "class_id, subject_id, classes(name, arm), subjects(name)"
    )
    .eq("status", status)
    .eq("term_id", termId);

  if (error) throw error;

  const seen = new Map<string, any>();

  for (const row of data as any[]) {
    const key = `${row.class_id}:${row.subject_id}`;

    if (!seen.has(key)) {
      seen.set(key, row);
    }
  }

  return Array.from(seen.values());
}