// Chụp bản đồ sân đỗ cho W-13 (đường chạy của phiên) từ project Unity AGVS-Simulation, TỰ NHẬN DIỆN mọi thứ:
// - cảnh của từng bài lấy từ ScenarioStates.All (mã Backend → cảnh Unity, kể cả bản 2 / nhánh ĐI–VỀ);
// - cảnh con sân đỗ lấy từ ApronSceneSet của cảnh bài;
// - vùng phủ = khung bao vùng hoạt động: mọi vùng / điểm / tuyến của ApronMap (cảnh con Logic) cộng vật thể đặt trong cảnh bài
//   (tàu bay, dolly, cọc…), thêm lề 60 m, làm tròn 10 m — không lấy cả bãi cỏ / đường băng xa;
// - điểm xuất phát = vị trí xe (IDrivableVehicle: TractorController F4D, TowbarTugController F16D) đặt sẵn trong cảnh bài, để Web chọn đúng cảnh khi một mã có nhiều bản.
// Mỗi cảnh bài chụp cùng tàu bay / dolly / vật cản đặt sẵn trong cảnh đó (xe người lái và UI ẩn đi), thêm một ảnh nền
// chung (chỉ cảnh con) cho phiên không tra được cảnh. Đổi sân đỗ hoặc thêm bài: chạy lại, không sửa tay toạ độ nào.
//
// Chạy trong Unity Editor (không Play) qua Unity MCP RunCommand, hoặc chép thành script Editor tạm. Không sửa / lưu asset nào;
// xong thì mở lại đúng các cảnh đang mở trước đó. Đầu ra PNG + apron-maps.json ở tools/apron-maps/out, rồi
// `node tools/apron-maps/build.mjs` đổi sang WebP vào public/media/images/results/maps (xem README cùng thư mục).
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using AGVS.Scenarios;
using AGVS.Scenarios.Apron;
using AGVS.Vehicles;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;

internal class CommandScript : IRunCommand
{
    // Unity project ở AGVS-Simulation/AGVS-Simulation-Unity, Web ở AGVS_Web (cùng thư mục AGVS_Project)
    private const string OutDir = "../../AGVS_Web/tools/apron-maps/out";
    private const float PxPerM = 6f;   // độ nét bản đồ (Duy 27/11: nét hơn bản 3 px / m)
    private const int MaxSide = 8000;  // sân đỗ to hơn thì giảm px / m cho vừa (WebP tối đa 16383)
    private const string BaseKey = "_base";

    private static string F(float v) => v.ToString("0.##", CultureInfo.InvariantCulture);
    private static string S(string s) => s == null ? "null" : "\"" + s.Replace("\\", "\\\\").Replace("\"", "\\\"") + "\"";
    // mã Backend S07-F16D-PushbackA320 → khoá S07-F16D (Web tra theo khoá này, như hoạt cảnh xem trước)
    private static string Key(string code) => string.Join("-", code.Split('-').Take(2));

