import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { CarLoanSummary } from '@/components/loans/CarLoanSummary'
import { formatMoney } from '@/types/salary.types'
import { splitCarLoan } from '@/types/loanRequest.types'
import type { LoanRequest } from '@/types/loanRequest.types'

// The window that opens when somebody approves a CAR loan.
//
// The employee did not see any down payment or installment when applying.
// The approver types the down payment percent here, and only then the split
// between the company and the employee is shown.
//
// request is null while the window is closed. The page gives it a new key
// every time it opens, so the fields always start empty.
export function CarLoanApproveDialog(props: {
  request: LoanRequest | null
  isPending: boolean
  onConfirm: (downPaymentPercent: number, note: string) => void
  onClose: () => void
}) {
  const [percentText, setPercentText] = useState('')
  const [note, setNote] = useState('')

  const request = props.request
  const percent = Number(percentText)

  // The percent must be more than 0 and less than 100.
  const percentIsValid = percentText !== '' && !isNaN(percent) && percent > 0 && percent < 100

  // Show the split only after a valid percent is typed.
  let split = null
  if (request && percentIsValid) {
    const downPayment = Math.round(request.amount * percent) / 100
    split = splitCarLoan(request.amount, downPayment, request.months)
  }

  let employeeName = 'Employee'
  if (request && request.employee) {
    employeeName = request.employee.name
  }

  return (
    <Dialog open={request !== null} onOpenChange={props.onClose}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Approve car loan</DialogTitle>
          <DialogDescription>
            {request
              ? employeeName +
                ' - ' +
                request.carCompany +
                ' ' +
                request.carName +
                ', price PKR ' +
                formatMoney(request.amount)
              : ''}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="down-payment-percent">Down payment (% of the car price) *</Label>
            <Input
              id="down-payment-percent"
              type="number"
              min="0"
              max="100"
              step="0.01"
              placeholder="e.g. 20"
              value={percentText}
              onChange={(event) => setPercentText(event.target.value)}
            />
            {percentText !== '' && !percentIsValid ? (
              <p className="text-xs text-destructive">
                The percent must be more than 0 and less than 100.
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                The company pays 50% and the employee pays 50% of the down payment and of every
                installment.
              </p>
            )}
          </div>

          {split ? (
            <CarLoanSummary split={split} employeeLabel={employeeName} downPaymentPercent={percent} />
          ) : null}

          <div className="flex flex-col gap-2">
            <Label htmlFor="car-approve-note">Note (optional)</Label>
            <Textarea
              id="car-approve-note"
              maxLength={300}
              rows={2}
              placeholder="For example: Approved for this month"
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={props.onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!percentIsValid || props.isPending}
            onClick={() => props.onConfirm(percent, note.trim())}
          >
            {props.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Approve
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
