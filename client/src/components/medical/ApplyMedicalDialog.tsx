import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { useCreateMedicalClaim } from '@/hooks/useMedical'
import { MedicalDocumentPicker } from '@/components/medical/MedicalDocumentPicker'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { formatMoney } from '@/types/salary.types'
import type { MedicalEmployee } from '@/types/medical.types'

// The "Apply Medical" window of one employee.
//
// The person types the amount. It cannot be more than what is left of the
// yearly limit (gross salary x 1.5). The server checks it again.
//
// employee is null while the window is closed.
export function ApplyMedicalDialog(props: {
  employee: MedicalEmployee | null
  year: number
  onClose: () => void
}) {
  // The boxes give us text, so we keep the text and turn the amount into a
  // number only when we need to count with it.
  const [amountText, setAmountText] = useState('')
  const [claimDate, setClaimDate] = useState('')
  const [note, setNote] = useState('')
  // The files are only on this computer until Submit is pressed.
  const [files, setFiles] = useState<File[]>([])

  const employee = props.employee
  const createClaim = useCreateMedicalClaim()

  // Today as "2026-12-04", the latest day a claim can have.
  const today = new Date().toLocaleDateString('en-CA')

  function closeDialog() {
    setAmountText('')
    setClaimDate('')
    setNote('')
    setFiles([])
    props.onClose()
  }

  // An empty box is not an error yet, we just show nothing.
  const amount = Number(amountText)
  let errorMessage = ''

  if (amountText !== '' && employee) {
    if (isNaN(amount) || amount <= 0) {
      errorMessage = 'The medical amount must be greater than 0'
    } else if (amount > employee.remainingAmount) {
      errorMessage =
        'Only PKR ' +
        formatMoney(employee.remainingAmount) +
        ' is left of the yearly medical limit'
    }
  }

  // A claim needs at least one document and a note.
  const canSubmit =
    amountText !== '' &&
    errorMessage === '' &&
    note.trim() !== '' &&
    files.length > 0 &&
    !createClaim.isPending

  function submitClaim() {
    if (!employee || !canSubmit) {
      return
    }

    createClaim.mutate(
      {
        employeeId: employee._id,
        amount: amount,
        claimDate: claimDate,
        note: note,
        documents: files,
      },
      { onSuccess: () => closeDialog() }
    )
  }

  return (
    <Dialog open={employee !== null} onOpenChange={closeDialog}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Apply Medical Facility</DialogTitle>
          <DialogDescription>
            {employee
              ? employee.name +
                ' can claim up to PKR ' +
                formatMoney(employee.remainingAmount) +
                ' more in ' +
                props.year
              : ''}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="medical-amount">Medical Amount (PKR)</Label>
            <Input
              id="medical-amount"
              type="number"
              min="0"
              step="0.01"
              placeholder="0"
              value={amountText}
              onChange={(event) => setAmountText(event.target.value)}
            />
            {errorMessage ? (
              <p className="text-sm text-destructive">{errorMessage}</p>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="medical-date">Treatment Date</Label>
            <Input
              id="medical-date"
              type="date"
              max={today}
              value={claimDate}
              onChange={(event) => setClaimDate(event.target.value)}
            />
            <p className="text-xs text-muted-foreground">Leave empty to use today.</p>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="medical-note">Note (required)</Label>
            <Input
              id="medical-note"
              maxLength={200}
              placeholder="For example: Dental treatment"
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </div>

          <MedicalDocumentPicker files={files} onChange={setFiles} disabled={createClaim.isPending} />

          {/* The numbers of the year, only shown as text. */}
          {employee ? (
            <div className="rounded-md border border-dashed p-3 text-sm">
              <p>
                Yearly limit (gross x 1.5):{' '}
                <span className="font-semibold">PKR {formatMoney(employee.yearlyLimit)}</span>
              </p>
              <p>
                Already claimed:{' '}
                <span className="font-semibold">PKR {formatMoney(employee.usedAmount)}</span>
              </p>
              <p>
                Left:{' '}
                <span className="font-semibold">PKR {formatMoney(employee.remainingAmount)}</span>
              </p>
            </div>
          ) : null}
        </div>

        <DialogFooter>
          <Button type="button" disabled={!canSubmit} onClick={submitClaim}>
            {createClaim.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Submit
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