    public void Execute(ExecutionResult result)
    {
        if (EditorApplication.isPlaying) { result.LogError("Đang Play — dừng Play rồi chạy lại."); return; }
        for (var i = 0; i < SceneManager.sceneCount; i++)
            if (SceneManager.GetSceneAt(i).isDirty) { result.LogError("Có cảnh chưa lưu (" + SceneManager.GetSceneAt(i).name + ") — lưu hoặc huỷ thay đổi rồi chạy lại."); return; }

        var setup = EditorSceneManager.GetSceneManagerSetup();
        Directory.CreateDirectory(OutDir);
        var maps = new List<string>();
        var scenarios = new List<string>();
        try
        {
            // cảnh bài → các định nghĩa dùng cảnh đó
            var byScene = ScenarioStates.All.Where(d => !string.IsNullOrEmpty(d.Scene)).GroupBy(d => d.Scene).ToList();
            string baseParts = null;
            foreach (var group in byScene)
            {
                var path = ScenePath(group.Key);
                if (path == null) { result.Log("Bỏ qua {0}: không thấy file cảnh", group.Key); continue; }
                var lesson = EditorSceneManager.OpenScene(path, OpenSceneMode.Single);
                var set = lesson.GetRootGameObjects().SelectMany(r => r.GetComponentsInChildren<ApronSceneSet>(true)).FirstOrDefault();
                if (set == null || set.Parts.Count == 0) { result.Log("Bỏ qua {0}: không phải cảnh sân đỗ (không có ApronSceneSet)", group.Key); continue; }
                var parts = set.Parts.Where(p => !string.IsNullOrEmpty(p)).Select(p => (name: p, path: ScenePath(p))).Where(p => p.path != null).ToList();
                foreach (var p in parts) EditorSceneManager.OpenScene(p.path, OpenSceneMode.Additive);

                var moved = PlaceAircraftAtStart(lesson, group);
                if (moved != null) result.Log("{0}: tàu bay đặt ở {1} như lúc vào bài", group.Key, moved);

                var tractor = lesson.GetRootGameObjects().SelectMany(r => r.GetComponentsInChildren<IDrivableVehicle>(true)).OfType<Component>().FirstOrDefault();
                var start = tractor == null ? "null" : "[" + F(tractor.transform.position.x) + "," + F(tractor.transform.position.z) + "]";
                var bounds = AreaBounds(parts.Select(p => SceneManager.GetSceneByName(p.name)), lesson);
                if (bounds == null) { result.Log("Bỏ qua {0}: cảnh con không có renderer nào", group.Key); continue; }
                var (minX, maxX, minZ, maxZ) = bounds.Value;
                var ppm = Mathf.Min(PxPerM, MaxSide / (maxX - minX), MaxSide / (maxZ - minZ));
                var w = Mathf.RoundToInt((maxX - minX) * ppm);
                var h = Mathf.RoundToInt((maxZ - minZ) * ppm);
                var box = "{\"minX\":" + F(minX) + ",\"maxX\":" + F(maxX) + ",\"minZ\":" + F(minZ) + ",\"maxZ\":" + F(maxZ) + "}";

                // ảnh nền chung: chỉ cảnh con (lấy theo bộ cảnh con của bài đầu tiên)
                if (baseParts == null)
                {
                    baseParts = string.Join(",", parts.Select(p => p.name));
                    SetRootsActive(lesson, false);
                    Render(minX, maxX, minZ, maxZ, w, h, Path.Combine(OutDir, BaseKey + ".png"));
                    SetRootsActive(lesson, true);
                    maps.Add(S(BaseKey) + ":{\"bounds\":" + box + ",\"width\":" + w + ",\"height\":" + h + ",\"parts\":" + S(baseParts) + "}");
                }

                // cảnh bài: giữ tàu bay / dolly / vật cản đặt sẵn, ẩn xe người lái và UI
                var hidden = new List<GameObject>();
                foreach (var root in lesson.GetRootGameObjects())
                {
                    foreach (var c in root.GetComponentsInChildren<Canvas>(true)) Hide(c.gameObject, hidden);
                    foreach (var t in root.GetComponentsInChildren<IDrivableVehicle>(true).OfType<Component>()) Hide(t.gameObject, hidden);
                }
                Render(minX, maxX, minZ, maxZ, w, h, Path.Combine(OutDir, group.Key + ".png"));
                foreach (var g in hidden) g.SetActive(true);
                maps.Add(S(group.Key) + ":{\"bounds\":" + box + ",\"width\":" + w + ",\"height\":" + h + ",\"parts\":" + S(string.Join(",", parts.Select(p => p.name))) + "}");

                foreach (var d in group)
                {
                    scenarios.Add("{\"key\":" + S(Key(d.Code)) + ",\"code\":" + S(d.Code) + ",\"variant\":" + S(d.Variant) + ",\"branch\":" + S(d.Branch)
                        + ",\"scene\":" + S(group.Key) + ",\"start\":" + start + "}");
                }
                result.Log("{0}: {1} × {2} px, x {3} … {4}, z {5} … {6}, {7} bài", group.Key, w, h, F(minX), F(maxX), F(minZ), F(maxZ), group.Count());
            }
            var json = "{\"base\":" + S(BaseKey) + ",\"maps\":{" + string.Join(",", maps) + "},\"scenarios\":[" + string.Join(",", scenarios) + "]}";
            File.WriteAllText(Path.Combine(OutDir, "apron-maps.json"), json, new UTF8Encoding(false));
            result.Log("Xong: {0} bản đồ, {1} bài → {2}", maps.Count, scenarios.Count, Path.GetFullPath(OutDir));
        }
        finally
        {
            if (setup.Length > 0) EditorSceneManager.RestoreSceneManagerSetup(setup);
        }
    }

