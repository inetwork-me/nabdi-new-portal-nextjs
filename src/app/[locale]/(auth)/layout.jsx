// Auth pages have no shell (brief §5c, Figma A 2:2): Brand panel + form side (WAVE2_MAP §1.0).
import { AuthFrame } from '@/components/modules/auth/auth-frame'

export default function AuthLayout({ children }) {
  return <AuthFrame>{children}</AuthFrame>
}
