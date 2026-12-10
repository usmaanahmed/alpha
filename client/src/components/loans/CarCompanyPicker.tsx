import { useRef, useState } from 'react'
import { Building2, Check, ChevronDown, Loader2, Plus, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useAddCarCompany } from '@/hooks/useLoanRequests'
import { cn } from '@/lib/utils'
import type { CarCompany } from '@/types/loanRequest.types'

// The "Company" field of the car loan form.
//
// The dropdown only searches and chooses from the saved companies. The "+"
// button beside it opens a small window where a new company is saved. After
// saving, the new company is chosen automatically.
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

  // The "add a company" window.
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const addCompany = useAddCarCompany()

  function onOpenChange(nextIsOpen: boolean) {
    setIsOpen(nextIsOpen)
    setSearch('')

    if (nextIsOpen) {
      setDialog(triggerRef.current?.closest<HTMLElement>('[data-slot=dialog-content]') || null)
    }
  }

  const text = search.trim().toLowerCase()

  // The companies the typed text matches.
  const visible = props.companies.filter((company) => company.name.toLowerCase().includes(text))

  function choose(name: string) {
    props.onChange(name)
    setIsOpen(false)
  }

  // Enter picks the first match.
  function onSearchKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter') {
      return
    }

    event.preventDefault()

    if (visible.length > 0) {
      choose(visible[0].name)
    }
  }

  function openAddWindow() {
    setNewName('')
    setIsAddOpen(true)
  }

  // Save the new company, then choose the name the server kept.
  function saveNewCompany() {
    if (newName.trim() === '') {
      return
    }

    addCompany.mutate(newName.trim(), {
      onSuccess: (company) => {
        props.onChange(company.name)
        setIsAddOpen(false)
      },
    })
  }

  return (
    <>
      <div className="flex gap-2">
        <Popover open={isOpen} onOpenChange={onOpenChange}>
          <PopoverTrigger asChild>
            <button
              ref={triggerRef}
              type="button"
              className="flex h-10 min-w-0 flex-1 items-center justify-between gap-2 rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30"
            >
              {props.value ? (
                <span className="flex min-w-0 items-center gap-2">
                  <Building2 className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span className="truncate">{props.value}</span>
                </span>
              ) : (
                <span className="truncate text-muted-foreground">Search a company</span>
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
                  placeholder="Search company..."
                  className="h-8 pl-8"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  onKeyDown={onSearchKeyDown}
                />
              </div>
            </div>

            <div className="max-h-56 min-h-0 flex-1 overflow-y-auto p-1">
              {props.isLoading ? (
                <p className="p-3 text-center text-sm text-muted-foreground">
                  Loading companies...
                </p>
              ) : null}

              {!props.isLoading && visible.length === 0 ? (
                <p className="p-3 text-center text-sm text-muted-foreground">
                  {props.companies.length === 0
                    ? 'No company saved yet. Use the + button to add one.'
                    : 'No company matches this search. Use the + button to add it.'}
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
            </div>
          </PopoverContent>
        </Popover>

        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-10 w-10 shrink-0"
          title="Add a new company"
          onClick={openAddWindow}
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>

      {/* The window that saves a new company. */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Add Company</DialogTitle>
            <DialogDescription>
              The company is saved in your list, so it can be chosen next time.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-2">
            <Label htmlFor="new-car-company">Company name *</Label>
            <Input
              id="new-car-company"
              autoFocus
              maxLength={40}
              placeholder="e.g. Toyota"
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  saveNewCompany()
                }
              }}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              disabled={newName.trim() === '' || addCompany.isPending}
              onClick={saveNewCompany}
            >
              {addCompany.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Save company
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
