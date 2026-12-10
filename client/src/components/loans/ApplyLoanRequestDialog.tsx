import { useState } from 'react'
import {
  Banknote,
  Building2,
  Calendar,
  Car,
  FileText,
  Gauge,
  HandCoins,
  History,
  Loader2,
  Send,
  Sparkles,
} from 'lucide-react'
import { CarLoanSummary } from '@/components/loans/CarLoanSummary'
import { CarCompanyPicker } from '@/components/loans/CarCompanyPicker'
import { useCreateLoanRequest, useCarCompanies } from '@/hooks/useLoanRequests'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { formatMoney } from '@/types/salary.types'
import {
  CAR_DOWN_PAYMENT_PERCENT,
  CAR_LOAN_MONTHS,
  MAX_USED_CAR_AGE,
  splitCarLoan,
} from '@/types/loanRequest.types'
import type {
  CarCondition,
  LoanRequestRules,
  LoanRequestType,
} from '@/types/loanRequest.types'

// A small label with an icon in front of it, used on every field.
function FieldLabel(props: { icon: React.ReactNode; text: string; htmlFor?: string }) {
  return (
    <Label htmlFor={props.htmlFor} className="flex items-center gap-1.5">
      <span className="text-muted-foreground">{props.icon}</span>
      {props.text}
    </Label>
  )
}

// A big clickable card, used for "Loan / Car Loan" and "Brand new / Used".
function ChoiceCard(props: {
  icon: React.ReactNode
  title: string
  subtitle: string
  isSelected: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      className={cn(
        'flex flex-1 items-center gap-3 rounded-xl border p-3 text-left transition-colors',
        props.isSelected
          ? 'border-primary bg-primary/5 ring-1 ring-primary'
          : 'hover:bg-muted/50'
      )}
    >
      <span
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
          props.isSelected ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
        )}
      >
        {props.icon}
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold">{props.title}</span>
        <span className="block truncate text-xs text-muted-foreground">{props.subtitle}</span>
      </span>
    </button>
  )
}

