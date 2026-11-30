import { PlannerForm } from "@/PlannerForm";

export function App() {
  return (
    <main className="min-h-screen bg-stone-100 px-6 py-16 text-stone-900 sm:py-24">
      <div className="mx-auto max-w-lg">
        <h1 className="text-4xl font-semibold tracking-tight">
          Project planner
        </h1>
        <PlannerForm />
      </div>
    </main>
  );
}