    /// <summary>
    /// Tàu bay bài học dời lúc vào bài (G-13: từ stand 30 ra cuối TW-01; G-09 THÁO: ra cuối PB-01) — cảnh dựng sẵn để tàu bay chỗ khác.
    /// Các nhánh của cảnh có đúng một chỗ đỗ đầu bài đo theo tàu bay (ApronSpots, SpotReference.Aircraft) thì đặt tàu bay vào đó trước khi chụp:
    /// chỗ đỗ là mốc dừng (Source có "StopMark") thì bánh mũi (TowedBody.HitchWorld) trùng mốc như TowingSession.MoveAircraftToStopMark,
    /// còn lại thì gốc tàu bay trùng chỗ đỗ. Hai nhánh đặt tàu bay hai chỗ (G-06 TIẾN / LÙI) thì giữ như cảnh. Không lưu cảnh.
    /// </summary>
    private static string PlaceAircraftAtStart(Scene lesson, IEnumerable<ScenarioStateDef> group)
    {
        var spots = group.Select(d => d.Start?.Spot).Where(s => s != null && s.Reference == SpotReference.Aircraft && s.Yaw.HasValue)
            .GroupBy(s => s.Code).Select(g => g.First()).ToList();
        if (spots.Count != 1) return null;
        var spot = spots[0];
        var ac = lesson.GetRootGameObjects().SelectMany(r => r.GetComponentsInChildren<Transform>(true))
            .FirstOrDefault(t => t.name.StartsWith("PF_Apron_Aircraft_A320", System.StringComparison.Ordinal));
        if (ac == null) return null;
        var rotation = Quaternion.Euler(0f, spot.Yaw.Value, 0f);
        var target = new Vector3(spot.X, ac.position.y, spot.Z);
        var body = ac.GetComponentInChildren<TowedBody>(true) ?? ac.GetComponentInParent<TowedBody>();
        if (body != null && spot.Source != null && spot.Source.Contains("StopMark"))
        {
            var local = Quaternion.Inverse(body.transform.rotation) * (body.HitchWorld - body.transform.position);
            var root = target - rotation * local;
            target = new Vector3(root.x, ac.position.y, root.z);
        }
        if (Vector2.Distance(new Vector2(ac.position.x, ac.position.z), new Vector2(target.x, target.z)) < 0.5f
            && Mathf.Abs(Mathf.DeltaAngle(ac.eulerAngles.y, spot.Yaw.Value)) < 1f) return null;
        ac.SetPositionAndRotation(target, rotation);
        return spot.Code;
    }

    private static string ScenePath(string name) =>
        AssetDatabase.FindAssets("t:Scene " + name).Select(AssetDatabase.GUIDToAssetPath)
            .FirstOrDefault(p => Path.GetFileNameWithoutExtension(p) == name);

    private const float Margin = 60f;

