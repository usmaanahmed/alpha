import { useAuth } from '@/context/AuthContext'
import type { Task, TaskPerson } from '@/types/task.types'
import { formatDate, getStatusLabel } from '@/types/task.types'

// The official WhatsApp logo (lucide has no brand icons, so it is an svg).
// It takes the text colour of the button: green normally, grey with no number.
function WhatsAppLogo() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.3-.15-1.263-.465-2.403-1.485-.888-.795-1.484-1.77-1.66-2.07-.174-.3-.019-.465.13-.615.136-.135.301-.345.451-.523.146-.181.194-.301.297-.496.1-.21.049-.375-.025-.524-.075-.15-.672-1.62-.922-2.206-.24-.584-.487-.51-.672-.51-.172-.015-.371-.015-.571-.015-.2 0-.523.074-.797.359-.273.3-1.045 1.02-1.045 2.475s1.07 2.865 1.219 3.075c.149.195 2.105 3.195 5.1 4.485.714.3 1.27.48 1.704.629.714.227 1.365.195 1.88.121.574-.091 1.767-.721 2.016-1.426.255-.705.255-1.29.18-1.425-.074-.135-.27-.21-.57-.345m-5.446 7.443h-.016c-1.77 0-3.524-.48-5.055-1.38l-.36-.214-3.75.975 1.005-3.645-.239-.375c-.99-1.576-1.516-3.391-1.516-5.26 0-5.445 4.455-9.885 9.942-9.885 2.654 0 5.145 1.035 7.021 2.91 1.875 1.859 2.909 4.35 2.909 6.99-.004 5.444-4.46 9.885-9.935 9.885M20.52 3.449C18.24 1.245 15.24 0 12.045 0 5.463 0 .104 5.334.101 11.893c0 2.096.549 4.14 1.595 5.945L0 24l6.335-1.652c1.746.943 3.71 1.444 5.71 1.447h.006c6.585 0 11.946-5.336 11.949-11.896 0-3.176-1.24-6.165-3.495-8.411" />
    </svg>
  )
}

// Turns a phone number into the digits WhatsApp wants, with the country code.
// Pakistan is the default: "0300 1234567" becomes "923001234567".
function cleanPhoneNumber(phone: string): string {
  // Keep only the digits.
  let digits = phone.replace(/\D/g, '')

  // "0092..." is the same as "+92...".
  if (digits.startsWith('00')) {
    digits = digits.slice(2)
  }

  // A local number starts with 0, so swap it for the Pakistan code 92.
  if (digits.startsWith('0')) {
    digits = '92' + digits.slice(1)
  }

  return digits
}

// The message that is already typed when the chat opens.
// It always uses the status the task has at the moment of the click.
function buildMessage(task: Task): string {
  return (
    'ALPHA EVOLUTION\n' +
    'Task Title: ' + task.title + '\n' +
    'Status: ' + getStatusLabel(task.status) + '\n' +
    'Date: ' + formatDate(task.dueDate)
  )
}

interface TaskWhatsAppButtonProps {
  task: Task
  className?: string
}

// Who gave this task to the current assignee: the last line of the timeline
// says it, and a task that never moved was given by its creator.
function findGiver(task: Task): TaskPerson | null {
  const lastLine = task.assignmentHistory[task.assignmentHistory.length - 1]

  if (lastLine) {
    return lastLine.byEmployee
  }

  return task.assignedByEmployee
}

// A small WhatsApp icon. A wa.me link opens WhatsApp Web on a computer and
// the WhatsApp app on a phone.
//
// The chat that opens is always the OTHER person's:
// - the assignee presses it, so the message goes to the person who gave the task
// - anybody else presses it, so the message goes to the assignee
export function TaskWhatsAppButton(props: TaskWhatsAppButtonProps) {
  const task = props.task
  const { user } = useAuth()

  const iAmTheAssignee =
    !!user?.employeeId && task.assignedTo?._id === user.employeeId

  // Who will receive the message.
  let receiver: TaskPerson | null = task.assignedTo
  if (iAmTheAssignee) {
    receiver = findGiver(task)
  }

  const number = cleanPhoneNumber(receiver?.phone || '')

  function handleClick(event: React.MouseEvent) {
    // Do not open the task detail or start a drag.
    event.stopPropagation()

    if (number === '') {
      // An organization account is not an employee, so it has no phone.
      if (!receiver) {
        window.alert('This task was given by the organization, which has no WhatsApp number.')
        return
      }
      window.alert(receiver.name + ' has no phone number. Add it in the employee details.')
      return
    }

    // Never open a chat with yourself (for example a task you gave to yourself).
    if (user?.employeeId && receiver?._id === user.employeeId) {
      window.alert('This task was assigned by you, so there is nobody else to message.')
      return
    }

    const link =
      'https://wa.me/' + number + '?text=' + encodeURIComponent(buildMessage(task))
    window.open(link, '_blank', 'noopener,noreferrer')
  }

  return (
    <button
      type="button"
      title={number === '' ? 'No WhatsApp number' : 'Share on WhatsApp'}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={handleClick}
      className={
        'flex cursor-pointer items-center ' +
        (number === ''
          ? 'text-muted-foreground/40 '
          : 'text-[#25D366] hover:text-[#1ebe5a] ') +
        (props.className || '')
      }
    >
      <WhatsAppLogo />
    </button>
  )
}
