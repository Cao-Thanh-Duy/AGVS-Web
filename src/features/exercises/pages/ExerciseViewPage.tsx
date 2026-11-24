import { ArrowLeft, BookOpen, FileText, History, LoaderCircle, Pencil } from 'lucide-react';
import { useNavigate, useParams, useSearchParams } from 'react-router';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/features/portal';
import { StateBox } from '@/shared/components/StateBox';
import { ROUTES } from '@/shared/constants/routes';
import { describeApiError } from '@/shared/utils/apiErrors';
import { cn } from '@/shared/utils/cn';
import { formatDateTime } from '@/shared/utils/format';

import { useExercise, useVersion, useVersionList } from '../api/exercisesApi';
import { ManualReferences } from '../components/ManualReferences';
import { VersionView } from '../components/VersionView';
import { STATUS_LABELS } from '../types';

const TABS = ['content', 'references', 'history'] as const;
type Tab = (typeof TABS)[number];

/**
 * Xem bài tập chỉ đọc (/portal/exercises/:id): Nội dung, Tham chiếu giáo trình, Lịch sử phiên bản. Mặc định mở phiên bản
 * đã duyệt hiện hành (bản học viên đang tập), chưa có thì bản mới nhất; `?version=` mở một phiên bản cụ thể.
 */
export function ExerciseViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const exercise = useExercise(id);
  const versions = useVersionList(id);
  const tab: Tab = TABS.find((t) => t === params.get('tab')) ?? 'content';
  const versionId =
    params.get('version') ?? exercise.data?.currentApprovedVersionId ?? exercise.data?.latestVersion?.id;
  const version = useVersion(versionId ?? undefined);

  function update(next: Record<string, string | null>) {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(next)) {
      if (v === null) p.delete(k);
      else p.set(k, v);
    }
    setParams(p, { replace: true });
  }

  if (exercise.isPending)
    return (
      <StateBox>
        <LoaderCircle className="size-5 animate-spin" aria-hidden /> Đang tải bài tập…
      </StateBox>
    );
  if (exercise.isError) return <StateBox tone="error">{describeApiError(exercise.error)}</StateBox>;
  const e = exercise.data;

  return (
    <>
      <PageHeader
        title={e.name}
        description={`${e.code} · xe ${e.vehicleCode} · ${e.stageCount} giai đoạn`}
        actions={
          <>
            <Button variant="outline" onClick={() => void navigate(ROUTES.exercises)}>
              <ArrowLeft aria-hidden /> Danh sách
            </Button>
            <Button onClick={() => void navigate(`${ROUTES.exercises}/${e.id}/edit`)}>
              <Pencil aria-hidden /> {e.isPredefined ? 'Mở trình soạn' : 'Sửa'}
            </Button>
          </>
        }
      />
      <Tabs value={tab} onValueChange={(t) => update({ tab: t === 'content' ? null : t })}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="content">
              <FileText aria-hidden /> Nội dung
            </TabsTrigger>
            <TabsTrigger value="references">
              <BookOpen aria-hidden /> Tham chiếu giáo trình
            </TabsTrigger>
            <TabsTrigger value="history">
              <History aria-hidden /> Lịch sử
            </TabsTrigger>
          </TabsList>
          {version.data ? (
            <p className="text-sm text-muted-foreground">
              Phiên bản {version.data.versionNumber}{' '}
              <Badge variant="secondary">{STATUS_LABELS[version.data.status]}</Badge>
              {version.data.id === e.currentApprovedVersionId ? ' · đang dùng' : ''}
            </p>
          ) : null}
        </div>

        <TabsContent value="content">
          <div className="rounded-3xl border border-border bg-card p-4 sm:p-6">
            {version.isPending ? (
              <StateBox>
                <LoaderCircle className="size-5 animate-spin" aria-hidden /> Đang tải phiên bản…
              </StateBox>
            ) : version.isError ? (
              <StateBox tone="error">{describeApiError(version.error)}</StateBox>
            ) : (
              <VersionView version={version.data} />
            )}
          </div>
        </TabsContent>

        <TabsContent value="references">
          {versionId ? <ManualReferences versionId={versionId} /> : null}
        </TabsContent>

        <TabsContent value="history">
          <div className="rounded-3xl border border-border bg-card p-2 sm:p-4">
            {versions.isPending ? (
              <StateBox>
                <LoaderCircle className="size-5 animate-spin" aria-hidden /> Đang tải lịch sử…
              </StateBox>
            ) : versions.isError ? (
              <StateBox tone="error">{describeApiError(versions.error)}</StateBox>
            ) : (
              <ul className="grid gap-1">
                {[...versions.data]
                  .sort((a, b) => b.versionNumber - a.versionNumber)
                  .map((v) => (
                    <li key={v.id}>
                      <button
                        type="button"
                        onClick={() => update({ version: v.id, tab: null })}
                        aria-current={v.id === versionId ? 'true' : undefined}
                        className={cn(
                          'grid w-full gap-0.5 rounded-2xl px-4 py-3 text-left text-sm transition-colors sm:grid-cols-[7rem_minmax(0,1fr)_auto] sm:items-center sm:gap-4',
                          v.id === versionId ? 'bg-muted' : 'hover:bg-muted',
                        )}
                      >
                        <span className="font-semibold">Phiên bản {v.versionNumber}</span>
                        <span className="text-muted-foreground">
                          {v.authorUsername ?? '—'}
                          {v.submittedAt ? ` · nộp ${formatDateTime(v.submittedAt)}` : ''}
                          {v.reviewedBy && v.reviewedAt
                            ? ` · ${v.reviewedBy} quyết định ${formatDateTime(v.reviewedAt)}`
                            : ''}
                          {v.returnReason ? ` · trả lại: ${v.returnReason}` : ''}
                        </span>
                        <span>
                          <Badge variant="secondary">{STATUS_LABELS[v.status]}</Badge>
                        </span>
                      </button>
                    </li>
                  ))}
              </ul>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </>
  );
}
