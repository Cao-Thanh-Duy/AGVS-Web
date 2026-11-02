import { Link } from 'react-router';

import { ROUTES } from '@/shared/constants/routes';

import styles from './StatusPage.module.css';

interface StatusPageProps {
  title: string;
  message: string;
}

/** Trang trạng thái đơn giản (404, đang xây dựng…). Portal sẽ có bản shadcn/ui riêng ở CB-2.3. */
export function StatusPage({ title, message }: StatusPageProps) {
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.message}>{message}</p>
      <Link className={styles.link} to={ROUTES.home}>
        Về trang chủ
      </Link>
    </main>
  );
}
