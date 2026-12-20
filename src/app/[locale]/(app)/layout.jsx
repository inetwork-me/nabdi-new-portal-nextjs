import { ShellRoot } from '@/components/portal/boot/shell-root'

// Every portal page sits in the shell (brief §5d). Static export: the shell reads the localStorage store on the client.
export default function AppLayout({ children }) {
  return <ShellRoot>{children}</ShellRoot>
}