// The window where an employee asks for a loan.
//
// A Manager can also choose "Car Loan". The manager types the car details and
// the car price: the down payment and the monthly installment are counted by
// the system, and the company pays 50% of both (the manager pays the other
// 50%). A car loan is always paid in 60 months (5 years). Once the request is
// approved, the installment is taken from the payslip when payroll is made.
//
// The page gives it a new key each time it opens, so the form starts empty.
export function ApplyLoanRequestDialog(props: {
  isOpen: boolean
  rules: LoanRequestRules
  onClose: () => void
}) {
  const thisYear = new Date().getFullYear()

  const [loanType, setLoanType] = useState<LoanRequestType>('normal')
  const [amountText, setAmountText] = useState('')
  const [reason, setReason] = useState('')

  // The car details.
  const [carName, setCarName] = useState('')
  const [carCompany, setCarCompany] = useState('')
  const [carCondition, setCarCondition] = useState<CarCondition>('new')
  // Used cars only: the model year, kept as text because it comes from a Select.
  const [usedYearText, setUsedYearText] = useState('')
  const [carCcText, setCarCcText] = useState('')

  const createRequest = useCreateLoanRequest()

  const amount = Number(amountText)
  const carCc = Number(carCcText)
  const isCar = loanType === 'car'

  // Only a manager sees the car form, so only then we ask for the companies.
  const companiesQuery = useCarCompanies(props.isOpen && props.rules.canApplyCarLoan)

  // The years a used car can have: this year and 5 years back.
  const usedYears: number[] = []
  for (let year = thisYear; year >= thisYear - MAX_USED_CAR_AGE; year--) {
    usedYears.push(year)
  }

  // A brand new car is always this year's model.
  const carModelYear = carCondition === 'new' ? thisYear : Number(usedYearText)

  // The first problem of the form, or '' when it is fine. An empty box is not
  // shown as an error yet.
  let errorMessage = ''

  if (amountText !== '' && (isNaN(amount) || amount <= 0)) {
    errorMessage = isCar
      ? 'The car price must be greater than 0'
      : 'The loan amount must be greater than 0'
  } else if (!isCar && amountText !== '' && amount > props.rules.maxLoanAmount) {
    errorMessage = 'You cannot take a loan of more than PKR ' + formatMoney(props.rules.maxLoanAmount)
  } else if (isCar && carCcText !== '' && (isNaN(carCc) || carCc <= 0 || carCc > 10000)) {
    errorMessage = 'Please write a valid CC (for example 1300)'
  }

  const isFilled = amountText !== ''
  // The reason is required: spaces alone do not count.
  const hasReason = reason.trim() !== ''

  // A car loan also needs every car field.
  const carIsComplete =
    carName.trim() !== '' &&
    carCompany !== '' &&
    carCcText !== '' &&
    (carCondition === 'new' || usedYearText !== '')

  const canSubmit =
    isFilled &&
    hasReason &&
    errorMessage === '' &&
    (!isCar || carIsComplete) &&
    !createRequest.isPending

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

    if (!isCar) {
      createRequest.mutate(
        { loanType: loanType, amount: amount, reason: reason.trim() },
        { onSuccess: () => props.onClose() }
      )
      return
    }

    createRequest.mutate(
      {
        loanType: loanType,
        amount: amount,
        reason: reason.trim(),
        carName: carName.trim(),
        carCompany: carCompany,
        carCondition: carCondition,
        carModelYear: carModelYear,
        carCc: carCc,
      },
      { onSuccess: () => props.onClose() }
    )
  }

  return (
    <Dialog open={props.isOpen} onOpenChange={props.onClose}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              {isCar ? <Car className="h-6 w-6" /> : <HandCoins className="h-6 w-6" />}
            </span>
            <div>
              <DialogTitle>{isCar ? 'Apply for a Car Loan' : 'Apply for a Loan'}</DialogTitle>
              <DialogDescription>
                {isCar
                  ? 'The installment is taken from your payslip every month once it is approved.'
                  : 'Your request is answered by the organization. Once it is approved the installments are taken from your payslip.'}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex flex-col gap-5">
          {/* Only a manager has the second choice. */}
          {props.rules.canApplyCarLoan ? (
            <div className="flex gap-3">
              <ChoiceCard
                icon={<HandCoins className="h-5 w-5" />}
                title="Loan"
                subtitle={'Up to PKR ' + formatMoney(props.rules.maxLoanAmount)}
                isSelected={!isCar}
                onClick={() => setLoanType('normal')}
              />
              <ChoiceCard
                icon={<Car className="h-5 w-5" />}
                title="Car Loan"
                subtitle="Company pays 50%"
                isSelected={isCar}
                onClick={() => setLoanType('car')}
              />
            </div>
          ) : null}

          {/* ---- The car details ---- */}
          {isCar ? (
            <div className="flex flex-col gap-4 rounded-xl border bg-muted/20 p-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <FieldLabel
                    icon={<Car className="h-4 w-4" />}
                    text="Car Name *"
                    htmlFor="car-name"
                  />
                  <Input
                    id="car-name"
                    maxLength={60}
                    placeholder="e.g. Corolla Altis"
                    value={carName}
                    onChange={(event) => setCarName(event.target.value)}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <FieldLabel icon={<Building2 className="h-4 w-4" />} text="Company *" />
                  <CarCompanyPicker
                    companies={companiesQuery.data || []}
                    isLoading={companiesQuery.isLoading}
                    value={carCompany}
                    onChange={setCarCompany}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <FieldLabel icon={<Sparkles className="h-4 w-4" />} text="Model *" />
                <div className="flex gap-3">
                  <ChoiceCard
                    icon={<Sparkles className="h-5 w-5" />}
                    title="Brand new"
                    subtitle={'Model ' + thisYear}
                    isSelected={carCondition === 'new'}
                    onClick={() => setCarCondition('new')}
                  />
                  <ChoiceCard
                    icon={<History className="h-5 w-5" />}
                    title="Used"
                    subtitle={'Up to ' + MAX_USED_CAR_AGE + ' years old'}
                    isSelected={carCondition === 'used'}
                    onClick={() => setCarCondition('used')}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <FieldLabel icon={<Calendar className="h-4 w-4" />} text="Model Year" />
                  {carCondition === 'new' ? (
                    // Brand new: the year is fixed, so it is only shown.
                    <Input value={thisYear} disabled readOnly />
                  ) : (
                    <Select value={usedYearText} onValueChange={setUsedYearText}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select model year" />
                      </SelectTrigger>
                      <SelectContent>
                        {usedYears.map((year) => (
                          <SelectItem key={year} value={String(year)}>
                            {year}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <FieldLabel
                    icon={<Gauge className="h-4 w-4" />}
                    text="CC *"
                    htmlFor="car-cc"
                  />
                  <Input
                    id="car-cc"
                    type="number"
                    min="0"
                    placeholder="e.g. 1300"
                    value={carCcText}
                    onChange={(event) => setCarCcText(event.target.value)}
                  />
                </div>
              </div>
            </div>
          ) : null}

          <div className="flex flex-col gap-2">
            <FieldLabel
              icon={<Banknote className="h-4 w-4" />}
              text={isCar ? 'Car Price (PKR) *' : 'Loan Amount (PKR) *'}
              htmlFor="loan-amount"
            />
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
                The company pays 50% and you pay 50%, in {CAR_LOAN_MONTHS} months (5 years).
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <FieldLabel
              icon={<FileText className="h-4 w-4" />}
              text="Reason *"
              htmlFor="loan-reason"
            />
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
            {createRequest.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            Send request
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
