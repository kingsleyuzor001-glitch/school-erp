import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { listTerms } from "../../services/academic";
import { getSchoolAcademicSelection } from "../../services/schoolAcademic";
import { listStudents } from "../../services/students";
import { getMyStudentRecord } from "../../services/portal";
import { getReportCard, ReportCard } from "../../services/results";
import { exportElementToPdf } from "../../lib/pdf";
import { logDocumentGenerated } from "../../services/documents";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";

function formatDate(d: string | null) {
  if (!d) return "—";
  const date = new Date(d);
  if (isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function fmt(n: number | null | undefined) {
  return n === null || n === undefined ? "—" : n;
}

function gradeSummaryText(
  summary: { grade: string; count: number }[]
) {
  if (!summary || summary.length === 0) return "—";
  return summary.map((g) => `${g.count}${g.grade}`).join(", ");
}

function InfoField({
  label,
  value
}: {
  label: string;
  value: any;
}) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <p className="font-medium text-slate-800">
        {value === null || value === undefined || value === "" ? "—" : value}
      </p>
    </div>
  );
}

export default function ReportCardPage() {
  const { profile } = useAuth();
  const [terms, setTerms] = useState<any[]>([]);
  const [termId, setTermId] = useState("");
  const [students, setStudents] = useState<any[]>([]);
  const [studentId, setStudentId] = useState("");
  const [myStudentId, setMyStudentId] = useState<string | null>(null);
  const [card, setCard] = useState<ReportCard | null>(null);
  const [loading, setLoading] = useState(false);

  const needsStudentPicker = profile && profile.role !== "student";

  useEffect(() => {
    if (!profile?.school_id) return;

    (async () => {
      try {
        const [academicSelection, allTerms] = await Promise.all([
          getSchoolAcademicSelection(profile.school_id!),
          listTerms()
        ]);

        setTerms(allTerms);

        if (academicSelection?.current_term_id) {
          setTermId(academicSelection.current_term_id);
        } else if (allTerms.length) {
          setTermId(
            (allTerms.find((t: any) => t.is_current) ?? allTerms[0]).id
          );
        }
      } catch (error: any) {
        alert(error.message);
      }
    })();

    if (needsStudentPicker) {
      listStudents().then(setStudents);
    }

    if (profile.role === "student") {
      getMyStudentRecord().then((s) => {
        setMyStudentId(s?.id ?? null);
      });
    }
  }, [profile?.school_id, profile?.role, needsStudentPicker]);

  useEffect(() => {
    if (!termId) return;

    const targetId =
      profile?.role === "student" ? myStudentId : studentId;

    if (!targetId) {
      setCard(null);
      return;
    }

    setLoading(true);

    getReportCard(targetId, termId)
      .then(setCard)
      .catch((e) => alert(e.message))
      .finally(() => setLoading(false));
  }, [termId, studentId, myStudentId, profile?.role]);

  const printRef = useRef<HTMLDivElement>(null);

  async function handleDownload() {
    if (!printRef.current || !profile?.school_id) return;

    await exportElementToPdf(
      printRef.current,
      "report-card.pdf",
      "a4"
    );

    const targetId =
      profile.role === "student" ? myStudentId : studentId;

    if (targetId) {
      await logDocumentGenerated({
        schoolId: profile.school_id,
        documentType: "report_card",
        generatedBy: profile.id,
        relatedStudentId: targetId
      });
    }
  }

  const showPosition = card?.school?.show_class_position !== false;
  const columnCount = showPosition ? 13 : 12;

  return (
    <div className="space-y-4 p-4 sm:p-6">
      <div>
        <h1 className="font-display text-xl font-bold">
          Report Card
        </h1>

        <p className="text-sm text-slate-500">
          Only published results appear here.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {needsStudentPicker && (
          <select
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          >
            <option value="">Select student…</option>

            {students.map((s: any) => (
              <option key={s.id} value={s.id}>
                {s.full_name}
              </option>
            ))}
          </select>
        )}

        <select
          value={termId}
          onChange={(e) => setTermId(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
        >
          {terms.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>

        {card && card.subjects.length > 0 && (
          <Button variant="secondary" onClick={handleDownload}>
            Download PDF
          </Button>
        )}
      </div>

      {loading && (
        <p className="text-sm text-slate-400">Loading…</p>
      )}

      {card && (
        <div
          ref={printRef}
          className="mx-auto max-w-4xl space-y-4 bg-white p-6 text-slate-800"
        >
          {/* ===== Header ===== */}
          <div
            className="flex items-start justify-between gap-4 border-b-4 pb-4"
            style={{
              borderColor: card.school.brand_primary_color || "#1d4ed8"
            }}
          >
            <div className="flex items-start gap-3">
              {card.school.logo_url && (
                <img
                  src={card.school.logo_url}
                  alt=""
                  className="h-16 w-16 shrink-0 object-contain"
                />
              )}

              <div>
                <h2 className="font-display text-lg font-bold uppercase leading-tight sm:text-xl">
                  {card.school.name}
                </h2>

                {card.school.motto && (
                  <p className="text-xs italic text-slate-500">
                    "{card.school.motto}"
                  </p>
                )}

                {card.school.address && (
                  <p className="text-xs text-slate-500">
                    {card.school.address}
                  </p>
                )}

                {card.school.website && (
                  <p className="text-xs text-slate-500">
                    {card.school.website}
                  </p>
                )}
              </div>
            </div>

            {card.student.passport_url && (
              <img
                src={card.student.passport_url}
                alt=""
                className="h-20 w-20 shrink-0 rounded border border-slate-200 object-cover"
              />
            )}
          </div>

          <h3 className="text-center text-sm font-bold uppercase tracking-wide text-slate-700">
            Student Termly Continuous Assessment Record
          </h3>

          {/* ===== Student info grid ===== */}
          <Card className="grid grid-cols-2 gap-x-4 gap-y-1.5 p-4 text-xs sm:grid-cols-3">
            <InfoField label="Name" value={card.student.full_name} />
            <InfoField
              label="Admission No."
              value={card.student.admission_number}
            />
            <InfoField label="Session" value={card.session_name} />
            <InfoField label="Term" value={card.term_name} />
            <InfoField
              label="Class"
              value={
                card.class.arm
                  ? `${card.class.name} ${card.class.arm}`
                  : card.class.name
              }
            />
            <InfoField label="Total Score" value={fmt(card.total_score)} />
            <InfoField
              label="Average Score"
              value={
                card.average_score !== null
                  ? `${card.average_score}%`
                  : "—"
              }
            />
            {showPosition && (
              <InfoField
                label="Class Position"
                value={
                  card.position
                    ? `${card.position} of ${card.class_size}`
                    : "—"
                }
              />
            )}
            <InfoField
              label="Class Highest Score"
              value={fmt(card.class_highest_total)}
            />
            <InfoField
              label="Class Lowest Score"
              value={fmt(card.class_lowest_total)}
            />
            <InfoField
              label="Class Highest Average"
              value={
                card.class_highest_average !== null
                  ? `${card.class_highest_average}%`
                  : "—"
              }
            />
            <InfoField
              label="Class Lowest Average"
              value={
                card.class_lowest_average !== null
                  ? `${card.class_lowest_average}%`
                  : "—"
              }
            />
            <InfoField
              label="Days School Opened"
              value={fmt(card.attendance.days_opened)}
            />
            <InfoField
              label="Days Present"
              value={fmt(card.attendance.days_present)}
            />
            <InfoField
              label="Days Absent"
              value={fmt(card.attendance.days_absent)}
            />
            <InfoField
              label="Attendance %"
              value={
                card.attendance.percent !== null
                  ? `${card.attendance.percent}%`
                  : "—"
              }
            />
          </Card>

          {/* ===== Academic performance table ===== */}
          <Card className="overflow-x-auto p-0">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="px-2 py-2">S/N</th>
                  <th className="px-2 py-2">Subject</th>
                  <th className="px-2 py-2">Assign.</th>
                  <th className="px-2 py-2">Classwork</th>
                  <th className="px-2 py-2">CA</th>
                  <th className="px-2 py-2">Exam</th>
                  <th className="px-2 py-2">Total</th>
                  {showPosition && (
                    <th className="px-2 py-2">Position</th>
                  )}
                  <th className="px-2 py-2">No. of Candidates</th>
                  <th className="px-2 py-2">Class Highest</th>
                  <th className="px-2 py-2">Class Lowest</th>
                  <th className="px-2 py-2">Grade</th>
                  <th className="px-2 py-2">Remark</th>
                </tr>
              </thead>

              <tbody>
                {card.subjects.length === 0 && (
                  <tr>
                    <td
                      colSpan={columnCount}
                      className="px-3 py-6 text-center text-slate-400"
                    >
                      No published results for this term yet.
                    </td>
                  </tr>
                )}

                {card.subjects.map((s, i) => (
                  <tr
                    key={i}
                    className="border-b border-slate-100 last:border-0"
                  >
                    <td className="px-2 py-2">{i + 1}</td>
                    <td className="px-2 py-2 font-medium">{s.subject}</td>
                    <td className="px-2 py-2">{fmt(s.assignment)}</td>
                    <td className="px-2 py-2">{fmt(s.classwork)}</td>
                    <td className="px-2 py-2">{fmt(s.ca)}</td>
                    <td className="px-2 py-2">{fmt(s.exam)}</td>
                    <td className="px-2 py-2 font-semibold">{fmt(s.total)}</td>
                    {showPosition && (
                      <td className="px-2 py-2">{fmt(s.subject_position)}</td>
                    )}
                    <td className="px-2 py-2">{fmt(s.no_of_candidates)}</td>
                    <td className="px-2 py-2">{fmt(s.class_highest)}</td>
                    <td className="px-2 py-2">{fmt(s.class_lowest)}</td>
                    <td className="px-2 py-2">
                      <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[11px] font-medium text-brand-700">
                        {s.grade ?? "—"}
                      </span>
                    </td>
                    <td className="px-2 py-2">{s.remark ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          {card.subjects.length > 0 && (
            <>
              {/* ===== Result summary ===== */}
              <p className="text-xs text-slate-600">
                <span className="font-semibold">Result Summary: </span>
                {gradeSummaryText(card.grade_summary)}
              </p>

              {/* ===== Performance chart ===== */}
              <Card className="p-4">
                <p className="mb-3 text-xs font-semibold uppercase text-slate-500">
                  Performance Chart
                </p>

                <div className="space-y-2">
                  {card.subjects.map((s, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className="w-28 shrink-0 truncate text-[11px] text-slate-600">
                        {s.subject}
                      </span>

                      <div className="h-3 flex-1 rounded-full bg-slate-100">
                        <div
                          className="h-3 rounded-full"
                          style={{
                            width: `${Math.max(
                              Math.min(s.total ?? 0, 100),
                              2
                            )}%`,
                            backgroundColor:
                              card.school.brand_primary_color || "#1d4ed8"
                          }}
                        />
                      </div>

                      <span className="w-8 shrink-0 text-right text-[11px] font-medium text-slate-700">
                        {fmt(s.total)}
                      </span>
                    </div>
                  ))}
                </div>
              </Card>
            </>
          )}

          {/* ===== Vacation / resumption dates ===== */}
          <div className="flex flex-wrap gap-x-8 gap-y-1 text-xs text-slate-600">
            <p>
              <span className="font-semibold">Vacation Date: </span>
              {formatDate(card.vacation_date)}
            </p>
            <p>
              <span className="font-semibold">Resumption Date: </span>
              {formatDate(card.resumption_date)}
            </p>
          </div>

          {/* ===== Comments ===== */}
          <Card className="space-y-3 p-4">
            <div>
              <p className="text-xs font-semibold text-slate-500">
                Class Teacher
                {card.class_teacher_name ? ` — ${card.class_teacher_name}` : ""}
              </p>
              <p className="text-sm">
                {card.comments.class_teacher_comment || "—"}
              </p>
            </div>

            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-slate-500">
                  Principal
                  {card.principal_name ? ` — ${card.principal_name}` : ""}
                </p>
                <p className="text-sm">
                  {card.comments.principal_comment || "—"}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {card.school.principal_signature_url && (
                  <img
                    src={card.school.principal_signature_url}
                    alt="Signature"
                    className="h-12 object-contain"
                  />
                )}

                {card.school.official_stamp_url && (
                  <img
                    src={card.school.official_stamp_url}
                    alt="Stamp"
                    className="h-14 w-14 object-contain"
                  />
                )}
              </div>
            </div>
          </Card>

          {card.student.full_name && (
            <p className="text-center text-xs italic text-slate-500">
              Keep up the good work, {card.student.full_name.split(" ")[0]}!
            </p>
          )}
        </div>
      )}
    </div>
  );
}