import { useState } from 'react'
import { useForm } from 'react-hook-form'
import type { UseFormRegisterReturn } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff, KeyRound, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { changeMyPasswordSchema } from '@/validators/auth.schema'
import type { ChangeMyPasswordFormValues } from '@/validators/auth.schema'
import { useChangeMyPassword } from '@/hooks/useAuthMutations'

// A password input with an eye button on the right.
// Clicking the eye switches between hidden dots and the real text.
function PasswordInput(props: {
  id: string
  autoComplete: string
  placeholder?: string
  registration: UseFormRegisterReturn
}) {
  const [isVisible, setIsVisible] = useState(false)

  return (
    <div className="relative">
      <Input
        id={props.id}
        type={isVisible ? 'text' : 'password'}
        autoComplete={props.autoComplete}
        placeholder={props.placeholder}
        className="pr-10"
        {...props.registration}
      />
      <button
        type="button"
        onClick={() => setIsVisible(!isVisible)}
        aria-label={isVisible ? 'Hide password' : 'Show password'}
        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground"
      >
        {isVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  )
}

// The card of the Settings page where any logged in user changes their own
// password. They must type the current password first.
export function ChangePasswordCard() {
  const changePassword = useChangeMyPassword()

  const form = useForm<ChangeMyPasswordFormValues>({
    resolver: zodResolver(changeMyPasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  })

  function onSubmit(values: ChangeMyPasswordFormValues) {
    changePassword.mutate(
      {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      },
      {
        // Empty the three inputs after a successful change.
        onSuccess: () => {
          form.reset()
        },
      }
    )
  }

  const errors = form.formState.errors

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-muted-foreground" />
          Change password
        </CardTitle>
      </CardHeader>

      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="current-password">Current password</Label>
            <PasswordInput
              id="current-password"
              autoComplete="current-password"
              registration={form.register('currentPassword')}
            />
            {errors.currentPassword ? (
              <p className="text-sm text-destructive">{errors.currentPassword.message}</p>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="new-password">New password</Label>
            <PasswordInput
              id="new-password"
              autoComplete="new-password"
              placeholder="At least 6 characters"
              registration={form.register('newPassword')}
            />
            {errors.newPassword ? (
              <p className="text-sm text-destructive">{errors.newPassword.message}</p>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="confirm-password">Confirm new password</Label>
            <PasswordInput
              id="confirm-password"
              autoComplete="new-password"
              registration={form.register('confirmPassword')}
            />
            {errors.confirmPassword ? (
              <p className="text-sm text-destructive">{errors.confirmPassword.message}</p>
            ) : null}
          </div>

          <div>
            <Button type="submit" disabled={changePassword.isPending}>
              {changePassword.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Save password
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
