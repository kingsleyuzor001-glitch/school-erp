import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { listTerms } from "../../services/academic";
import { getSchoolAcademicSelection } from "../../services/schoolAcademic";
import { listStudents } from "../../services/students";
import { getMyStudentRecord } from "../../services/portal";
import { getReportCard } from "../../services/results";
import type { ReportCardWithMeta } from "../../services/reportComments";
import { getSchoolGradeScale, GradeBand } from "../../services/gradeScale";
import { exportElementToPdf } from "../../lib/pdf";
import { logDocumentGenerated } from "../../services/documents";
import { Button } from "../../components/ui/Button";
import ReportCardCommentsPanel from "./ReportCardCommentsPanel";

const GRADE_COLORS: Record<string, string> = {
  A: "#15803d",
  B: "#16a34a",
  C: "#1d4ed8",
  D: "#7e22ce",
  E: "#c2410c",
  F: "#dc2626"
};

function gradeColor(grade?: string | null) {
  return (grade && GRADE_COLORS[grade.toUpperCase()]) || "#334155";
}

function ordinal(n: number | null | undefined) {
  if (n === null || n === undefined) return "—";
  const v = n % 100;
  if (v >= 11 && v <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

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

function Info({ label, value }: { label: string; value: any }) {
  return (
    <div className="flex gap-1 py-0.5 text-[11px] leading-tight">
      <span className="font-bold uppercase">{label}:</span>
      <span className="uppercase">
        {value === null || value === undefined || value === "" ? "—" : value}
      </span>
    </div>
  );
}

const TH =
  "border border-slate-800 px-1 py-2 text-center align-middle text-[8px] font-bold uppercase leading-tight";
const TD =
  "border border-slate-800 px-1 py-2 text-center align-middle leading-snug";

function PhotoPlaceholder() {
  return (
    <svg viewBox="0 0 80 96" className="h-24 w-20 shrink-0 bg-slate-200">
      <circle cx="40" cy="36" r="16" fill="#94a3b8" />
      <path d="M8 96c0-22 14-34 32-34s32 12 32 34z" fill="#94a3b8" />
    </svg>
  );
}

export default function ReportCardPage() {
  const { profile } = useAuth();
  const [terms, setTerms] = useState<any[]>([]);
  const [termId, setTermId] = useState("");
  const [students, setStudents] = useState<any[]>([]);
  const [studentId, setStudentId] = useState("");
  const [myStudentId, setMyStudentId] = useState<string | null>(null);
  const [card, setCard] = useState<ReportCardWithMeta | null>(null);
  const [gradeScale, setGradeScale] = useState<GradeBand[]>([]);
  const [loading, setLoading] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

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

    getSchoolGradeScale()
      .then(setGradeScale)
      .catch(() => setGradeScale([]));

    if (needsStudentPicker) {
      listStudents().then(setStudents);
    }

    if (profile.role === "student") {
      getMyStudentRecord().then((s) => {
        setMyStudentId(s?.id ?? null);
      });
    }
  }, [profile?.school_id, profile?.role, needsStudentPicker]);

  const targetStudentId =
    profile?.role === "student" ? myStudentId : studentId;

  useEffect(() => {
    if (!termId) return;

    if (!targetStudentId) {
      setCard(null);
      return;
    }

    setLoading(true);

    getReportCard(targetStudentId, termId)
      .then(setCard)
      .catch((e) => alert(e.message))
      .finally(() => setLoading(false));
  }, [termId, targetStudentId, reloadKey]);

  const printRef = useRef<HTMLDivElement>(null);

  async function handleDownload() {
    if (!printRef.current || !profile?.school_id) return;

    await exportElementToPdf(
      printRef.current,
      "report-card.pdf",
      "a4"
    );

    if (targetStudentId) {
      await logDocumentGenerated({
        schoolId: profile.school_id,
        documentType: "report_card",
        generatedBy: profile.id,
        relatedStudentId: targetStudentId
      });
    }
  }

  const showPosition = card?.school?.show_class_position !== false;
  const brand = card?.school?.brand_primary_color || "#1d4ed8";
  const columnCount = showPosition ? 13 : 12;
  const firstName = card?.student?.full_name
    ? card.student.full_name.trim().split(" ")[0].toUpperCase()
    : "";

  return (
    <div className="space-y-4 p-4 sm:p-6">
      <div>
        <h1 className="font-display text-xl font-bold">Report Card</h1>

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

      {loading && <p className="text-sm text-slate-400">Loading…</p>}

      {card && (
        <>
          <div className="overflow-x-auto">
            <div
              ref={printRef}
              className="mx-auto w-[794px] bg-white p-6 text-slate-900"
            >
              {/* ===== Header ===== */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-24 w-24 shrink-0 items-center justify-center">
                  {card.school.logo_url && (
                    <img
                      src={card.school.logo_url}
                      alt=""
                      className="max-h-24 max-w-24 object-contain"
                    />
                  )}
                </div>

                <div className="flex-1 text-center">
                  <h2
                    className="text-2xl font-extrabold uppercase leading-tight"
                    style={{ color: brand }}
                  >
                    {card.school.name}
                  </h2>

                  {card.school.motto && (
                    <p className="mt-1 text-sm font-bold uppercase text-slate-600">
                      Motto: {card.school.motto}
                    </p>
                  )}

                  {card.school.address && (
                    <p className="mt-1 text-xs text-slate-600">
                      {card.school.address}
                    </p>
                  )}

                  {card.school.website && (
                    <p className="text-xs font-semibold text-slate-600">
                      {card.school.website}
                    </p>
                  )}
                </div>

                <div className="flex h-24 w-20 shrink-0 items-center justify-center">
                  {card.student.passport_url ? (
                    <img
                      src={card.student.passport_url}
                      alt=""
                      className="h-24 w-20 object-cover"
                    />
                  ) : (
                    <PhotoPlaceholder />
                  )}
                </div>
              </div>

              <h3
                className="mt-3 text-center text-lg font-extrabold uppercase"
                style={{ color: brand }}
              >
                Student Termly Continuous Assessment Record
              </h3>

              <div
                className="mt-2 mb-3 h-[3px] w-full"
                style={{ backgroundColor: brand }}
              />

              {/* ===== Student info ===== */}
              <div className="grid grid-cols-3 gap-x-4">
                <div className="col-span-3">
                  <Info label="Name" value={card.student.full_name} />
                </div>
                <Info
                  label="Admission No."
                  value={card.student.admission_number}
                />
                <Info label="Session" value={card.session_name} />
                <Info label="Term" value={card.term_name} />
                <Info
                  label="Class"
                  value={
                    card.class.arm
                      ? `${card.class.name} ${card.class.arm}`
                      : card.class.name
                  }
                />
                <Info label="Total Score" value={fmt(card.total_score)} />
                <Info
                  label="Average Score"
                  value={
                    card.average_score !== null
                      ? `${card.average_score}`
                      : "—"
                  }
                />
                {showPosition ? (
                  <Info
                    label="Class Position"
                    value={ordinal(card.position)}
                  />
                ) : (
                  <div />
                )}
                <Info label="Class Size" value={fmt(card.class_size)} />
                <Info
                  label="Class Highest Score"
                  value={fmt(card.class_highest_total)}
                />
                <Info
                  label="Class Lowest Score"
                  value={fmt(card.class_lowest_total)}
                />
                <Info
                  label="Class Highest Average"
                  value={fmt(card.class_highest_average)}
                />
                <Info
                  label="Class Lowest Average"
                  value={fmt(card.class_lowest_average)}
                />
                <Info
                  label="Days School Opened"
                  value={fmt(card.attendance.days_opened)}
                />
                <Info
                  label="Days Present"
                  value={fmt(card.attendance.days_present)}
                />
                <Info
                  label="Days Absent"
                  value={fmt(card.attendance.days_absent)}
                />
                <Info
                  label="Attendance Percent"
                  value={
                    card.attendance.percent !== null
                      ? `${card.attendance.percent} %`
                      : "—"
                  }
                />
              </div>

              {/* ===== Academic performance table ===== */}
              <table className="mt-3 w-full table-fixed border-collapse border border-slate-800 text-[11px]">
                <colgroup>
                  <col style={{ width: 26 }} />
                  <col />
                  <col style={{ width: 42 }} />
                  <col style={{ width: 62 }} />
                  <col style={{ width: 30 }} />
                  <col style={{ width: 38 }} />
                  <col style={{ width: 40 }} />
                  {showPosition && <col style={{ width: 58 }} />}
                  <col style={{ width: 68 }} />
                  <col style={{ width: 56 }} />
                  <col style={{ width: 56 }} />
                  <col style={{ width: 40 }} />
                  <col style={{ width: 74 }} />
                </colgroup>

                <thead>
                  <tr>
                    <th
                      colSpan={columnCount}
                      className="border border-slate-800 px-1 py-1.5 text-center text-[11px] font-bold uppercase"
                    >
                      Academic Performance
                    </th>
                  </tr>
                  <tr>
                    <th className={TH}>S/N</th>
                    <th className={TH}>Subject</th>
                    <th className={TH}>Assign.</th>
                    <th className={TH}>Classwork</th>
                    <th className={TH}>CA</th>
                    <th className={TH}>Exam</th>
                    <th className={TH}>Total</th>
                    {showPosition && (
                      <th className={TH}>Subject Position</th>
                    )}
                    <th className={TH}>No. of Candidates</th>
                    <th className={TH}>Class Highest</th>
                    <th className={TH}>Class Lowest</th>
                    <th className={TH}>Grade</th>
                    <th className={TH}>Remark</th>
                  </tr>
                </thead>

                <tbody>
                  {card.subjects.length === 0 && (
                    <tr>
                      <td
                        colSpan={columnCount}
                        className="border border-slate-800 px-3 py-6 text-center text-slate-400"
                      >
                        No published results for this term yet.
                      </td>
                    </tr>
                  )}

                  {card.subjects.map((s, i) => {
                    const color = gradeColor(s.grade);
                    return (
                      <tr key={i}>
                        <td className={TD}>{i + 1}</td>
                        <td className="border border-slate-800 px-1 py-2 text-left align-middle font-bold uppercase leading-snug">
                          {s.subject}
                        </td>
                        <td className={TD}>{fmt(s.assignment)}</td>
                        <td className={TD}>{fmt(s.classwork)}</td>
                        <td className={TD}>{fmt(s.ca)}</td>
                        <td className={TD}>{fmt(s.exam)}</td>
                        <td
                          className={TD + " font-bold"}
                          style={{ color }}
                        >
                          {fmt(s.total)}
                        </td>
                        {showPosition && (
                          <td className={TD}>
                            {ordinal(s.subject_position)}
                          </td>
                        )}
                        <td className={TD}>{fmt(s.no_of_candidates)}</td>
                        <td className={TD}>{fmt(s.class_highest)}</td>
                        <td className={TD}>{fmt(s.class_lowest)}</td>
                        <td
                          className={TD + " font-bold"}
                          style={{ color }}
                        >
                          {s.grade ?? "—"}
                        </td>
                        <td
                          className={TD + " text-[10px] font-bold uppercase"}
                          style={{ color }}
                        >
                          {s.remark ?? "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* ===== Grade scale + summary ===== */}
              {gradeScale.length > 0 && (
                <p className="mt-2 text-[11px] font-bold">
                  Grade Scale:{" "}
                  {gradeScale.map((g, i) => (
                    <span
                      key={i}
                      className="mr-2"
                      style={{ color: gradeColor(g.grade) }}
                    >
                      {Math.floor(Number(g.min_score))} -{" "}
                      {Math.floor(Number(g.max_score))} : {g.grade}
                    </span>
                  ))}
                </p>
              )}

              {card.subjects.length > 0 && (
                <p className="mt-1 text-[11px] font-bold">
                  Result Summary:{" "}
                  {card.grade_summary.length === 0 && "—"}
                  {card.grade_summary.map((g, i) => (
                    <span
                      key={i}
                      style={{ color: gradeColor(g.grade) }}
                    >
                      {g.count}
                      {g.grade}
                      {i < card.grade_summary.length - 1 ? ", " : ""}
                    </span>
                  ))}
                </p>
              )}

              {/* ===== Dates, teacher, principal ===== */}
              <div className="mt-3 grid grid-cols-2 gap-x-4 text-[12px] font-bold">
                <p>
                  VACATION DATE:{" "}
                  <span className="font-normal">
                    {formatDate(card.vacation_date)}
                  </span>
                </p>
                <p>
                  RESUMPTION DATE:{" "}
                  <span className="font-normal">
                    {formatDate(card.resumption_date)}
                  </span>
                </p>
              </div>

              <div className="mt-3 space-y-2 text-[12px]">
                <div className="grid grid-cols-[210px_1fr] gap-2">
                  <span className="font-bold">CLASS TEACHER:</span>
                  <span className="uppercase">
                    {card.class_teacher_name || "—"}
                  </span>
                </div>

                <div className="grid grid-cols-[210px_1fr] gap-2">
                  <span className="font-bold">
                    CLASS TEACHER&apos;S COMMENT:
                  </span>
                  <span>{card.comments.class_teacher_comment || "—"}</span>
                </div>

                <div className="grid grid-cols-[210px_1fr] gap-2">
                  <span className="text-sm font-extrabold">
                    PRINCIPAL&apos;S COMMENT:
                  </span>
                  <span>{card.comments.principal_comment || "—"}</span>
                </div>

                <div className="grid grid-cols-[210px_1fr] items-center gap-2">
                  <span className="text-sm font-extrabold">PRINCIPAL:</span>
                  <div className="flex items-center gap-4">
                    <span>{card.principal_name || "—"}</span>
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
                        className="h-16 w-16 object-contain"
                      />
                    )}
                  </div>
                </div>
              </div>

              {firstName && (
                <p
                  className="mt-4 text-[15px] leading-snug"
                  style={{ color: brand }}
                >
                  {firstName}, {card.school.name} believes in you, you can
                  change the world. Shine like the star you are.
                </p>
              )}

              {/* ===== Performance chart ===== */}
              {card.subjects.length > 0 && (
                <div className="mt-3 border border-slate-300 bg-gradient-to-b from-sky-100 to-white p-3 pt-2">
                  <p className="mb-4 text-center text-xs font-bold">
                    Performance Chart
                  </p>

                  <div className="flex">
                    <div className="relative mr-1 h-[150px] w-6 text-[8px] text-slate-500">
                      {[0, 25, 50, 75, 100].map((v) => (
                        <span
                          key={v}
                          className="absolute right-0 -translate-y-1/2"
                          style={{ bottom: `${v}%` }}
                        >
                          {v}
                        </span>
                      ))}
                    </div>

                    <div className="flex-1">
                      <div className="relative h-[150px] border-b border-l border-slate-400">
                        {[25, 50, 75, 100].map((v) => (
                          <div
                            key={v}
                            className="absolute left-0 right-0 border-t border-slate-200"
                            style={{ bottom: `${v}%` }}
                          />
                        ))}

                        <div className="absolute inset-0 flex items-end px-1">
                          {card.subjects.map((s, i) => {
                            const pct = Math.max(
                              0,
                              Math.min(Number(s.total ?? 0), 100)
                            );
                            return (
                              <div
                                key={i}
                                className="flex h-full flex-1 flex-col items-center justify-end"
                              >
                                <span className="mb-0.5 text-[8px] font-bold text-slate-700">
                                  {fmt(s.total)}
                                </span>
                                <div
                                  className="w-3/5 rounded-t"
                                  style={{
                                    height: `${pct}%`,
                                    backgroundImage: `linear-gradient(to right, ${brand}, ${brand}b3)`
                                  }}
                                />
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex px-1">
                        {card.subjects.map((s, i) => (
                          <div
                            key={i}
                            className="flex-1 px-0.5 pt-1 text-center text-[7px] font-medium uppercase leading-tight text-slate-600"
                          >
                            {s.subject}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {profile && targetStudentId && termId && (
            <ReportCardCommentsPanel
              card={card}
              studentId={targetStudentId}
              termId={termId}
              role={profile.role}
              onSaved={() => setReloadKey((k) => k + 1)}
            />
          )}
        </>
      )}
    </div>
  );
}