import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useGeneratePayroll } from "@/hooks/usePayroll";
import { monthLabel } from "@/types/payroll.types";

// Makes the payslips of the month the page is showing.
//
// It explains what will happen before it happens, because generating again
// replaces the numbers of the drafts (paid payslips are never touched).
export function GeneratePayrollDialog(props: {
  isOpen: boolean;
  year: number;
  month: number;
  hasPayslips: boolean;
  onClose: () => void;
}) {
  const generatePayroll = useGeneratePayroll();
  const [includeEidBonus, setIncludeEidBonus] = useState(false);

  // Closing puts the eid switch back to off, so the next time the dialog
  // opens nobody adds an eid bonus by mistake.
  function close() {
    setIncludeEidBonus(false);
    props.onClose();
  }

  function generate() {
    generatePayroll.mutate(
      { year: props.year, month: props.month, includeEidBonus: includeEidBonus },
      { onSuccess: () => close() }
    );
  }

  return (
    <Dialog open={props.isOpen} onOpenChange={close}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Generate payroll</DialogTitle>
          <DialogDescription>
            {monthLabel(props.year, props.month)}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 text-sm">
          <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
            <li>Every active employee with a salary structure gets a payslip.</li>
            <li>
              Late arrivals (after 09:30) take days of salary, by the rule in the
              payroll settings (3 late days = 1 day off by default).
            </li>
            <li>Each half day takes 0.5 day from the annual leave first.</li>
            {props.hasPayslips ? (
              <li className="text-foreground">
                Drafts of this month are counted again, and changes typed on
                them are replaced. Paid payslips stay as they are.
              </li>
            ) : null}
          </ul>

          <div className="flex items-center justify-between gap-4 rounded-md border p-3">
            <div>
              <Label htmlFor="generate-eid">Include eid bonus</Label>
              <p className="text-xs text-muted-foreground">
                Turn on in the month the eid bonus is paid.
              </p>
            </div>
            <Switch
              id="generate-eid"
              checked={includeEidBonus}
              onCheckedChange={setIncludeEidBonus}
            />
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button onClick={generate} disabled={generatePayroll.isPending}>
            {generatePayroll.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : null}
            Generate
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
