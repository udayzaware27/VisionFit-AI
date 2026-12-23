import { jsPDF } from "jspdf";
import autoTable, { type Styles } from "jspdf-autotable";
import type { WorkoutSessionRecord } from "@/types/visionfit";

const COLORS = {
  ink: [6, 18, 15] as [number, number, number],
  text: [28, 39, 34] as [number, number, number],
  muted: [102, 117, 109] as [number, number, number],
  pale: [238, 245, 240] as [number, number, number],
  border: [202, 216, 207] as [number, number, number],
  white: [255, 255, 255] as [number, number, number],
};

const PAGE_WIDTH = 210;
const MARGIN = 15;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

async function loadReportLogo(): Promise<string> {
  const response = await fetch("/assets/visionfit-report-logo.png");
  if (!response.ok) {
    throw new Error(`Unable to load report logo (${response.status}).`);
  }

  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Unable to read the report logo image."));
      }
    };
    reader.onerror = () => {
      reject(reader.error ?? new Error("Unable to read the report logo image."));
    };
    reader.readAsDataURL(blob);
  });
}

function assessment(score: number | null): string {
  if (score === null) {
    return "Unavailable";
  }
  return score >= 90 ? "Good" : "Needs attention";
}

function scoreValue(score: number | null): string {
  return score === null ? "Unavailable" : `${score}%`;
}

function share(value: number | null, total: number): string {
  if (value === null || total <= 0) {
    return "Unavailable";
  }
  return `${Math.round((value / total) * 100)}%`;
}

function formatSessionDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (!Number.isFinite(date.getTime())) {
    return "Unavailable";
  }
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formatDuration(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const remainingSeconds = safeSeconds % 60;
  return hours > 0
    ? `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`
    : `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

function sectionTitle(doc: jsPDF, title: string, y: number): number {
  doc.setTextColor(...COLORS.text);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text(title, MARGIN, y);
  return y + 3;
}

function addTable(
  doc: jsPDF,
  startY: number,
  head: string[][],
  body: string[][],
  options: {
    columnStyles?: Record<string, Partial<Styles>>;
    bodyFontSize?: number;
    bodyFontStyle?: "normal" | "bold";
    headerFillColor?: [number, number, number];
    headerTextColor?: [number, number, number];
  } = {}
): number {
  autoTable(doc, {
    startY,
    head,
    body,
    margin: { left: MARGIN, right: MARGIN, top: 18, bottom: 18 },
    theme: "grid",
    styles: {
      font: "helvetica",
      fontSize: options.bodyFontSize ?? 9,
      fontStyle: options.bodyFontStyle ?? "normal",
      textColor: COLORS.text,
      lineColor: COLORS.border,
      lineWidth: 0.25,
      cellPadding: 3,
      overflow: "linebreak",
      valign: "middle",
    },
    headStyles: {
      fillColor: options.headerFillColor ?? COLORS.ink,
      textColor: options.headerTextColor ?? COLORS.white,
      fontStyle: "bold",
      fontSize: 8,
      cellPadding: 3,
    },
    alternateRowStyles: { fillColor: COLORS.pale },
    columnStyles: options.columnStyles,
    rowPageBreak: "avoid",
  });
  return (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
}

function addFooter(doc: jsPDF): void {
  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    const height = doc.internal.pageSize.getHeight();
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.35);
    doc.line(MARGIN, height - 13, PAGE_WIDTH - MARGIN, height - 13);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.muted);
    doc.text("VisionFit-AI | Workout Performance Report", MARGIN, height - 8);
    doc.text(`Page ${page} of ${pageCount}`, PAGE_WIDTH - MARGIN, height - 8, {
      align: "right",
    });
  }
}

export async function downloadWorkoutReportPdf(
  record: WorkoutSessionRecord,
  athleteName: string
): Promise<void> {
  const logoDataUrl = await loadReportLogo();
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const exerciseName = record.exerciseName || "Workout";
  const goodReps = record.goodReps;
  const needsImprovementReps = record.needsImprovementReps;
  const form = record.formBreakdown;

  doc.setFillColor(...COLORS.ink);
  doc.rect(MARGIN, 10, CONTENT_WIDTH, 27, "F");
  doc.addImage(logoDataUrl, "PNG", MARGIN + 3, 11.5, 24, 24);
  doc.setFontSize(10);
  doc.setTextColor(...COLORS.white);
  doc.text("WORKOUT REPORT", PAGE_WIDTH - MARGIN - 8, 21, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("Generated session summary", PAGE_WIDTH - MARGIN - 8, 28, {
    align: "right",
  });

  doc.setTextColor(...COLORS.text);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("Great Workout!", MARGIN, 51);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(
    `You completed your ${exerciseName} workout session. Here is your performance summary.`,
    MARGIN,
    58,
    { maxWidth: CONTENT_WIDTH }
  );

  let y = addTable(
    doc,
    64,
    [["ATHLETE", "SESSION DATE", "SESSION ID"]],
    [[
      athleteName.trim() || "Athlete",
      formatSessionDate(record.performedAt),
      record.id,
    ]],
    {
      columnStyles: {
        "0": { cellWidth: CONTENT_WIDTH / 3 },
        "1": { cellWidth: CONTENT_WIDTH / 3 },
        "2": { cellWidth: CONTENT_WIDTH / 3 },
      },
      bodyFontSize: 9,
      headerFillColor: COLORS.pale,
      headerTextColor: COLORS.text,
    }
  );

  y = sectionTitle(doc, "1. Session Overview", y + 10);
  const overviewLabels = record.isDurationBased
    ? ["EXERCISE", "HOLD TIME", "AVERAGE FORM", "DURATION", "EST. CALORIES"]
    : ["EXERCISE", "TOTAL REPS", "AVERAGE FORM", "DURATION", "EST. CALORIES"];
  const overviewValues = [
    exerciseName,
    record.isDurationBased ? formatDuration(record.durationSeconds) : String(record.totalReps),
    scoreValue(record.avgFormScore),
    formatDuration(record.durationSeconds),
    record.estCalories === null ? "Unavailable" : `Approx. ${record.estCalories} kcal`,
  ];
  y = addTable(doc, y, [overviewLabels], [overviewValues], {
    bodyFontSize: 10,
    bodyFontStyle: "bold",
  });

  y = sectionTitle(doc, "2. Form Analysis", y + 10);
  y = addTable(
    doc,
    y,
    [["FORM INDICATOR", "SCORE", "ASSESSMENT"]],
    [
      ["Body alignment", scoreValue(form?.bodyAlignment ?? null), assessment(form?.bodyAlignment ?? null)],
      ["Range of motion", scoreValue(form?.rangeOfMotion ?? null), assessment(form?.rangeOfMotion ?? null)],
      ["Movement control", scoreValue(form?.movementControl ?? null), assessment(form?.movementControl ?? null)],
      ["Core engagement", scoreValue(form?.coreEngagement ?? null), assessment(form?.coreEngagement ?? null)],
    ],
    { columnStyles: { "0": { cellWidth: 70 }, "1": { cellWidth: 32 } } }
  );

  y = sectionTitle(doc, "3. Repetition Breakdown", y + 10);
  y = addTable(
    doc,
    y,
    [["REP RESULT", "COUNT", "SHARE"]],
    [
      ["Good-form repetitions", goodReps === null ? "Unavailable" : String(goodReps), share(goodReps, record.totalReps)],
      ["Repetitions needing improvement", needsImprovementReps === null ? "Unavailable" : String(needsImprovementReps), share(needsImprovementReps, record.totalReps)],
      ["Total repetitions", record.isDurationBased ? "Not applicable" : String(record.totalReps), record.isDurationBased ? "Not applicable" : "100%"],
    ],
    { columnStyles: { "0": { cellWidth: 100 }, "1": { cellWidth: 35 } } }
  );

  const positive = record.insights
    .filter((insight) => insight.status === "good")
    .map((insight) => insight.message)
    .join("\n") || "Unavailable - AI analysis is not connected for this session.";
  const improvement = record.insights
    .filter((insight) => insight.status === "warning" || insight.status === "error")
    .map((insight) => insight.message)
    .join("\n") || "Unavailable - AI analysis is not connected for this session.";
  const focus = record.insights.find(
    (insight) => insight.status === "warning" || insight.status === "error"
  )?.message ?? "Unavailable - AI analysis is not connected for this session.";

  y = sectionTitle(doc, "4. AI-Generated Session Insights", y + 10);
  y = addTable(
    doc,
    y,
    [],
    [
      ["Positive observations", positive],
      ["Improvement area", improvement],
      ["Suggested focus", focus],
    ],
    {
      columnStyles: { "0": { cellWidth: 48, fontStyle: "bold" } },
      bodyFontSize: 8.5,
    }
  );

  doc.addPage();
  y = sectionTitle(doc, "5. Recommended Next Steps", 25);
  y = addTable(
    doc,
    y + 2,
    [],
    [
      ["- Maintain a steady pace and avoid rushing through repetitions."],
      ["- Keep the trunk stable and engage the core throughout the movement."],
      ["- Prioritize consistent technique over increasing repetition count."],
      ["- Compare future sessions to monitor changes in form score and workout volume."],
    ],
    { bodyFontSize: 10 }
  );

  y = sectionTitle(doc, "Report note", y + 12);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.text);
  doc.text(
    "Form scores and calorie values are system estimates when analysis data is available. Results depend on camera angle, visibility, tracking quality and the exercise-analysis model. Missing analysis values are shown as unavailable. This report is intended for fitness tracking and is not a medical assessment.",
    MARGIN,
    y + 2,
    { maxWidth: CONTENT_WIDTH, lineHeightFactor: 1.5 }
  );
  doc.setTextColor(...COLORS.muted);
  doc.setFontSize(8);
  doc.text("End of report | VisionFit-AI", PAGE_WIDTH / 2, 270, {
    align: "center",
  });

  addFooter(doc);
  const safeExerciseName = exerciseName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const safeSessionId = record.id.replace(/[^a-zA-Z0-9_-]/g, "-");
  doc.save(`visionfit-${safeExerciseName}-${safeSessionId}-report.pdf`);
}
