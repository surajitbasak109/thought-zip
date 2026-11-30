import { PlannerForm } from "@/PlannerForm";

export function App() {
  return (
    <main className="min-h-screen bg-stone-100 px-6 py-10 text-stone-900">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-4xl font-semibold tracking-tight">
          Project planner
        </h1>
        <PlannerForm />
      </div>
    </main>
  );
}
