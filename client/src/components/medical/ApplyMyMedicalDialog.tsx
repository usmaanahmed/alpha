import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { useCreateMyMedicalClaim } from '@/hooks/useMedical'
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

// The window where an employee asks for their own medical facility.
// The request waits as "pending" until somebody approves or rejects it.
// The page gives it a new key each time it opens, so the form starts empty.
export function ApplyMyMedicalDialog(props: {
  isOpen: boolean
  year: number
  remainingAmount: number
  onClose: () => void
}) {
  const [amountText, setAmountText] = useState('')
  const [claimDate, setClaimDate] = useState('')
  const [note, setNote] = useState('')
  const [files, setFiles] = useState<File[]>([])

  const createClaim = useCreateMyMedicalClaim()

  // Today as "2026-12-04", the latest day a claim can have.
  const today = new Date().toLocaleDateString('en-CA')

  const amount = Number(amountText)
  let errorMessage = ''

  if (amountText !== '') {
    if (isNaN(amount) || amount <= 0) {
      errorMessage = 'The medical amount must be greater than 0'
    } else if (amount > props.remainingAmount) {
      errorMessage =
        'Only PKR ' + formatMoney(props.remainingAmount) + ' is left of your yearly medical limit'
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
    if (!canSubmit) {
      return
    }

    createClaim.mutate(
      { amount: amount, claimDate: claimDate, note: note, documents: files },
      { onSuccess: () => props.onClose() }
    )
  }

  return (
    <Dialog open={props.isOpen} onOpenChange={props.onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Apply for Medical Facility</DialogTitle>
          <DialogDescription>
            You can claim up to PKR {formatMoney(props.remainingAmount)} more in {props.year}.
            Your request is answered by the organization.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="my-medical-amount">Medical Amount (PKR)</Label>
            <Input
              id="my-medical-amount"
              type="number"
              min="0"
              step="0.01"
              placeholder="0"
              value={amountText}
              onChange={(event) => setAmountText(event.target.value)}
            />
            {errorMessage ? <p className="text-sm text-destructive">{errorMessage}</p> : null}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="my-medical-date">Treatment Date</Label>
            <Input
              id="my-medical-date"
              type="date"
              max={today}
              value={claimDate}
              onChange={(event) => setClaimDate(event.target.value)}
            />
            <p className="text-xs text-muted-foreground">Leave empty to use today.</p>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="my-medical-note">Note (required)</Label>
            <Input
              id="my-medical-note"
              maxLength={200}
              placeholder="For example: Dental treatment"
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </div>

          <MedicalDocumentPicker files={files} onChange={setFiles} disabled={createClaim.isPending} />
        </div>

        <DialogFooter>
          <Button type="button" disabled={!canSubmit} onClick={submitClaim}>
            {createClaim.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Send request
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
