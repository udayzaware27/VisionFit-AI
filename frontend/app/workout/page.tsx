import { Suspense } from "react";
import { LiveWorkoutClient } from "@/app/workout/LiveWorkoutClient";

export default function LiveWorkoutPage() {
  return (
    <Suspense
      fallback={
        <div className="vf-suspense-fallback">Loading workout tracker…</div>
      }
    >
      <LiveWorkoutClient />
    </Suspense>
  );
}
