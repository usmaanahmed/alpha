import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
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

// The window that opens when somebody presses Approve or Reject.
//
// The note is optional for an approval, but a rejection must say why,
// because the employee reads that sentence.
//
// decision is null while the window is closed. The page gives it a new key
// every time it opens, so the note always starts empty.
export function RequestAnswerDialog(props: {
  decision: 'approve' | 'reject' | null
  // "Ali Khan - car loan of PKR 4,000,000", so the person knows what they answer.
  summary: string
  isPending: boolean
  onConfirm: (note: string) => void
  onClose: () => void
}) {
  const [note, setNote] = useState('')

  const isReject = props.decision === 'reject'
  const noteIsMissing = isReject && note.trim() === ''

  return (
    <Dialog open={props.decision !== null} onOpenChange={props.onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isReject ? 'Reject request' : 'Approve request'}</DialogTitle>
          <DialogDescription>{props.summary}</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-2">
          <Label htmlFor="request-note">
            {isReject ? 'Reason of the rejection' : 'Note (optional)'}
          </Label>
          <Textarea
            id="request-note"
            maxLength={300}
            rows={3}
            placeholder={isReject ? 'The employee will read this' : 'For example: Approved for this month'}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={props.onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            variant={isReject ? 'destructive' : 'default'}
            disabled={noteIsMissing || props.isPending}
            onClick={() => props.onConfirm(note.trim())}
          >
            {props.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {isReject ? 'Reject' : 'Approve'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
