import { Stethoscope, FileText } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useEmployeeMedical } from "@/hooks/useMedical";
import { formatMoney, formatSalaryDate } from "@/types/salary.types";
import { getMedicalDocumentUrl } from "@/types/medical.types";
import type { MedicalClaim } from "@/types/medical.types";
import { BenefitRing } from "@/components/dashboard/BenefitRing";
import { RequestStatusChips, StatusBadge } from "@/components/dashboard/RequestStatusChips";

// One number box of the summary row.
function SummaryBox(props: { label: string; value: string; valueClass?: string }) {
  return (
    <div className="rounded-xl bg-muted/40 px-4 py-3">
      <p className="text-xs text-muted-foreground">{props.label}</p>
      <p className={cn("mt-1 text-lg font-semibold tabular-nums", props.valueClass)}>
        {props.value}
      </p>
    </div>
  );
}

// One claim: the amount, the day, the note, the bills and the answer.
function ClaimRow(props: { claim: MedicalClaim }) {
  const claim = props.claim;

  return (
    <div className="rounded-xl border p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-medium tabular-nums">PKR {formatMoney(claim.amount)}</p>
          <p className="text-xs text-muted-foreground">
            {formatSalaryDate(claim.claimDate)}
          </p>
        </div>
        <StatusBadge status={claim.status} />
      </div>

      {claim.note ? (
        <p className="mt-2 text-sm text-muted-foreground">{claim.note}</p>
      ) : null}

      {/* The bills and reports the claim was sent with. */}
      {claim.documents.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {claim.documents.map((document) => (
            <a
              key={document._id}
              href={getMedicalDocumentUrl(document.fileName)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex max-w-full items-center gap-1.5 rounded-lg bg-muted/60 px-2.5 py-1 text-xs hover:underline"
            >
              <FileText className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{document.originalName}</span>
            </a>
          ))}
        </div>
      ) : null}

      {/* Who answered the request, and why when it was rejected. */}
      {claim.decidedByName ? (
        <p className="mt-2 text-xs text-muted-foreground">
          Answered by {claim.decidedByName}
          {claim.decisionNote ? " · " + claim.decisionNote : ""}
        </p>
      ) : null}
    </div>
  );
}

// The medical section of the employee profile. Only the organization admin
// sees it (the page decides that). It shows the yearly limit, how much was
// used and every claim of the employee.
export function EmployeeMedicalSection(props: { employeeId: string }) {
  const medicalQuery = useEmployeeMedical(props.employeeId);
  const medical = medicalQuery.data;

  // What share of the yearly limit is already used.
  let usedPercent = 0;
  if (medical && medical.yearlyLimit > 0) {
    usedPercent = Math.min(100, Math.round((medical.usedAmount / medical.yearlyLimit) * 100));
  }

  return (
    <Card className="gap-4 p-6">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Stethoscope className="h-5 w-5 text-primary" />
          <p className="font-semibold">Medical {medical ? "(" + medical.year + ")" : ""}</p>
        </div>
        <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
          PKR / year
        </span>
      </div>

      {medicalQuery.isLoading || !medical ? (
        <p className="py-6 text-center text-sm text-muted-foreground">Loading medical...</p>
      ) : (
        <>
          {medical.yearlyLimit === 0 ? (
            <p className="rounded-xl border border-dashed py-8 text-center text-sm text-muted-foreground">
              No salary is set for this employee yet, so there is no medical limit.
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-6 rounded-2xl border bg-rose-500/5 p-4">
              <BenefitRing
                usedAmount={medical.usedAmount}
                leftAmount={medical.remainingAmount}
                usedColor="#f43f5e"
                leftColor="#10b981"
                centerValue={usedPercent + "%"}
                centerLabel="used"
              />

              <div className="grid min-w-0 flex-1 grid-cols-2 gap-3 md:grid-cols-4">
                <SummaryBox label="Yearly limit" value={formatMoney(medical.yearlyLimit)} />
                <SummaryBox
                  label="Used"
                  value={formatMoney(medical.usedAmount)}
                  valueClass="text-rose-600 dark:text-rose-400"
                />
                <SummaryBox
                  label="Remaining"
                  value={formatMoney(medical.remainingAmount)}
                  valueClass="text-emerald-600 dark:text-emerald-400"
                />
                <SummaryBox label="Claims" value={String(medical.claims.length)} />
              </div>
            </div>
          )}

          {medical.claims.length === 0 ? (
            <p className="rounded-xl border border-dashed py-8 text-center text-sm text-muted-foreground">
              This employee has not made any medical claim.
            </p>
          ) : (
            <>
              <RequestStatusChips statuses={medical.claims.map((claim) => claim.status)} />

              {/* The server sends the newest claim first. */}
              <div className="flex flex-col gap-3">
                {medical.claims.map((claim) => (
                  <ClaimRow key={claim._id} claim={claim} />
                ))}
              </div>
            </>
          )}
        </>
      )}
    </Card>
  );
}
