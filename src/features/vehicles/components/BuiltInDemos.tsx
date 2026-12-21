/** Một hoạt động của xe / thiết bị có sẵn, đúng như màn Tìm hiểu của bản mô phỏng hiện (Unity xuất vào `explore-parts.json`). */
export interface BuiltInDemo {
  title: string;
  steps: string[];
}

/**
 * Hoạt động của một bộ phận xe có sẵn (Duy 21/12): chỉ liệt kê tên hoạt động và tên từng bước, không phát hoạt cảnh trên Web —
 * muốn xem chuyển động thì mở bản mô phỏng. Hoạt động nằm sẵn trong bản mô phỏng nên không sửa ở đây.
 */
export function BuiltInDemos({ demos }: { demos: readonly BuiltInDemo[] }) {
  return (
    <details>
      <summary className="cursor-pointer text-sm text-muted-foreground">
        Hoạt động <span className="font-mono">{demos.length}</span>
      </summary>
      <div className="mt-3 grid gap-3">
        {demos.length === 0 ? (
          <p className="text-sm text-muted-foreground">Bộ phận này không có hoạt động.</p>
        ) : (
          <ol className="m-0 grid list-none gap-2 p-0">
            {demos.map((d) => (
              <li key={d.title} className="grid gap-2 rounded-2xl border border-border p-3">
                <span className="text-sm font-medium break-words">{d.title}</span>
                <ol className="m-0 grid list-decimal gap-1 pl-5 text-sm marker:text-muted-foreground">
                  {d.steps.map((s, n) => (
                    <li key={n} className="break-words">
                      {s || `Bước ${n + 1}`}
                    </li>
                  ))}
                </ol>
              </li>
            ))}
          </ol>
        )}
        <p className="text-xs text-muted-foreground">
          Web chỉ liệt kê các bước. Muốn xem chuyển động thì mở bản mô phỏng (Tìm hiểu xe).
        </p>
      </div>
    </details>
  );
}
