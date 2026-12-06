// Xuất hoạt cảnh xem trước S-09 (LessonPreviewLibrary của AGVS-Simulation) sang AGVS_Web/public/media/previews.
// Chạy trong Unity Editor (không Play) qua Unity MCP RunCommand, hoặc chép thành script Editor tạm. Không sửa asset nào của Unity.
// Đầu ra: lesson-previews.json (khoá = mã kịch bản S07-F16D… thay T-07 / G-07 của Unity) + sprites/<id>.png (icon:x → icon-x).
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using AGVS.Training;
using UnityEditor;
using UnityEngine;

internal class CommandScript : IRunCommand
{
    // Unity project ở AGVS-Simulation/AGVS-Simulation-Unity, Web ở AGVS_Web (cùng thư mục AGVS_Project)
    private const string OutDir = "../../AGVS_Web/public/media/previews";

    private static string F(float v) => v.ToString("0.###", CultureInfo.InvariantCulture);
    private static string C(Color c) => "[" + F(c.r) + "," + F(c.g) + "," + F(c.b) + "," + F(c.a) + "]";
    private static string S(string s) => s == null ? "null" : "\"" + s.Replace("\\", "\\\\").Replace("\"", "\\\"").Replace("\n", "\\n") + "\"";

    // T-01…T-10 = S01…S10-F4D, G-01…G-09 = S01…S09-F16D
    private static string Key(string code) => "S" + code.Substring(2) + (code[0] == 'T' ? "-F4D" : "-F16D");

    public void Execute(ExecutionResult result)
    {
        if (EditorApplication.isPlaying) { result.LogError("Đang Play — dừng Play rồi chạy lại."); return; }
        Directory.CreateDirectory(OutDir + "/sprites");
        var sprites = new HashSet<string>();
        var parts = new List<string>();
        // GĐ6: thêm hoạt cảnh riêng theo nhánh, khoá "S05-F16D|Từ TW-01" (Web dùng khi giai đoạn chọn nhánh đó)
        var items = LessonPreviewLibrary.Codes.Select(c => (key: Key(c), script: LessonPreviewLibrary.For(c)))
            .Concat(LessonPreviewLibrary.BranchKeys.Select(b => (key: Key(b.code) + "|" + b.branch, script: LessonPreviewLibrary.ForBranch(b.code, b.branch))));
        foreach (var (key, s) in items)
        {
            var sb = new StringBuilder();
            sb.Append(S(key)).Append(":{\"duration\":").Append(F(s.Duration)).Append(",\"keyTime\":").Append(F(s.KeyTime))
              .Append(",\"ground\":").Append(C(s.Ground)).Append(",\"steps\":[")
              .Append(string.Join(",", s.Steps.Select(x => "[" + F(x.t) + "," + S(x.text) + "]"))).Append("],\"actors\":[");
            sb.Append(string.Join(",", s.Actors.Select(a =>
            {
                if (!string.IsNullOrEmpty(a.Sprite)) sprites.Add(a.Sprite);
                return "{\"sprite\":" + S(a.Sprite) + ",\"text\":" + S(a.Text) + ",\"w\":" + F(a.Size.x) + ",\"h\":" + F(a.Size.y)
                    + ",\"color\":" + C(a.Color) + ",\"pivot\":[" + F(a.Pivot.x) + "," + F(a.Pivot.y) + "],\"parent\":" + a.Parent
                    + ",\"keys\":[" + string.Join(",", a.Keys.Select(k => "[" + F(k.t) + "," + F(k.pose.Pos.x) + "," + F(k.pose.Pos.y) + ","
                        + F(k.pose.Rot) + "," + F(k.pose.Alpha) + "," + F(k.pose.Scale) + "]")) + "]}";
            })));
            parts.Add(sb.Append("]}").ToString());
        }
        File.WriteAllText(OutDir + "/lesson-previews.json", "{" + string.Join(",", parts) + "}", new UTF8Encoding(false));

        var art = AssetDatabase.FindAssets("t:LessonPreviewArt")
            .Select(g => AssetDatabase.LoadAssetAtPath<LessonPreviewArt>(AssetDatabase.GUIDToAssetPath(g))).FirstOrDefault();
        foreach (var id in sprites.Where(i => i != "round"))
        {
            var sp = id.StartsWith("icon:") ? UiIcons.Get(id.Substring(5)) : art != null ? art.Get(id) : null;
            if (sp == null) { result.LogWarning("Thiếu hình " + id); continue; }
            var path = AssetDatabase.GetAssetPath(sp.texture);
            File.Copy(path, OutDir + "/sprites/" + id.Replace("icon:", "icon-") + ".png", true);
        }
        result.Log("Đã xuất {0} hoạt cảnh, {1} hình", parts.Count, sprites.Count);
    }
}
