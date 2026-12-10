import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { CarLoanSummary } from '@/components/loans/CarLoanSummary'
import { useCreateLoanRequest } from '@/hooks/useLoanRequests'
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
import { formatMoney } from '@/types/salary.types'
import {
  CAR_DOWN_PAYMENT_PERCENT,
  CAR_LOAN_MONTHS,
  splitCarLoan,
} from '@/types/loanRequest.types'
import type { LoanRequestRules, LoanRequestType } from '@/types/loanRequest.types'

// The window where an employee asks for a loan.
//
// A Manager can also choose "Car Loan". The manager only types the car price:
// the down payment and the monthly installment are counted by the system, and
// the company pays 50% of both (the manager pays the other 50%). A car loan is
// always paid in 60 months (5 years).
//
// The page gives it a new key each time it opens, so the form starts empty.
export function ApplyLoanRequestDialog(props: {
  isOpen: boolean
  rules: LoanRequestRules
  onClose: () => void
}) {
  const [loanType, setLoanType] = useState<LoanRequestType>('normal')
  const [amountText, setAmountText] = useState('')
  const [reason, setReason] = useState('')

  const createRequest = useCreateLoanRequest()

  const amount = Number(amountText)
  const isCar = loanType === 'car'

  // The first problem of the form, or '' when it is fine. An empty box is not
  // shown as an error yet.
  let errorMessage = ''

  if (amountText !== '' && (isNaN(amount) || amount <= 0)) {
    errorMessage = isCar
      ? 'The car price must be greater than 0'
      : 'The loan amount must be greater than 0'
  } else if (!isCar && amountText !== '' && amount > props.rules.maxLoanAmount) {
    errorMessage = 'You cannot take a loan of more than PKR ' + formatMoney(props.rules.maxLoanAmount)
  }

  const isFilled = amountText !== ''
  // The reason is required: spaces alone do not count.
  const hasReason = reason.trim() !== ''
  const canSubmit = isFilled && hasReason && errorMessage === '' && !createRequest.isPending

  // The shares are shown while the manager types the car price.
  let split = null
  if (isCar && isFilled && errorMessage === '') {
    const downPayment = Math.round(amount * CAR_DOWN_PAYMENT_PERCENT) / 100
    split = splitCarLoan(amount, downPayment, CAR_LOAN_MONTHS)
  }

  function submitRequest() {
    if (!canSubmit) {
      return
    }

    createRequest.mutate(
      { loanType: loanType, amount: amount, reason: reason.trim() },
      { onSuccess: () => props.onClose() }
    )
  }

  return (
    <Dialog open={props.isOpen} onOpenChange={props.onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Apply for a Loan</DialogTitle>
          <DialogDescription>
            Your request is answered by the organization. Once it is approved the installments are
            taken from your payslip.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          {/* Only a manager has the second choice. */}
          {props.rules.canApplyCarLoan ? (
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant={isCar ? 'outline' : 'default'}
                onClick={() => setLoanType('normal')}
              >
                Loan
              </Button>
              <Button
                type="button"
                size="sm"
                variant={isCar ? 'default' : 'outline'}
                onClick={() => setLoanType('car')}
              >
                Car Loan
              </Button>
            </div>
          ) : null}

          <div className="flex flex-col gap-2">
            <Label htmlFor="loan-amount">{isCar ? 'Car Price (PKR)' : 'Loan Amount (PKR)'}</Label>
            <Input
              id="loan-amount"
              type="number"
              min="0"
              step="0.01"
              placeholder="0"
              value={amountText}
              onChange={(event) => setAmountText(event.target.value)}
            />
            {!isCar ? (
              <p className="text-xs text-muted-foreground">
                You can take up to PKR {formatMoney(props.rules.maxLoanAmount)}, paid in{' '}
                {props.rules.installmentMonths} equal monthly installments
                {amount > 0 && amount <= props.rules.maxLoanAmount
                  ? ' of PKR ' + formatMoney(amount / props.rules.installmentMonths)
                  : ''}
                .
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                Just type the car price. The company pays 50% and you pay 50%, in{' '}
                {CAR_LOAN_MONTHS} months (5 years).
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="loan-reason">Reason *</Label>
            <Textarea
              id="loan-reason"
              rows={3}
              maxLength={300}
              placeholder="Why do you need this loan?"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </div>

          {errorMessage ? <p className="text-sm text-destructive">{errorMessage}</p> : null}

          {/* The car loan summary: down payment and monthly, split 50 / 50. */}
          {split ? <CarLoanSummary split={split} employeeLabel="You" /> : null}
        </div>

        <DialogFooter>
          <Button type="button" disabled={!canSubmit} onClick={submitRequest}>
            {createRequest.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Send request
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
