import { useRef } from 'react'
import { Paperclip, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { AttachmentIcon } from '@/components/tasks/AttachmentIcon'
import { formatFileSize, shortFileName } from '@/lib/attachment'
import { checkMedicalFiles, MEDICAL_FILE_ACCEPT } from '@/types/medical.types'

// The "attach documents" field of the medical forms. Nothing is sent here:
// the chosen files are given back with onChange and the form sends them.
export function MedicalDocumentPicker(props: {
  files: File[]
  onChange: (files: File[]) => void
  disabled?: boolean
}) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  function handleFilesChosen(event: React.ChangeEvent<HTMLInputElement>) {
    const chosen = Array.from(event.target.files || [])
    const allFiles = [...props.files, ...chosen]

    const error = checkMedicalFiles(allFiles)

    if (error) {
      toast.error(error)
    } else {
      props.onChange(allFiles)
    }

    // Without this the same file cannot be chosen a second time.
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  function removeFile(indexToRemove: number) {
    props.onChange(props.files.filter((_file, index) => index !== indexToRemove))
  }

  return (
    <div className="flex flex-col gap-2">
      <Label>Documents (required)</Label>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={props.disabled}
          onClick={() => fileInputRef.current?.click()}
        >
          <Paperclip className="h-4 w-4" />
          Attach documents
        </Button>
        <p className="text-xs text-muted-foreground">
          JPG, PNG, PDF, Word, Excel / CSV. Up to 5 files, 10 MB each.
        </p>
      </div>

      {props.files.length > 0 ? (
        <ul className="flex flex-col gap-1">
          {props.files.map((file, index) => (
            <li
              key={file.name + index}
              className="flex items-center gap-2 rounded-md border bg-muted/40 px-2 py-1"
            >
              <AttachmentIcon mimeType={file.type} />
              <span className="text-xs font-medium">{shortFileName(file.name)}</span>
              <span className="text-xs text-muted-foreground">{formatFileSize(file.size)}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="ml-auto h-6 w-6"
                disabled={props.disabled}
                onClick={() => removeFile(index)}
              >
                <X className="h-3 w-3" />
              </Button>
            </li>
          ))}
        </ul>
      ) : null}

      {/* The real input is hidden, the button above opens it. */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={MEDICAL_FILE_ACCEPT}
        className="hidden"
        onChange={handleFilesChosen}
      />
    </div>
  )
}
