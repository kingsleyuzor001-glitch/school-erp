import { useEffect, useState } from "react";
import { Card } from "../../components/ui/Card";
import {
  listReportCardScores,
  adminUpdateResultScore,
  EditableScore
} from "../../services/reportScores";

type Row = EditableScore & {
  inAssign: string;
  inClasswork: string;
  inCa: string;
  inExam: string;
};

function text(v: number | null | undefined) {
  return v === null || v === undefined ? "" : String(v);
}

function toRow(s: EditableScore): Row {
  return {
    ...s,
    inAssign: text(s.assignment),
    inClasswork: text(s.classwork),
    inCa: text(s.ca),
    inExam: text(s.exam)
  };
}

// null = blank, undefined = invalid
function parse(v: string): number | null | undefined {
  if (v.trim() === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

function isChanged(r: Row) {
  return (
    parse(r.inAssign) !== r.assignment ||
    parse(r.inClasswork) !== r.classwork ||
    parse(r.inCa) !== r.ca ||
    parse(r.inExam) !== r.exam
  );
}

export default function ReportCardScoresPanel({
  studentId,
  termId,
  role,
  onSaved
}: {
  studentId: string;
  termId: string;
  role: string;
  onSaved: () => void;
}) {
  const isAdmin = role === "school_owner" || role === "school_admin";

  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [localKey, setLocalKey] = useState(0);

  useEffect(() => {
    if (!isAdmin) return;

    setLoading(true);

    listReportCardScores(studentId, termId)
      .then((data) => setRows(data.map(toRow)))
      .catch((e) => setMessage(e.message))
      .finally(() => setLoading(false));
  }, [isAdmin, studentId, termId, localKey]);

  if (!isAdmin) return null;

  function setField(
    id: string,
    field: "inAssign" | "inClasswork" | "inCa" | "inExam",
    value: string
  ) {
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, [field]: value } : r))
    );
  }

  async function save(r: Row) {
    const a = parse(r.inAssign);
    const c = parse(r.inClasswork);
    const ca = parse(r.inCa);
    const e = parse(r.inExam);

    if ([a, c, ca, e].some((v) => v === undefined)) {
      setMessage("Scores must be numbers, zero or higher.");
      return;
    }

    setBusyId(r.id);
    setMessage(null);

    try {
      await adminUpdateResultScore({
        scoreId: r.id,
        assignment: a as number | null,
        classwork: c as number | null,
        ca: ca as number | null,
        exam: e as number | null
      });

      setMessage(`${r.subject} updated.`);
      setLocalKey((k) => k + 1);
      onSaved();
    } catch (err: any) {
      setMessage(err.message);
    } finally {
      setBusyId(null);
    }
  }

  const INPUT =
    "w-16 rounded border border-slate-300 px-1.5 py-1 text-xs";

  return (
    <Card className="mx-auto max-w-[794px] space-y-3 p-4">
      <div>
        <h2 className="font-display text-base font-semibold">
          Edit scores
        </h2>
        <p className="text-xs text-slate-500">
          Admin only. Totals, grades, remarks, positions and automatic
          comments recalculate right away, including for published
          results. Every change is saved in the audit log with the old
          and new values.
        </p>
      </div>

      {loading && <p className="text-xs text-slate-400">Loading…</p>}

      {!loading && rows.length === 0 && (
        <p className="text-xs text-slate-400">
          No scores recorded for this student and term.
        </p>
      )}

      {rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-2">Subject</th>
                <th className="px-1 py-2">Assign.</th>
                <th className="px-1 py-2">Classwork</th>
                <th className="px-1 py-2">CA</th>
                <th className="px-1 py-2">Exam</th>
                <th className="px-1 py-2">Total</th>
                <th className="px-1 py-2">Grade</th>
                <th className="px-1 py-2">Status</th>
                <th className="px-1 py-2" />
              </tr>
            </thead>

            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-slate-100">
                  <td className="py-2 pr-2 font-medium">{r.subject}</td>

                  <td className="px-1 py-2">
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={r.inAssign}
                      onChange={(e) =>
                        setField(r.id, "inAssign", e.target.value)
                      }
                      className={INPUT}
                    />
                  </td>

                  <td className="px-1 py-2">
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={r.inClasswork}
                      onChange={(e) =>
                        setField(r.id, "inClasswork", e.target.value)
                      }
                      className={INPUT}
                    />
                  </td>

                  <td className="px-1 py-2">
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={r.inCa}
                      onChange={(e) =>
                        setField(r.id, "inCa", e.target.value)
                      }
                      className={INPUT}
                    />
                  </td>

                  <td className="px-1 py-2">
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={r.inExam}
                      onChange={(e) =>
                        setField(r.id, "inExam", e.target.value)
                      }
                      className={INPUT}
                    />
                  </td>

                  <td className="px-1 py-2 font-semibold">
                    {r.total ?? "—"}
                  </td>
                  <td className="px-1 py-2">{r.grade ?? "—"}</td>

                  <td className="px-1 py-2">
                    <span
                      className={
                        "rounded-full px-2 py-0.5 text-[10px] font-medium " +
                        (r.status === "published"
                          ? "bg-amber-100 text-amber-700"
                          : "bg-slate-100 text-slate-600")
                      }
                    >
                      {r.status}
                    </span>
                  </td>

                  <td className="px-1 py-2">
                    <button
                      type="button"
                      disabled={!isChanged(r) || busyId === r.id}
                      onClick={() => save(r)}
                      className="rounded-lg bg-brand-600 px-3 py-1 text-xs font-medium text-white disabled:opacity-40"
                    >
                      {busyId === r.id ? "Saving…" : "Save"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {message && <p className="text-sm text-slate-500">{message}</p>}
    </Card>
  );
}