# HUST Pathfinder — Dự đoán Điểm chuẩn Đại học 2027 & Tư vấn Tuyển sinh

**HUST Pathfinder** là nền tảng tư vấn tuyển sinh và dự đoán điểm chuẩn Đại học năm **2027** mang phong cách nhận diện **Đỏ Đô Bách Khoa (`#C8102E`) & Trắng Tinh Khôi (`#FFFFFF`)**, được xây dựng trên chuỗi dữ liệu thực tế **5 năm (2022–2026)**, **Phổ điểm thi tốt nghiệp THPT 2026** của Bộ GD&ĐT và **Thông tư 06/2026/TT-BGDĐT** (hiệu lực 15/02/2026) trên **35 trường đại học · 170 ngành học** toàn quốc (**153 ngành `official_2026`** + **17 ngành `calibrated_2026`**).

## Tính năng chính

1. **Dự đoán Điểm chuẩn 2027 & Xác suất Đỗ (`/api/v1/predict`)**:
   - Dự báo điểm chuẩn **2027** từ chuỗi dữ liệu 5 năm `2022–2026` với trọng số gần nhất `(0.06, 0.10, 0.16, 0.26, 0.42)` kết hợp độ co giãn chỉ tiêu `2026 → 2027`.
   - Hiển thị khoảng tin cậy `[Cận dưới – Cận trên]` theo sai số lịch sử (MAE), mức độ tin cậy (*Rất cao / Trung bình / Thận trọng*), nguồn dữ liệu 2026 (`Công bố 2026` / `Hiệu chỉnh 2026`) và phân tầng xác suất 3 mức chuẩn **HUST Pathfinder**:
     - **An toàn (`HIGH`)**: Xác suất `≥ 70%`
     - **Vừa sức (`MID`)**: Xác suất `40% – 69,9%`
     - **Thử thách (`LOW`)**: Xác suất `< 40%`
   - Ước tính phân vị toàn quốc (`Top X.X%`) dựa trên **Phổ điểm THPT 2026 Bộ GD&ĐT** (`A00` TB `19,41`; `D01` TB `19,01`; `A01` TB `18,41`; `C00` TB `17,23`; `B00` TB `16,69`, cùng `D07, A02, D14`).

2. **Quy đổi Điểm Đa phương thức & Quy chế Thông tư 06/2026/TT-BGDĐT (`/api/v1/score/convert`)**:
   - Áp dụng chính xác công thức giảm tuyến tính điểm ưu tiên từ ngưỡng **22,5 điểm**:
     `Điểm ưu tiên thực nhận = [(30 - Tổng điểm) / 7,5] × Mức điểm ưu tiên quy định`
   - Quy đổi bách phân vị giữa **THPT 2026**, **ĐGNL ĐHQG Hà Nội (HSA 2026 /150)**, **ĐGNL ĐHQG TP.HCM (V-ACT 2026 /1200)**, **ĐGTD ĐH Bách khoa HN (TSA 2026 /100)**, **Học bạ 6 học kỳ (/30)** (kèm cảnh báo ngưỡng sàn THPT `15,0/30` chính thức / `16,0/30` tham khảo an toàn) và **IELTS (5.0 – 8.5+)** (tuân thủ nguyên tắc không tính lặp, trần điểm cộng chứng chỉ ngoại ngữ `≤ 1,5/30`, tổng điểm cộng `≤ 3,0/30`).

3. **Hướng nghiệp Holland RIASEC & Cố vấn AI HUST Pathfinder (`/api/v1/career/*`, `/api/v1/advisor/chat`)**:
   - Trắc nghiệm 18 câu chuẩn Holland RIASEC (`R, I, A, S, E, C`), biểu đồ radar 6 trục, lộ trình phát triển đến 2030 và gợi ý ngành theo điểm phù hợp tổng hợp (`50%` Holland + `30%` khả năng đỗ 2027 + `20%` học phí & khu vực).
   - **Cố vấn AI HUST Pathfinder** cục bộ truy xuất trực tiếp dữ liệu tuyển sinh `2022–2026` và Thông tư `06/2026/TT-BGDĐT` (không suy diễn số liệu ảo).

