import ThemeRegistry from '@/components/ThemeRegistry';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <ThemeRegistry>{children}</ThemeRegistry>;
}