    /// <summary>
    /// Vùng hoạt động: vùng / điểm / tuyến ApronMap ở mọi cảnh con + renderer của cảnh bài (trừ UI, hạt), lề <see cref="Margin"/>.
    /// Sân đỗ chưa có ApronMap thì lấy khung renderer của cảnh con mặt bằng (*Ground*).
    /// </summary>
    private static (float, float, float, float)? AreaBounds(IEnumerable<Scene> parts, Scene lesson)
    {
        var list = parts.Where(s => s.IsValid()).ToList();
        Bounds? b = null;
        void Add(Bounds x) { if (b == null) b = x; else { var y = b.Value; y.Encapsulate(x); b = y; } }
        var roots = list.SelectMany(s => s.GetRootGameObjects()).ToList();
        var logic = roots.SelectMany(r => r.GetComponentsInChildren<ApronZone>(true)).Select(c => c.transform)
            .Concat(roots.SelectMany(r => r.GetComponentsInChildren<ApronMarker>(true)).Select(c => c.transform))
            .Concat(roots.SelectMany(r => r.GetComponentsInChildren<ApronRoute>(true)).SelectMany(c => c.GetComponentsInChildren<Transform>(true)));
        foreach (var t in logic) Add(new Bounds(t.position, Vector3.zero));
        if (b == null)
            foreach (var r in list.Where(s => s.name.Contains("Ground")).SelectMany(s => s.GetRootGameObjects()).SelectMany(g => g.GetComponentsInChildren<Renderer>()))
                if (r.enabled && !(r is ParticleSystemRenderer)) Add(r.bounds);
        foreach (var r in lesson.GetRootGameObjects().SelectMany(g => g.GetComponentsInChildren<Renderer>()))
            if (r.enabled && !(r is ParticleSystemRenderer) && r.GetComponentInParent<Canvas>(true) == null) Add(r.bounds);
        if (b == null) return null;
        float Down(float v) => Mathf.Floor((v - Margin) / 10f) * 10f;
        float Up(float v) => Mathf.Ceil((v + Margin) / 10f) * 10f;
        return (Down(b.Value.min.x), Up(b.Value.max.x), Down(b.Value.min.z), Up(b.Value.max.z));
    }

    private static void Hide(GameObject g, List<GameObject> hidden)
    {
        if (!g.activeSelf) return;
        g.SetActive(false);
        hidden.Add(g);
    }

    private static void SetRootsActive(Scene s, bool on)
    {
        foreach (var r in s.GetRootGameObjects()) if (r.GetComponent<ApronSceneSet>() == null) r.SetActive(on);
    }

    /// <summary>Camera trực giao nhìn thẳng xuống: +x sang phải, +z lên trên — cùng hệ với telemetry phiên tập.</summary>
    private static void Render(float minX, float maxX, float minZ, float maxZ, int w, int h, string file)
    {
        var go = new GameObject("_ApronMapCamera") { hideFlags = HideFlags.HideAndDontSave };
        var rt = new RenderTexture(w, h, 24, RenderTextureFormat.ARGB32) { antiAliasing = 4 };
        try
        {
            var cam = go.AddComponent<Camera>();
            go.transform.SetPositionAndRotation(new Vector3((minX + maxX) / 2f, 800f, (minZ + maxZ) / 2f), Quaternion.Euler(90f, 0f, 0f));
            cam.orthographic = true;
            cam.orthographicSize = (maxZ - minZ) / 2f;
            cam.aspect = (float)w / h;
            cam.nearClipPlane = 1f;
            cam.farClipPlane = 1600f;
            cam.clearFlags = CameraClearFlags.SolidColor;
            cam.backgroundColor = new Color(0.42f, 0.47f, 0.33f);
            cam.targetTexture = rt;
            cam.Render();
            var prev = RenderTexture.active;
            RenderTexture.active = rt;
            var tex = new Texture2D(w, h, TextureFormat.RGB24, false);
            tex.ReadPixels(new Rect(0, 0, w, h), 0, 0);
            tex.Apply();
            RenderTexture.active = prev;
            File.WriteAllBytes(file, tex.EncodeToPNG());
            Object.DestroyImmediate(tex);
        }
        finally
        {
            Object.DestroyImmediate(go);
            rt.Release();
            Object.DestroyImmediate(rt);
        }
    }
}
