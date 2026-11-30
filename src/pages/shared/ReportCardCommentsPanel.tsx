import { useEffect, useState } from "react";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import {
  saveReportCardComment,
  ReportCardWithMeta
} from "../../services/reportComments";
import ReportCardScoresPanel from "./ReportCardScoresPanel";

const CLASS_TEACHER_ROLES = ["school_owner", "school_admin", "teacher"];
const PRINCIPAL_ROLES = [
  "school_owner",
  "school_admin",
  "principal",
  "vice_principal"
];

export default function ReportCardCommentsPanel({
  card,
  studentId,
  termId,
  role,
  onSaved
}: {
  card: ReportCardWithMeta;
  studentId: string;
  termId: string;
  role: string;
  onSaved: () => void;
}) {
  const canTeacher = CLASS_TEACHER_ROLES.includes(role);
  const canPrincipal = PRINCIPAL_ROLES.includes(role);

  const currentTeacher = card.comments.class_teacher_comment ?? "";
  const currentPrincipal = card.comments.principal_comment ?? "";

  const [teacherText, setTeacherText] = useState(currentTeacher);
  const [principalText, setPrincipalText] = useState(currentPrincipal);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setTeacherText(currentTeacher);
    setPrincipalText(currentPrincipal);
  }, [currentTeacher, currentPrincipal, studentId, termId]);

  if (!canTeacher && !canPrincipal) return null;

  async function save() {
    const changes: {
      classTeacherComment?: string;
      principalComment?: string;
    } = {};

    if (canTeacher && teacherText.trim() !== currentTeacher.trim()) {
      changes.classTeacherComment = teacherText;
    }

    if (canPrincipal && principalText.trim() !== currentPrincipal.trim()) {
      changes.principalComment = principalText;
    }

    if (Object.keys(changes).length === 0) {
      setMessage("Nothing to save.");
      return;
    }

    setBusy(true);
    setMessage(null);

    try {
      await saveReportCardComment({ studentId, termId, ...changes });
      setMessage("Saved.");
      onSaved();
    } catch (e: any) {
      setMessage(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function resetToAuto(which: "teacher" | "principal") {
    setBusy(true);
    setMessage(null);

    try {
      await saveReportCardComment({
        studentId,
        termId,
        classTeacherComment: which === "teacher" ? "" : undefined,
        principalComment: which === "principal" ? "" : undefined
      });
      setMessage("Reset to the auto-generated comment.");
      onSaved();
    } catch (e: any) {
      setMessage(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Card className="mx-auto max-w-[794px] space-y-4 p-4">
        <div>
          <h2 className="font-display text-base font-semibold">
            Edit comments
          </h2>
          <p className="text-xs text-slate-500">
            Comments are generated automatically from the student's
            performance. Edit the text and save to replace it, or reset to
            bring the automatic comment back. Works before and after
            results are published.
          </p>
        </div>

        {canTeacher && (
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-sm font-medium">
                Class teacher's comment{" "}
                <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                  {card.comments_meta?.class_teacher_manual
                    ? "Edited manually"
                    : "Auto-generated"}
                </span>
              </label>

              {card.comments_meta?.class_teacher_manual && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => resetToAuto("teacher")}
                  className="text-xs font-medium text-brand-600 hover:text-brand-700"
                >
                  Reset to auto
                </button>
              )}
            </div>

            <textarea
              rows={3}
              value={teacherText}
              onChange={(e) => setTeacherText(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        )}

        {canPrincipal && (
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-sm font-medium">
                Principal's comment{" "}
                <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                  {card.comments_meta?.principal_manual
                    ? "Edited manually"
                    : "Auto-generated"}
                </span>
              </label>

              {card.comments_meta?.principal_manual && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => resetToAuto("principal")}
                  className="text-xs font-medium text-brand-600 hover:text-brand-700"
                >
                  Reset to auto
                </button>
              )}
            </div>

            <textarea
              rows={3}
              value={principalText}
              onChange={(e) => setPrincipalText(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        )}

        {message && <p className="text-sm text-slate-500">{message}</p>}

        <Button onClick={save} loading={busy}>
          Save comments
        </Button>
      </Card>

      <ReportCardScoresPanel
        studentId={studentId}
        termId={termId}
        role={role}
        onSaved={onSaved}
      />
    </>
  );
}