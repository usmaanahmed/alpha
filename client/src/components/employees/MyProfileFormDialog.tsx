import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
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
import { myProfileSchema } from '@/validators/employee.schema'
import type { MyProfileFormValues } from '@/validators/employee.schema'
import { useUpdateMyProfile } from '@/hooks/useEmployees'
import { EmployeePhotoInput } from './EmployeePhotoInput'
import { CitySelect } from './CitySelect'
import { toDateInputValue } from '@/lib/date'
import type { Employee } from '@/types/employee.types'

// The "My Profile" form. It has only the personal facts of the employee.
// The email, department, role, job title and dates of the job belong to the
// organization, so they are not here.
export function MyProfileFormDialog(props: {
  isOpen: boolean
  employee: Employee
  onClose: () => void
}) {
  const updateMyProfile = useUpdateMyProfile()

  const form = useForm<MyProfileFormValues>({
    resolver: zodResolver(myProfileSchema),
    defaultValues: {
      name: '',
      phone: '',
      qualification: '',
      dateOfBirth: '',
      gender: '',
      address: '',
      city: '',
      photo: null,
    },
  })

  // Every time the dialog opens, fill the form with the saved values.
  useEffect(() => {
    if (!props.isOpen) {
      return
    }

    form.reset({
      name: props.employee.name,
      phone: props.employee.phone || '',
      qualification: props.employee.qualification || '',
      dateOfBirth: toDateInputValue(props.employee.dateOfBirth),
      gender: props.employee.gender,
      address: props.employee.address || '',
      city: props.employee.city || '',
      photo: null,
    })
  }, [props.isOpen, props.employee, form])

  function onSubmit(values: MyProfileFormValues) {
    updateMyProfile.mutate(values, { onSuccess: () => props.onClose() })
  }

  return (
    <Dialog open={props.isOpen} onOpenChange={props.onClose}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit my profile</DialogTitle>
          <DialogDescription>
            You can change your personal details. Your email, department, role
            and job details are managed by your organization.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <EmployeePhotoInput
            currentPhoto={props.employee.photo || ''}
            file={form.watch('photo') || null}
            onChange={(file) => form.setValue('photo', file)}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="my-name">Full name</Label>
              <Input id="my-name" {...form.register('name')} />
              {form.formState.errors.name ? (
                <p className="text-sm text-destructive">
                  {form.formState.errors.name.message}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="my-phone">Phone</Label>
              <Input id="my-phone" {...form.register('phone')} />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="my-qualification">Qualification</Label>
              <Input
                id="my-qualification"
                placeholder="BSc Computer Science"
                {...form.register('qualification')}
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="my-birth">Date of birth</Label>
              <Input id="my-birth" type="date" {...form.register('dateOfBirth')} />
            </div>

            <div className="flex flex-col gap-2">
              <Label>Gender</Label>
              <Select
                value={form.watch('gender') || 'not_set'}
                onValueChange={(value) =>
                  form.setValue(
                    'gender',
                    value === 'not_set'
                      ? ''
                      : (value as MyProfileFormValues['gender'])
                  )
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="not_set">Not set</SelectItem>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="my-city">City</Label>
              <CitySelect
                id="my-city"
                value={form.watch('city') || ''}
                onChange={(city) => form.setValue('city', city)}
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="my-address">Address</Label>
            <Textarea
              id="my-address"
              rows={2}
              placeholder="Street, city, country"
              {...form.register('address')}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={props.onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={updateMyProfile.isPending}>
              {updateMyProfile.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              Save changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
