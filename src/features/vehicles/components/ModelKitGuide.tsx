import { Download } from 'lucide-react';

import { Button } from '@/components/ui/button';

// Bộ cho người dựng model (public/kit): file mẫu, script kiểm tra cùng luật với máy chủ, hướng dẫn một trang
const KIT = `${import.meta.env.BASE_URL}kit/`;
const FILES = [
  { href: 'AGVS_bo_dung_model.zip', label: 'Cả bộ (.zip)' },
  { href: 'Mooc_hang_mau.blend', label: 'File mẫu .blend' },
  { href: 'kiem_tra.py', label: 'kiem_tra.py' },
  { href: 'HUONG_DAN.md', label: 'Hướng dẫn' },
];

const KINDS: [string, string][] = [
  ['door', 'cửa, nắp — cần clip'],
  ['lever', 'cần, tay gạt — cần clip'],
  ['pin', 'chốt — cần clip'],
  ['wheel', 'bánh xe — thêm "axis": "x" (ngang xe), "y" hoặc "z"'],
  ['light', 'đèn'],
  ['group', 'nhóm bộ phận'],
  ['static', 'đứng yên'],
];

/** Cách dựng model theo quy ước clip trạng thái để Lấy cấu trúc từ model tạo sẵn bộ phận và hoạt động. */
export function ModelKitGuide() {
  return (
    <details className="rounded-2xl border border-border p-4 text-sm">
      <summary className="cursor-pointer font-semibold">
        Dựng model trong Blender: tải file mẫu và cách xuất
      </summary>
      <div className="mt-3 grid gap-3">
        <div className="flex flex-wrap gap-2">
          {FILES.map((f) => (
            <Button key={f.href} asChild size="sm" variant="outline">
              <a href={KIT + f.href} download>
                <Download aria-hidden />
                {f.label}
              </a>
            </Button>
          ))}
        </div>
        <ol className="m-0 grid list-decimal gap-2 pl-5">
          <li>
            Mỗi bộ phận là một Empty tên <code>P_&lt;mã&gt;</code> (chữ thường không dấu, số, gạch dưới, 2–32
            ký tự). Mảnh lưới làm con của Empty đó, lồng tối đa 3 cấp. Gốc Empty là bản lề / trục xoay / gốc
            trượt.
          </li>
          <li>
            Empty có Custom Property <code>agvs</code>, Type: Python, ví dụ{' '}
            <code>{'{"name": "Cửa trái", "kind": "door"}'}</code>. Loại:
            <ul className="mt-1 grid list-none gap-0.5 p-0 text-muted-foreground">
              {KINDS.map(([k, v]) => (
                <li key={k}>
                  <code>{k}</code> {v}
                </li>
              ))}
            </ul>
          </li>
          <li>
            Clip: một Action cho mỗi bộ phận, tên = mã. Khung 0 = đóng / hạ / cài, khung cuối = mở / nâng /
            rút. Nội suy Linear (Dope Sheet, phím T). Chỉ đặt khoá trên Empty của bộ phận hoặc mảnh dưới nó.
          </li>
          <li>
            Node gốc của xe có <code>{'{"format": 1, "name": "Tên xe"}'}</code>.
          </li>
          <li>
            Lưu file, sang tab Scripting, mở <code>kiem_tra.py</code>, Run Script. Đạt thì có file{' '}
            <code>.glb</code> cạnh file .blend: tải file đó lên ở đây, rồi bấm Lấy cấu trúc từ model.
          </li>
        </ol>
        <p className="m-0 text-muted-foreground">
          Script xuất đúng cài đặt (glTF Binary, Custom Properties, Animation Actions, Draco) và kiểm cùng
          luật với máy chủ. Giới hạn: 400.000 tam giác, ảnh 2048 × 2048 PNG / JPEG, 50 MB.
        </p>
      </div>
    </details>
  );
}
