import { AlertTriangle } from "lucide-react";
import type { MealAlert, PatientRestrictions } from "@/lib/foods/food-table";
import { cn } from "@/lib/utils";

interface RestrictionsBannerProps {
  loading: boolean;
  unavailable: boolean;
  restrictions: PatientRestrictions | null;
  alerts: MealAlert[];
}

/** O que o paciente declarou no questionário e onde isso aparece na dieta. */
export function RestrictionsBanner({
  loading,
  unavailable,
  restrictions,
  alerts,
}: RestrictionsBannerProps) {
  if (loading || unavailable) return null;
  const allergyAlerts = alerts.filter((a) => a.kind === "allergy");
  const meals = Array.from(new Set(allergyAlerts.map((a) => a.mealName)));

  return (
    <section
      aria-label="Alergias e aversões do paciente"
      className={cn(
        "mt-4 rounded-2xl border px-4 py-3 text-xs",
        allergyAlerts.length > 0
          ? "border-red-300 bg-red-50 text-red-900"
          : "border-cream-300 bg-white text-ink-900"
      )}
    >
      {restrictions ? (
        <>
          <p>
            <strong>Alergias e intolerâncias:</strong> {restrictions.allergies}
          </p>
          {restrictions.dislikes && (
            <p className="mt-0.5">
              <strong>Não gosta ou evita:</strong> {restrictions.dislikes}
            </p>
          )}
          {allergyAlerts.length > 0 && (
            <p className="mt-2 flex items-start gap-1.5 font-semibold">
              <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" />
              {allergyAlerts.length} aviso(s) para conferir em: {meals.join(", ")}.
            </p>
          )}
          <p className="mt-1.5 text-[11px] opacity-90">
            O aviso procura pelo nome do alimento e não substitui a sua conferência.
          </p>
        </>
      ) : (
        <p>
          <strong>Sem alergias para conferir:</strong> o paciente ainda não respondeu essa parte do
          questionário. Pergunte antes de publicar.
        </p>
      )}
    </section>
  );
}
