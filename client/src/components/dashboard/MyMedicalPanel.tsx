import { Link } from "react-router-dom";
import { Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMyMedical } from "@/hooks/useMedical";
import { formatMoney } from "@/types/salary.types";
import { BenefitRing } from "./BenefitRing";
import { RequestStatusChips, StatusBadge } from "./RequestStatusChips";

// The medical tile of the employee dashboard. All the numbers come from
// GET /api/medical/mine: the yearly limit, what is used and every claim.
export function MyMedicalPanel() {
  const medicalQuery = useMyMedical();
  const medical = medicalQuery.data;

  // The three newest claims (the server sends the newest first).
  const latestClaims = medical ? medical.claims.slice(0, 3) : [];

  let usedPercent = 0;
  if (medical && medical.yearlyLimit > 0) {
    usedPercent = Math.round((medical.usedAmount / medical.yearlyLimit) * 100);
  }

  return (
    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-lg shadow-black/5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="rounded-xl bg-rose-100 p-2 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
            <Stethoscope className="h-4 w-4" />
          </span>
          <h2 className="font-semibold">
            My Medical {medical ? "(" + medical.year + ")" : ""}
          </h2>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link to="/employee/my-medical">Open</Link>
        </Button>
      </div>

      {medicalQuery.isLoading || !medical ? (
        <p className="py-10 text-center text-sm text-muted-foreground">Loading...</p>
      ) : (
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-5">
            <BenefitRing
              usedAmount={medical.usedAmount}
              leftAmount={medical.remainingAmount}
              usedColor="#f43f5e"
              leftColor="#10b981"
              centerValue={usedPercent + "%"}
              centerLabel="used"
            />

            <div className="grid flex-1 grid-cols-2 gap-3 text-sm">
              <Figure label="Yearly limit" value={"PKR " + formatMoney(medical.yearlyLimit)} />
              <Figure label="Used" value={"PKR " + formatMoney(medical.usedAmount)} />
              <Figure
                label="Remaining"
                value={"PKR " + formatMoney(medical.remainingAmount)}
              />
              <Figure label="Claims sent" value={String(medical.claims.length)} />
            </div>
          </div>

          {medical.yearlyLimit === 0 ? (
            <p className="rounded-xl bg-muted/50 px-3 py-2 text-sm text-muted-foreground">
              Your salary is not set yet, so there is no medical limit for you.
            </p>
          ) : null}

          <div className="flex flex-col gap-2">
            <p className="text-xs font-medium text-muted-foreground">My medical claims</p>
            <RequestStatusChips statuses={medical.claims.map((claim) => claim.status)} />
          </div>

          {latestClaims.length > 0 ? (
            <div className="flex flex-col gap-2">
              <p className="text-xs font-medium text-muted-foreground">Latest claims</p>
              {latestClaims.map((claim) => (
                <div
                  key={claim._id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-muted/50 px-3 py-2 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium tabular-nums">PKR {formatMoney(claim.amount)}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {new Date(claim.claimDate).toLocaleDateString(undefined, {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                      {claim.note ? " · " + claim.note : ""}
                    </p>
                  </div>
                  <StatusBadge status={claim.status} />
                </div>
              ))}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

function Figure(props: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-muted/50 px-3 py-2">
      <p className="text-xs text-muted-foreground">{props.label}</p>
      <p className="mt-0.5 font-semibold tabular-nums">{props.value}</p>
    </div>
  );
}
