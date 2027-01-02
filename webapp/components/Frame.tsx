'use client';

import { usePathname } from 'next/navigation';
import { StoreProvider } from '@/lib/store';
import Shell from './Shell';

/** お客さん用のページには、メンバー用のメニューも閲覧コードの画面も出さない */
export default function Frame({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return path === '/' || path.startsWith('/survey') ? <>{children}</> : <StoreProvider><Shell>{children}</Shell></StoreProvider>;
}
