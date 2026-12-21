import { Redirect } from 'expo-router'

/** `<Route path="*" element={<Navigate to="/" replace />} />` (routing.06). */
export default function NotFound() {
  return <Redirect href="/" />
}
