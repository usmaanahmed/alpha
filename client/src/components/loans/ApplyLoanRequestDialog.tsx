import { useState } from 'react'
import { Loader2 } from 'lucide-react'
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
import { splitCarLoan } from '@/types/loanRequest.types'
import type { LoanRequestRules, LoanRequestType } from '@/types/loanRequest.types'

// The window where an employee asks for a loan.
//
// A Manager can also choose "Car Loan": the car price is shared between the
// company and the employee (50% / 50% for the down payment and for every
// monthly installment), and it is paid in at most 60 months (5 years).
//
// The page gives it a new key each time it opens, so the form starts empty.
export function ApplyLoanRequestDialog(props: {
  isOpen: boolean
  rules: LoanRequestRules
  onClose: () => void
}) {
  const [loanType, setLoanType] = useState<LoanRequestType>('normal')
  const [amountText, setAmountText] = useState('')
  const [downPaymentText, setDownPaymentText] = useState('')
  const [monthsText, setMonthsText] = useState('')
  const [reason, setReason] = useState('')

  const createRequest = useCreateLoanRequest()

  const amount = Number(amountText)
  const downPayment = Number(downPaymentText || '0')
  const months = Number(monthsText)
  const isCar = loanType === 'car'

  // The first problem of the form, or '' when it is fine. An empty box is not
  // shown as an error yet.
  let errorMessage = ''

  if (!isCar && amountText !== '') {
    if (isNaN(amount) || amount <= 0) {
      errorMessage = 'The loan amount must be greater than 0'
    } else if (amount > props.rules.maxLoanAmount) {
      errorMessage = 'You cannot take a loan of more than PKR ' + formatMoney(props.rules.maxLoanAmount)
    }
  }

  if (isCar) {
    if (amountText !== '' && (isNaN(amount) || amount <= 0)) {
      errorMessage = 'The car price must be greater than 0'
    } else if (downPaymentText !== '' && (isNaN(downPayment) || downPayment < 0)) {
      errorMessage = 'The down payment cannot be negative'
    } else if (amountText !== '' && downPayment >= amount) {
      errorMessage = 'The down payment must be less than the car price'
    } else if (
      monthsText !== '' &&
      (!Number.isInteger(months) || months < 1 || months > props.rules.maxCarLoanMonths)
    ) {
      errorMessage = 'Choose 1 to ' + props.rules.maxCarLoanMonths + ' months (5 years at most)'
    }
  }

  const isFilled = amountText !== '' && (!isCar || monthsText !== '')
  const canSubmit = isFilled && errorMessage === '' && !createRequest.isPending

  // The shares are shown while the employee types.
  const split = isCar && canSubmit ? splitCarLoan(amount, downPayment, months) : null

  function submitRequest() {
    if (!canSubmit) {
      return
    }

    createRequest.mutate(
      {
        loanType: loanType,
        amount: amount,
        downPayment: isCar ? downPayment : undefined,
        months: isCar ? months : undefined,
        reason: reason,
      },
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
            ) : null}
          </div>

          {isCar ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="loan-down-payment">Down Payment (PKR)</Label>
                  <Input
                    id="loan-down-payment"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0"
                    value={downPaymentText}
                    onChange={(event) => setDownPaymentText(event.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="loan-months">Months (max {props.rules.maxCarLoanMonths})</Label>
                  <Input
                    id="loan-months"
                    type="number"
                    min="1"
                    max={props.rules.maxCarLoanMonths}
                    step="1"
                    placeholder="60"
                    value={monthsText}
                    onChange={(event) => setMonthsText(event.target.value)}
                  />
                </div>
              </div>

              {split ? (
                <div className="rounded-md border border-dashed p-3 text-sm">
                  <p className="mb-1 font-medium">How the car is shared (50% each)</p>
                  <p>
                    Down payment: you PKR {formatMoney(split.employeeDownPayment)}, company PKR{' '}
                    {formatMoney(split.companyDownPayment)}
                  </p>
                  <p>
                    Paid in installments: PKR {formatMoney(split.financedAmount)} (you PKR{' '}
                    {formatMoney(split.employeeFinancedAmount)}, company PKR{' '}
                    {formatMoney(split.companyFinancedAmount)})
                  </p>
                  <p className="mt-1">
                    Every month: you pay{' '}
                    <span className="font-semibold">PKR {formatMoney(split.employeeMonthly)}</span>,
                    the company pays PKR {formatMoney(split.companyMonthly)}
                  </p>
                </div>
              ) : null}
            </>
          ) : null}

          {errorMessage ? <p className="text-sm text-destructive">{errorMessage}</p> : null}

          <div className="flex flex-col gap-2">
            <Label htmlFor="loan-reason">Reason (optional)</Label>
            <Textarea
              id="loan-reason"
              maxLength={300}
              rows={2}
              placeholder="Why do you need this loan?"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </div>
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