4. **Tối ưu Nguyện vọng & So sánh Ngành 6 năm 2022–2027 (`/api/v1/wishlist/optimize`, `/api/v1/compare`)**:
   - Tự động sắp xếp nguyện vọng theo thuật toán lọc ảo Bộ GD&ĐT (**Thử thách → Vừa sức → An toàn**), kiểm tra giới hạn **tối đa 15 nguyện vọng** và quy tắc **Sư phạm NV1–NV5** theo Thông tư 06/2026/TT-BGDĐT, tính xác suất đỗ tổng hợp và gợi ý bổ sung ngành an toàn.
   - So sánh trực quan 2–3 ngành với biểu đồ xu hướng **6 năm (`2022–2027`)**.

5. **Tra cứu UniMap Toàn quốc (`/api/v1/universities`, `/api/v1/majors/{id}`)**:
   - Tìm kiếm tiếng Việt không dấu (ví dụ `"bach khoa"` trả về ĐH Bách khoa HN, ĐH Bách khoa TP.HCM, ĐH Bách khoa Đà Nẵng) và lọc đa tiêu chí theo Miền, Nhóm ngành, Khối thi, Loại trường, Phân khúc (`Top 1 / Top 2 / Top 3`), Điểm chuẩn dự báo 2027 và Học phí.

## Yêu cầu hệ thống & Khởi chạy

- Python `3.10+` với `fastapi`, `uvicorn`, `pydantic`.
- Khởi chạy máy chủ (mặc định `http://127.0.0.1:8000`):

```bash
python d:\Antigravity_prj\HUST_Pathfinder\run.py
```

Sau đó mở trình duyệt tại `http://127.0.0.1:8000` (tài liệu OpenAPI tại `http://127.0.0.1:8000/docs`).

## Triển khai trực tuyến (GitHub Pages — Chạy tĩnh 24/7)

Dự án tích hợp sẵn bộ máy tính phía trình duyệt (`frontend/js/local_engine.js`) và cơ chế tự động chuyển đổi (`frontend/js/api.js`) để chạy **100% tính năng trên GitHub Pages** mà không cần backend server, đồng thời giữ nguyên FastAPI khi chạy cục bộ:

- Workflow tự động: `.github/workflows/deploy-pages.yml` (đóng gói `frontend/` + `backend/data/*.json` và xuất bản lên GitHub Pages khi push lên `main`).
- Kiểm thử tương đương JS ↔ Python: `node tests/test_local_engine.mjs`.

## Chạy kiểm thử tự động

```bash
python -m unittest discover -s d:\Antigravity_prj\HUST_Pathfinder\tests -v
python d:\Antigravity_prj\HUST_Pathfinder\backend\data\validate_data.py
```

## Cấu trúc thư mục

```text
HUST_Pathfinder/
├── backend/
│   ├── data/                # Dữ liệu tuyển sinh chuẩn UTF-8 (35 trường, 170 ngành, 2022–2026)
│   ├── engine/
│   │   ├── score_converter.py
│   │   ├── predictor.py
│   │   └── counselor.py
│   ├── data_loader.py
│   └── main.py              # FastAPI REST API (/api/v1/*) + StaticFiles SPA
├── frontend/                # Giao diện SPA HUST Đỏ Đô & Trắng (HTML/CSS/ES Modules + 6-year SVG Charts)
├── tests/
│   └── test_api.py          # Bộ kiểm thử đơn vị & tích hợp HTTP
├── docs/
│   ├── data_2026_sources.md
│   ├── hust_pathfinder_spec.md
│   └── qa_report.md
├── run.py
└── README.md
```
