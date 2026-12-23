import { Suspense } from "react";
import { WorkoutResultsClient } from "@/app/workout/results/WorkoutResultsClient";

export default function WorkoutResultsPage() {
  return (
    <Suspense
      fallback={
        <div className="vf-suspense-fallback">Loading workout results…</div>
      }
    >
      <WorkoutResultsClient />
    </Suspense>
  );
}
