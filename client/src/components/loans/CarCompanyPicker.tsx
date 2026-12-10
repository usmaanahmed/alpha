import { useRef, useState } from 'react'
import { Building2, Check, ChevronDown, Loader2, Plus, Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useAddCarCompany } from '@/hooks/useLoanRequests'
import { cn } from '@/lib/utils'
import type { CarCompany } from '@/types/loanRequest.types'

// The "Company" field of the car loan form: a box that opens a panel with a
// search line and the saved companies. When the company is not in the list,
// the last row says "Add ..." and saves it right there.
export function CarCompanyPicker(props: {
  companies: CarCompany[]
  isLoading: boolean
  // The name of the chosen company, '' when nothing is chosen.
  value: string
  onChange: (name: string) => void
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const searchInputRef = useRef<HTMLInputElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  // The panel stays inside the dialog (same idea as the AssigneePicker).
  const [dialog, setDialog] = useState<HTMLElement | null>(null)

  const addCompany = useAddCarCompany()

  function onOpenChange(nextIsOpen: boolean) {
    setIsOpen(nextIsOpen)
    setSearch('')

    if (nextIsOpen) {
      setDialog(triggerRef.current?.closest<HTMLElement>('[data-slot=dialog-content]') || null)
    }
  }

  const typedName = search.trim()
  const text = typedName.toLowerCase()

  // The companies the typed text matches.
  const visible = props.companies.filter((company) => company.name.toLowerCase().includes(text))

  // Show the "Add" row only when no saved company has exactly this name.
  const sameNameExists = props.companies.some((company) => company.name.toLowerCase() === text)
  const canAdd = typedName !== '' && !sameNameExists

  function choose(name: string) {
    props.onChange(name)
    setIsOpen(false)
  }

  // Save the new company, then choose the name the server kept.
  function addTypedCompany() {
    addCompany.mutate(typedName, {
      onSuccess: (company) => choose(company.name),
    })
  }

  // Enter picks the first match, or adds the typed name when nothing matches.
  function onSearchKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter') {
      return
    }

    event.preventDefault()

    if (visible.length > 0) {
      choose(visible[0].name)
    } else if (canAdd) {
      addTypedCompany()
    }
  }

  return (
    <Popover open={isOpen} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <button
          ref={triggerRef}
          type="button"
          className="flex h-10 w-full items-center justify-between gap-2 rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30"
        >
          {props.value ? (
            <span className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-muted-foreground" />
              {props.value}
            </span>
          ) : (
            <span className="text-muted-foreground">Choose or add a company</span>
          )}
          <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        withPortal={false}
        collisionBoundary={dialog ? [dialog] : []}
        collisionPadding={8}
        className="flex max-h-(--radix-popover-content-available-height) w-(--radix-popover-trigger-width) flex-col p-0"
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          searchInputRef.current?.focus()
        }}
      >
        <div className="shrink-0 border-b p-2">
          <div className="relative">
            <Search className="absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              ref={searchInputRef}
              placeholder="Search or type a new company..."
              className="h-8 pl-8"
              maxLength={40}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={onSearchKeyDown}
            />
          </div>
        </div>

        <div className="max-h-56 min-h-0 flex-1 overflow-y-auto p-1">
          {props.isLoading ? (
            <p className="p-3 text-center text-sm text-muted-foreground">Loading companies...</p>
          ) : null}

          {!props.isLoading && visible.length === 0 && !canAdd ? (
            <p className="p-3 text-center text-sm text-muted-foreground">
              No company saved yet. Type a name to add one.
            </p>
          ) : null}

          {visible.map((company) => (
            <button
              key={company._id}
              type="button"
              onClick={() => choose(company.name)}
              className={cn(
                'flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent',
                company.name === props.value && 'bg-accent'
              )}
            >
              <Building2 className="h-4 w-4 text-muted-foreground" />
              <span className="flex-1 truncate">{company.name}</span>
              {company.name === props.value ? <Check className="h-4 w-4 text-primary" /> : null}
            </button>
          ))}

          {canAdd ? (
            <button
              type="button"
              disabled={addCompany.isPending}
              onClick={addTypedCompany}
              className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm font-medium text-primary hover:bg-accent"
            >
              {addCompany.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Add "{typedName}"
            </button>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  )
}
