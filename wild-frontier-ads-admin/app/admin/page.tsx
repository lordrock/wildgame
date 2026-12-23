import { redirect } from 'next/navigation';

export default function AdminEntry() {
  // Keep the dashboard out of the public game UI. Administrators enter it
  // deliberately at /admin and authenticate before seeing any dashboard page.
  redirect('/login');
}
