# Dữ liệu Tuyển sinh Đại học Chính thức 2026 & Nguồn Tham chiếu (Phục vụ Dự báo 2027)

> **Owner**: `@scout`  
> **Scope**: Phổ điểm tốt nghiệp THPT 2026 (Bộ GD&ĐT), Phổ điểm ĐGNL/ĐGTD 2026 (HSA, V-ACT, TSA), Quy chế tuyển sinh theo **Thông tư 06/2026/TT-BGDĐT**, và **Điểm chuẩn đại học chính thức tháng 8/2026** cho **17 trường Đại học khu vực Miền Trung & Miền Nam** (85 mã ngành trong `backend/data/universities.json`).  
> **Consumer**: `@dataset` (hợp nhất cùng 18 trường Miền Bắc vào `backend/data/*.json` cho chu kỳ dự báo **2027**).

---

## 1. Quy chế Tuyển sinh Đại học 2026 — Thông tư 06/2026/TT-BGDĐT

**Nguồn chính thức**: Bộ GD&ĐT (`moet.gov.vn`), Cổng TTĐT Chính phủ (`chinhphu.vn`, `baochinhphu.vn`), Văn bản Pháp luật (`phapluat.gov.vn`), `vnexpress.net`.  
**Hiệu lực**: Từ ngày `15/02/2026`.

| Hạng mục quy định | Quy định chính thức (Thông tư 06/2026/TT-BGDĐT) | Ghi chú triển khai cho `HUST_Pathfinder` |
| :--- | :--- | :--- |
| **Quy đổi tương đương bách phân vị** | Bắt buộc các cơ sở đào tạo sử dụng **phương pháp bách phân vị (Equipercentile equating)** để quy đổi tương đương ngưỡng đầu vào và điểm trúng tuyển giữa các phương thức và tổ hợp xét tuyển. | `mandatory_percentile_equating: true`; đồng bộ trực tiếp với phổ điểm 2026 từng tổ hợp & ĐGNL/ĐGTD. |
| **Xét tuyển Học bạ THPT** | Bắt buộc dùng kết quả học tập **cả 6 học kỳ** (lớp 10, 11, 12); tổ hợp gồm tối thiểu 3 môn, trong đó bắt buộc có **Toán hoặc Ngữ văn** chiếm trọng số **$\ge 1/3$** tổng điểm. | Bắt buộc đạt ngưỡng sàn thi tốt nghiệp THPT kèm theo. |
| **Ngưỡng điểm sàn THPT (nguồn tuyển / học bạ)** | **15,00 / 30 điểm** (tổng 3 môn thi tốt nghiệp THPT theo tổ hợp hoặc Toán + Văn + 1 môn) theo văn bản ban hành chính thức Thông tư 06/2026/TT-BGDĐT *(lưu ý: bản dự thảo trước đó từng đề xuất mốc 16,00/30)*. | Lưu cấu hình rõ trong `priority_rules.regulation_2026` (khuyến nghị giữ trường `hoc_ba_min_thpt_score` rõ nguồn và chú thích mốc 15,00 chính thức / 16,00 tham khảo an toàn). |
| **Số phương thức tuyển sinh tối đa** | Tối đa **5 phương thức tuyển sinh** cho mỗi cơ sở đào tạo (không tính phương thức xét tuyển thẳng theo quy chế). | `max_admission_methods: 5`. |
| **Chứng chỉ ngoại ngữ (IELTS, TOEFL...)** | **Không được tính lặp**: chỉ được dùng để *quy đổi điểm môn Ngoại ngữ* **HOẶC** dùng để *cộng điểm khuyến khích* (không áp dụng đồng thời cả hai). Mức điểm cộng riêng cho chứng chỉ ngoại ngữ tối đa **1,50 / 30 điểm**; **tổng tất cả các loại điểm cộng** (thưởng, xét thưởng, khuyến khích) bị trần ở mức **$\le 3,00 / 30$ điểm** (10% thang 30). | `max_certificate_bonus_30: 3.0` (tổng điểm cộng toàn hồ sơ $\le 3.0$; riêng khuyến khích chứng chỉ ngoại ngữ $\le 1.5$ và không cộng lặp khi đã quy đổi môn Tiếng Anh). |
| **Giới hạn nguyện vọng** | Thí sinh đăng ký tối đa **15 nguyện vọng** trên hệ thống chung của Bộ GD&ĐT (các ngành đào tạo giáo viên chỉ xét từ **NV1 đến NV5**). | Bổ sung cảnh báo trong Module Tối ưu Nguyện vọng khi danh sách vượt 15 NV hoặc ngành Sư phạm nằm sau NV5. |
| **Điểm ưu tiên giảm dần từ 22,5** | Giữ nguyên công thức: với tổng điểm 3 môn $\ge 22,5$, $\text{ĐƯT thực nhận} = \frac{30 - \text{Tổng điểm}}{7,5} \times \text{ĐƯT gốc}$. | Giữ nguyên `taper_threshold: 22.5`, `taper_denominator: 7.5`. |

---

## 2. Phổ điểm Thi tốt nghiệp THPT 2026 (Bộ GD&ĐT) & Phổ điểm ĐGNL / ĐGTD 2026

### 2.1 Thống kê Chính thức 5 Khối Truyền thống + 3 Khối Mở rộng (2026)

**Nguồn**: Bộ GD&ĐT công bố tháng 7/2026 (`vnexpress.net`, `tienphong.vn`, `vietnamnet.vn`, `laodong.vn`, `chinhphu.vn`, `techz.vn`, `hotrotuyensinh.com`).

**Đặc điểm các môn thi THPT 2026**:
- **Toán**: Trung bình `5.65`, trung vị `5.50`, tăng mạnh điểm tuyệt đối với `4.208` điểm 10 (nhưng gần 38% dưới 5.0).
- **Ngữ văn**: Trung bình `6.50`, trung vị `6.75`, đỉnh `7.0`, **0 điểm 10** toàn quốc (đề mở).
- **Vật lý**: Phân hóa mạnh, tỷ lệ $\ge 8.0$ giảm còn `7.86%`.
- **Địa lý**: Giảm sâu, tỷ lệ $\ge 8.0$ chỉ còn `2.8%` (kéo khối C00 giảm mạnh so với 2025 ~19.70).
- **Hóa học & Sinh học**: Ổn định – tích cực ở nhóm điểm cao (B00 có 4/5 thủ khoa 30/30 toàn quốc).
- **Tiếng Anh**: Tiếp tục phân hóa mạnh giữa các vùng miền.

| Khối | Trạng thái | `candidate_count` | `mean` | `median` | `std` | `top_30_count` | Điểm nhấn 2026 chính thức |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **A00** | `official_2026` | `175200` | **19.41** | `19.75` | `3.95` | `1` | Đỉnh phổ `22–23`; 1 thí sinh 30/30 (Bắc Ninh); trung bình cao nhất cả nước |
| **D01** | `official_2026` | `330500` | **19.01** | `19.15` | `3.72` | `0` | Đông thí sinh nhất; đỉnh `18–19`; top 500 từ `~27.0+`, thủ khoa `~29.0` |
| **A01** | `official_2026` | `148500` | **18.41** | `18.65` | `3.88` | `0` | Trung bình `18.41` (giảm nhẹ do Lý & Anh phân hóa); 0 điểm 30/30 |
| **C00** | `official_2026` | `277100` | **17.23** | `17.10` | `3.65` | `0` | Giảm mạnh từ ~19.70 (2025); đỉnh `~15`; chỉ **55** em $\ge 28.0$, **0** em $\ge 29.0$, thủ khoa `28.75` |
| **B00** | `official_2026` | `47200` | **16.69** | `16.50` | `4.25` | `4` | Ít thí sinh nhất nhưng tập trung đỉnh cao: **1.805** em $\ge 27.0$ (Top 3.82%), **875** em $\ge 28.0$ (Top 1.85%), **4** em `30/30` |
| **D07** | `calibrated_2026` | `68000` | **18.55** | `18.75` | `3.80` | `0` | Hiệu chỉnh theo phổ 2026 Toán (5.65) + Hóa (tích cực) + Anh (phân hóa), cao nhẹ hơn A01 |
| **A02** | `calibrated_2026` | `24500` | **17.95** | `18.10` | `3.85` | `0` | Hiệu chỉnh theo Toán + Lý (`>=8` chỉ 7.86%) + Sinh |
| **D14** | `calibrated_2026` | `52000` | **18.15** | `18.30` | `3.60` | `0` | Hiệu chỉnh theo Văn (6.50) + Sử (tăng điểm cao) + Anh (tránh tác động giảm sâu của Địa lý) |

### 2.2 Bảng `percentile_anchors` 2026 Đề xuất cho 8 Khối (`exam_metadata.json`)

Tất cả các giá trị bách phân vị tăng đơn điệu từ `14.0` đến `30.0`, khớp với `mean`, đỉnh phổ và các mốc `>=27`, `>=28`, `30/30` năm 2026:

| Score | A00 | A01 | B00 | C00 | D01 | D07 | A02 | D14 |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `14.0` | `9.5` | `13.2` | `26.8` | `20.5` | `9.8` | `12.4` | `16.0` | `13.5` |
| `15.0` | `14.2` | `19.4` | `35.4` | `29.2` | `14.8` | `18.2` | `23.1` | `20.0` |
| `16.0` | `20.1` | `26.8` | `44.6` | `38.8` | `21.2` | `25.4` | `31.4` | `28.0` |
| `17.0` | `27.3` | `35.4` | `53.8` | `48.9` | `29.4` | `33.9` | `40.7` | `37.4` |
| `18.0` | `35.6` | `44.8` | `62.6` | `59.0` | `39.1` | `43.2` | `50.5` | `47.6` |
| `19.0` | `44.7` | `54.5` | `70.5` | `68.5` | `49.8` | `52.9` | `60.2` | `58.0` |
| `20.0` | `54.2` | `64.0` | `77.3` | `77.0` | `60.8` | `62.6` | `69.4` | `68.0` |
| `21.0` | `63.6` | `72.8` | `82.9` | `84.1` | `71.2` | `71.6` | `77.6` | `76.9` |
| `22.0` | `72.4` | `80.5` | `87.3` | `89.7` | `80.3` | `79.6` | `84.5` | `84.4` |
| `23.0` | `80.2` | `86.8` | `90.6` | `93.8` | `87.7` | `86.2` | `89.9` | `90.2` |
| `24.0` | `86.7` | `91.6` | `93.0` | `96.6` | `93.0` | `91.2` | `93.9` | `94.4` |
| `25.0` | `91.8` | `95.1` | `94.7` | `98.4` | `96.6` | `94.9` | `96.6` | `97.2` |
| `26.0` | `95.5` | `97.5` | `95.6` | `99.4` | `98.7` | `97.4` | `98.3` | `98.8` |
| `27.0` | `97.9` | `98.9` | `96.18` | `99.84` | `99.65` | `98.9` | `99.3` | `99.6` |
| `28.0` | `99.3` | `99.65` | `98.15` | `99.98` | `99.94` | `99.65` | `99.78` | `99.9` |
| `29.0` | `99.88` | `99.95` | `99.65` | `100.0` | `99.99` | `99.95` | `99.96` | `99.99` |
| `30.0` | `100.0` | `100.0` | `100.0` | `100.0` | `100.0` | `100.0` | `100.0` | `100.0` |

### 2.3 Phổ điểm Kỳ thi ĐGNL / ĐGTD Chính thức Năm 2026

| Kỳ thi | Thang điểm | Điểm trung bình 2026 | Độ lệch chuẩn / Trung vị | Thủ khoa 2026 | Mốc phân vị 2026 chính thức | Nguồn |
| :--- | :---: | :---: | :---: | :---: | :--- | :--- |
| **HSA (ĐHQG Hà Nội)** | `/150` | **79.39** | Trung vị `79.0`, `std = 15.0` | **133 / 150** (thấp nhất `19`) | $\ge 105$: `5.18%`; $\ge 100$: `10.11%`; $\ge 90$: `26.19%`; $\ge 80$: `48.77%` | Báo Nhân Dân (`nhandan.vn`) |
| **V-ACT (ĐHQG TP.HCM)** | `/1200` | **680 – 682** | Phân bố chuẩn cân đối | **1.139 / 1200** (đợt 2) | $\ge 900$: `~8%`; $\ge 800$: `~22%`; $\ge 700$: `~42%`; $\ge 600$: `~65%` | `vnexpress.net`, `thuvienphapluat.vn`, `tuyensinh247.com` |
| **TSA (ĐH Bách khoa HN)** | `/100` | **54.96** | ~60.000 lượt thi cả năm | **98.98 / 100** (kỷ lục lịch sử) | $> 90$: `13` thí sinh; $> 80$: `175` thí sinh; $> 70$: `1.577` thí sinh | Báo Nhân Dân (`nhandan.vn`), `vnexpress.net` |

**Gợi ý hiệu chỉnh `conversion_curves` 2026 (quy đổi bách phân vị sang mặt bằng A00/D01 2026)**:
- **HSA 2026**: `80/150` (~51.2%ile) $\approx 19.8$; `90/150` (~73.8%ile) $\approx 22.2$; `100/150` (~89.9%ile) $\approx 24.6$; `105/150` (~94.8%ile) $\approx 25.8$; `115/150` $\approx 27.9$; `125/150` $\approx 29.2$; `133/150` $\approx 29.85$.
- **V-ACT 2026**: `600/1200` (~35%ile) $\approx 17.8$; `700/1200` (~58%ile) $\approx 20.4$; `800/1200` (~78%ile) $\approx 22.8$; `900/1200` (~92%ile) $\approx 25.1$; `980/1200` $\approx 27.3$; `1050/1200` $\approx 28.9$; `1139/1200` $\approx 29.85$.
- **TSA 2026**: `55/100` (~50%ile) $\approx 19.6$; `65/100` $\approx 23.8$; `70/100` (~97.4%ile) $\approx 26.8$; `80/100` (~99.7%ile) $\approx 28.7$; `90/100` $\approx 29.6$; `98.98/100` $\approx 29.95$.

---

## 3. Điểm chuẩn Đại học Tháng 8/2026 — 17 Trường Miền Trung & Miền Nam (85 Mã Ngành)

> **Quy ước gắn nhãn (`cutoff_2026_provenance`)**:
> - `official_2026`: Điểm chuẩn THPT thang 30 công bố chính thức tháng 8/2026, HOẶC điểm thang 100 công bố chính thức có quy đổi tuyến tính `× 0.30` chính thức (như `QST`, `QSC`, `QSK`, `KSA`).
> - `calibrated_2026`: Quy đổi tương đương sang thang 30 THPT từ điểm chuẩn tổng hợp thang 100/V-ACT chính thức (`QSB`, 4 ngành `DTT`) hoặc trung vị dải điểm chuyên ngành chính thức (`DDK-KTXD`). Mọi con số gốc công bố đều được ghi rõ trong cột Ghi chú.

**Tổng hợp nhanh**: **75 / 85** ngành `official_2026` · **10 / 85** ngành `calibrated_2026` (100% bám sát số công bố tháng 8/2026).

---

### A. Khu vực Miền Nam (12 Trường — 60 Mã Ngành)

#### 1. `QSB` — Trường Đại học Bách khoa - ĐHQG TP.HCM
- **`data_source_2026`**: `Công bố điểm chuẩn ĐH Bách khoa TP.HCM tháng 8/2026 (hcmut.edu.vn, VnExpress, Tiền Phong) — Xét tuyển tổng hợp thang 100 (70% ĐGNL + 20% THPT + 10% Học bạ + điểm cộng), quy đổi tham chiếu tương đương thang 30.`

| `major_id` | Tên ngành | `cutoff_2025` | `cutoff_2026` (Thang 30) | Provenance | Điểm gốc 2026 (Thang 100) & Ghi chú |
| :--- | :--- | :---: | :---: | :---: | :--- |
| `QSB-CS` | Khoa học Máy tính | 28.45 | **28.55** | `calibrated_2026` | Chính thức `85.45 / 100` (mã 106, chuẩn; tiếng Anh `84.23`). Không dùng tuyến tính `×0.30` vì công thức tổng hợp 70% V-ACT. |
| `QSB-IC` | Thiết kế Vi mạch (Kỹ thuật Điện - Điện tử) | 27.90 | **28.15** | `calibrated_2026` | Chính thức `84.29 / 100` (nhóm Điện-Điện tử-Vi mạch mã 108; CT tiếng Anh Vi mạch mã 258: `85.51 / 100`). |
| `QSB-MECH` | Kỹ thuật Cơ điện tử | 27.10 | **28.20** | `calibrated_2026` | Chính thức `84.36 / 100` (mã 110, chuẩn; tiếng Anh `82.14`). |
| `QSB-LOG` | Logistics và Quản lý chuỗi cung ứng | 27.40 | **27.55** | `calibrated_2026` | Chính thức `82.40 / 100` (mã 128, Nhóm Logistics & Hệ thống CN). |
| `QSB-CHEM` | Kỹ thuật Hóa học | 25.10 | **26.40** | `calibrated_2026` | Chính thức `79.08 / 100` (mã 114, Nhóm Hóa-Thực phẩm-Sinh học; CT tiếng Anh `69.22`). |

---

#### 2. `QST` — Trường Đại học Khoa học Tự nhiên - ĐHQG TP.HCM
- **`data_source_2026`**: `Công bố điểm chuẩn ĐH KHTN - ĐHQG TP.HCM tháng 8/2026 (vnuhcm.edu.vn, VietNamNet, VnExpress) — Xét tuyển tổng hợp, công bố song song thang 30 và thang 100.`

| `major_id` | Tên ngành | `cutoff_2025` | `cutoff_2026` (Thang 30) | Provenance | Điểm gốc 2026 (Thang 100) & Ghi chú |
| :--- | :--- | :---: | :---: | :---: | :--- |
| `QST-CS-APCS` | Khoa học Máy tính (Chương trình Tiên tiến) | 28.70 | **29.32** | `official_2026` | Chính thức `29.32 / 30` (`97.73 / 100`) — Cao nhất toàn trường 2026. |
| `QST-AI` | Trí tuệ nhân tạo | 28.05 | **28.68** | `official_2026` | Chính thức `28.68 / 30` (`95.60 / 100`). |
| `QST-DS` | Khoa học Dữ liệu | 27.20 | **27.63** | `official_2026` | Chính thức `27.63 / 30` (`92.10 / 100`; CT Tăng cường tiếng Anh `27.48`). |
| `QST-SEMI` | Công nghệ Bán dẫn & Thiết kế Vi mạch | 26.55 | **27.34** | `official_2026` | Chính thức `27.34 / 30` (`91.13 / 100`, ngành Công nghệ bán dẫn). |
| `QST-BIO` | Công nghệ Sinh học Y - Dược | 24.80 | **24.75** | `official_2026` | Chính thức `24.75 / 30` (`82.50 / 100`; CT Tăng cường tiếng Anh `24.10`). |

---

#### 3. `QSC` — Trường Đại học Công nghệ Thông tin - ĐHQG TP.HCM (UIT)
- **`data_source_2026`**: `Công bố điểm chuẩn ĐH CNTT - ĐHQG TP.HCM (UIT) tháng 8/2026 (uit.edu.vn, VnExpress, Veta) — Xét tuyển tổng hợp thang 100 quy đổi thang 30.`

| `major_id` | Tên ngành | `cutoff_2025` | `cutoff_2026` (Thang 30) | Provenance | Điểm gốc 2026 (Thang 100) & Ghi chú |
| :--- | :--- | :---: | :---: | :---: | :--- |
| `QSC-AI` | Trí tuệ nhân tạo | 28.45 | **30.00** | `official_2026` | Chính thức `100.00 / 100` (`30.00 / 30`) — Dấu mốc lịch sử 2026! |
| `QSC-SE` | Kỹ thuật Phần mềm | 27.70 | **24.30** | `official_2026` | Chính thức `81.00 / 100` (`24.30 / 30`). |
| `QSC-ATTT` | An toàn Thông tin | 27.10 | **26.61** | `official_2026` | Chính thức `88.70 / 100` (`26.61 / 30`). |
| `QSC-IC` | Thiết kế Vi mạch | 26.95 | **27.15** | `official_2026` | Chính thức `90.50 / 100` (`27.15 / 30`). |
| `QSC-ECOM` | Thương mại điện tử (Định hướng Công nghệ) | 26.60 | **23.70** | `official_2026` | Chính thức `79.00 / 100` (`23.70 / 30`). |

---

#### 4. `QSK` — Trường Đại học Kinh tế - Luật - ĐHQG TP.HCM (UEL)
- **`data_source_2026`**: `Công bố điểm chuẩn ĐH Kinh tế - Luật (UEL) tháng 8/2026 (Cổng TTĐT Chính phủ chinhphu.vn) — Xét tuyển tổng hợp thang 100, quy đổi tuyến tính ×0.30 sang thang 30.`

| `major_id` | Tên ngành | `cutoff_2025` | `cutoff_2026` (Thang 30) | Provenance | Điểm gốc 2026 (Thang 100) & Ghi chú |
| :--- | :--- | :---: | :---: | :---: | :--- |
| `QSK-ECOM` | Thương mại điện tử | 27.65 | **26.02** | `official_2026` | Chính thức `86.73 / 100` (mã 411 đại trà; CT tiếng Anh `78.36`). |
| `QSK-FINTECH` | Công nghệ Tài chính (Fintech) | 27.20 | **24.76** | `official_2026` | Chính thức `82.54 / 100` (mã 414 đại trà). |
| `QSK-LTMQT` | Luật Thương mại quốc tế | 26.85 | **24.97** | `official_2026` | Chính thức `83.24 / 100` (mã 502 đại trà; CT tiếng Anh `76.72`). |
| `QSK-KDQT` | Kinh doanh quốc tế (Logistics & Ngoại thương) | 27.25 | **26.38** | `official_2026` | Chính thức `87.94 / 100` (mã 408 đại trà; chuyên ngành Logistics quốc tế mã 420: `90.01 / 100` = `27.00 / 30`, cao nhất UEL). |

---

#### 5. `KSA` — Đại học Kinh tế TP. Hồ Chí Minh (UEH)
- **`data_source_2026`**: `Công bố điểm chuẩn ĐH Kinh tế TP.HCM (UEH - mã KSA) tháng 8/2026 (chinhphu.vn, VietNamNet, VnExpress, Thư viện Pháp luật) — Xét tuyển tích hợp thang 100, quy đổi tuyến tính ×0.30 sang thang 30.`

| `major_id` | Tên ngành | `cutoff_2025` | `cutoff_2026` (Thang 30) | Provenance | Điểm gốc 2026 (Thang 100) & Ghi chú |
| :--- | :--- | :---: | :---: | :---: | :--- |
| `KSA-LOG` | Logistics và Quản lý chuỗi cung ứng | 27.35 | **29.10** | `official_2026` | Chính thức `97.00 / 100` (chương trình chuẩn — cao nhất toàn trường UEH; Tiếng Anh toàn phần `94.00`). |
| `KSA-MKT` | Marketing & Truyền thông số | 27.25 | **27.06** | `official_2026` | Chính thức `90.20 / 100` (Marketing chuẩn & Công nghệ Marketing; Tiếng Anh toàn phần `86.30`). |
| `KSA-FIN` | Tài chính - Ngân hàng & Đầu tư | 26.60 | **25.56** | `official_2026` | Chính thức `85.20 / 100` (ngành Tài chính; Tài chính quốc tế `92.50`, Đầu tư tài chính `83.80`, Ngân hàng `80.80`). |
| `KSA-DS` | Khoa học Dữ liệu & Phân tích Kinh doanh | 26.90 | **26.43** | `official_2026` | Chính thức `88.10 / 100` (Khoa học dữ liệu; Phân tích dữ liệu `91.50 / 100`). |
| `KSA-AUD` | Kế toán - Kiểm toán quốc tế | 26.50 | **27.33** | `official_2026` | Chính thức `91.10 / 100` (Kiểm toán; Kế toán ACCA `80.00 / 100`). |

---

#### 6. `YDS` — Đại học Y Dược TP. Hồ Chí Minh
- **`data_source_2026`**: `Công bố điểm chuẩn ĐH Y Dược TP.HCM tháng 8/2026 (Báo SGGP sggp.org.vn, Tuyensinh247) — Điểm thi tốt nghiệp THPT thang 30.`

| `major_id` | Tên ngành | `cutoff_2025` | `cutoff_2026` (Thang 30) | Provenance | Ghi chú chính thức 2026 |
| :--- | :--- | :---: | :---: | :---: | :--- |
| `YDS-YK` | Y khoa (Bác sĩ Đa khoa) | 27.95 | **27.95** | `official_2026` | Khối B00. |
| `YDS-RHM` | Răng - Hàm - Mặt | 27.50 | **27.11** | `official_2026` | Khối B00. |
| `YDS-DUOC` | Dược học | 25.95 | **24.00** | `official_2026` | Khối A00, B00 (`24.00`; tổ hợp D07: `22.50`). |
| `YDS-DD` | Điều dưỡng | 24.20 | **22.25** | `official_2026` | Khối A00, B00 (`22.25`; tổ hợp D07: `21.00`). |

---

#### 7. `SPK` — Trường Đại học Sư phạm Kỹ thuật TP.HCM (nay là ĐH Công nghệ Kỹ thuật TP.HCM - HCMUTE)
- **`data_source_2026`**: `Công bố điểm chuẩn HCMUTE tháng 8/2026 (hcmute.edu.vn, VnExpress, Thư viện Pháp luật) — Thang điểm 30.`

| `major_id` | Tên ngành | `cutoff_2025` | `cutoff_2026` (Thang 30) | Provenance | Ghi chú chính thức 2026 |
| :--- | :--- | :---: | :---: | :---: | :--- |
| `SPK-CNTT` | Công nghệ Thông tin | 26.70 | **24.01** | `official_2026` | Chương trình đào tạo bằng tiếng Việt. |
| `SPK-OTO` | Công nghệ Kỹ thuật Ô tô | 26.35 | **24.57** | `official_2026` | Chương trình đào tạo bằng tiếng Việt. |
| `SPK-IC` | Công nghệ Kỹ thuật Điện tử - Viễn thông (Thiết kế Vi mạch) | 26.50 | **26.12** | `official_2026` | Chuyên ngành Kỹ thuật Thiết kế vi mạch. |
| `SPK-LOG` | Logistics và Quản lý chuỗi cung ứng | 26.20 | **23.90** | `official_2026` | Chương trình đào tạo bằng tiếng Việt. |
| `SPK-SPTA` | Sư phạm Tiếng Anh | 27.60 | **26.42** | `official_2026` | Chương trình đào tạo bằng tiếng Việt. |

---

#### 8. `DTT` — Trường Đại học Tôn Đức Thắng (TDTU)
- **`data_source_2026`**: `Công bố điểm chuẩn ĐH Tôn Đức Thắng ngày 10/8/2026 (VnExpress, Lao Động, chinhphu.vn, Tuyensinh247) — Xét tuyển tổng hợp thang 100 & ĐGNL ĐHQG TP.HCM thang 1200 (quy đổi tham chiếu thang 30 theo chuẩn V-ACT 2026).`

| `major_id` | Tên ngành | `cutoff_2025` | `cutoff_2026` (Thang 30) | Provenance | Điểm gốc 2026 (Thang 100 / V-ACT) & Ghi chú |
| :--- | :--- | :---: | :---: | :---: | :--- |
| `DTT-KDQT` | Kinh doanh quốc tế | 25.40 | **25.80** | `calibrated_2026` | Chính thức `75.70 / 100`; V-ACT chính thức `900.71 / 1200` (tương đương ~25.80 THPT). |
| `DTT-SE` | Kỹ thuật Phần mềm | 25.20 | **22.90** | `calibrated_2026` | Chính thức `68.50 / 100` (A00, D01 `68.10`, A01 `67.00`); V-ACT chính thức `785.65 / 1200`. |
| `DTT-DUOC` | Dược học | 23.85 | **22.35** | `calibrated_2026` | Chính thức `66.00 / 100` (B00; A00 `65.75`); V-ACT chính thức `772.82 / 1200`. |
| `DTT-NNA` | Ngôn ngữ Anh | 24.60 | **26.10** | `calibrated_2026` | Chính thức `76.77 / 100` (D01, D14); V-ACT chính thức `911.52 / 1200`. |
| `DTT-LUAT` | Luật | 23.80 | **20.00** | `official_2026` | Chính thức `20.00 / 30` (THPT quy đổi). |

---

#### 9. `MBS` — Trường Đại học Mở TP. Hồ Chí Minh (OU)
- **`data_source_2026`**: `Công bố điểm chuẩn ĐH Mở TP.HCM tháng 8/2026 (chinhphu.vn, FPT Shop) — Điểm thi tốt nghiệp THPT thang 30 và ĐGNL V-ACT.`

| `major_id` | Tên ngành | `cutoff_2025` | `cutoff_2026` (Thang 30) | Provenance | Điểm V-ACT 2026 & Ghi chú |
| :--- | :--- | :---: | :---: | :---: | :--- |
| `MBS-MKT` | Marketing | 25.00 | **25.00** | `official_2026` | V-ACT 2026: `978 / 1200`. |
| `MBS-LOG` | Logistics và Quản lý chuỗi cung ứng | 24.85 | **24.90** | `official_2026` | V-ACT 2026: `976 / 1200`. |
| `MBS-LKT` | Luật Kinh tế | 24.65 | **23.60** | `official_2026` | V-ACT 2026: `914 / 1200`. |
| `MBS-CNTT` | Công nghệ Thông tin | 24.10 | **21.50** | `official_2026` | V-ACT 2026: `807 / 1200`. |
| `MBS-XH` | Công tác Xã hội & Tâm lý học ứng dụng | 20.15 | **22.50** | `official_2026` | Công tác xã hội `22.50` (V-ACT `858`); ngành Tâm lý học `23.90` (V-ACT `932`). |

---

#### 10. `TCT` — Trường Đại học Cần Thơ (CTU)
- **`data_source_2026`**: `Công bố điểm chuẩn ĐH Cần Thơ tháng 8/2026 (ctu.edu.vn, Báo Hà Tĩnh, Điện Máy Chợ Lớn) — Điểm thi tốt nghiệp THPT thang 30 (cơ sở chính Cần Thơ).`

| `major_id` | Tên ngành | `cutoff_2025` | `cutoff_2026` (Thang 30) | Provenance | Ghi chú chính thức 2026 |
| :--- | :--- | :---: | :---: | :---: | :--- |
| `TCT-SPTA` | Sư phạm Tiếng Anh | 27.25 | **27.06** | `official_2026` | Chương trình đại trà. |
| `TCT-CNTT` | Công nghệ Thông tin | 24.75 | **23.73** | `official_2026` | Cơ sở chính Cần Thơ (Khu Hòa An/Hậu Giang: `17.60`). |
| `TCT-LOG` | Logistics và Quản lý chuỗi cung ứng | 25.15 | **24.32** | `official_2026` | Cơ sở chính Cần Thơ (Khu Sóc Trăng: `17.75`). |
| `TCT-TCNH` | Tài chính - Ngân hàng | 23.40 | **23.97** | `official_2026` | Chương trình đại trà (CLC: `20.85`). |
| `TCT-CDT` | Kỹ thuật Cơ điện tử | 21.50 | **24.22** | `official_2026` | Chương trình đại trà. |
| `TCT-LUAT` | Luật Hành chính - Tư pháp | 19.85 | **23.88** | `official_2026` | Ngành Luật cơ sở chính `23.88` (Luật kinh tế: `24.50`). |

---

#### 11. `DCT` — Trường Đại học Công Thương TP.HCM (HUIT)
- **`data_source_2026`**: `Công bố điểm chuẩn ĐH Công Thương TP.HCM (HUIT) tháng 8/2026 (chinhphu.vn, Tuyensinh247, FPT Shop) — Điểm thi tốt nghiệp THPT thang 30, Học bạ & V-ACT.`

| `major_id` | Tên ngành | `cutoff_2025` | `cutoff_2026` (Thang 30) | Provenance | Điểm V-ACT & Học bạ 2026 |
| :--- | :--- | :---: | :---: | :---: | :--- |
| `DCT-LOG` | Logistics và Quản lý chuỗi cung ứng | 24.50 | **22.50** | `official_2026` | V-ACT `800`, Học bạ `25.25`. |
| `DCT-MKT` | Marketing | 24.30 | **21.75** | `official_2026` | V-ACT `762.5`, Học bạ `24.69`. |
| `DCT-CNTT` | Công nghệ Thông tin | 23.60 | **20.00** | `official_2026` | V-ACT `712.5`, Học bạ `23.38`. |
| `DCT-NNT` | Ngôn ngữ Trung Quốc | 23.50 | **22.50** | `official_2026` | V-ACT `800`, Học bạ `25.25`. |
| `DCT-DT` | Công nghệ Kỹ thuật Điện - Điện tử | 20.00 | **22.00** | `official_2026` | V-ACT `775`, Học bạ `24.88`. |

---

#### 12. `NTT` — Trường Đại học Nguyễn Tất Thành (NTTU)
- **`data_source_2026`**: `Công bố điểm chuẩn ĐH Nguyễn Tất Thành (NTTU) tháng 8/2026 (ntt.edu.vn, chinhphu.vn) — Điểm thi tốt nghiệp THPT thang 30, V-ACT & HSA.`

| `major_id` | Tên ngành | `cutoff_2025` | `cutoff_2026` (Thang 30) | Provenance | Điểm V-ACT & HSA 2026 |
| :--- | :--- | :---: | :---: | :---: | :--- |
| `NTT-YK` | Y khoa | 23.10 | **22.00** | `official_2026` | V-ACT `650`, HSA `85`, Học bạ `23.00`. |
| `NTT-DUOC` | Dược học | 21.15 | **20.00** | `official_2026` | V-ACT `570`, HSA `70`, Học bạ `21.00`. |
| `NTT-CNTT` | Công nghệ Thông tin | 17.40 | **15.00** | `official_2026` | V-ACT `550`, HSA `70`, Học bạ `18.00`. |
| `NTT-TTDPT` | Truyền thông Đa phương tiện | 16.90 | **15.00** | `official_2026` | V-ACT `550`, HSA `70`, Học bạ `18.00`. |
| `NTT-LOG` | Logistics và Quản lý chuỗi cung ứng | 16.80 | **15.00** | `official_2026` | V-ACT `550`, HSA `70`, Học bạ `18.00`. |
| `NTT-QTKD` | Quản trị Kinh doanh | 16.50 | **15.00** | `official_2026` | V-ACT `550`, HSA `70`, Học bạ `18.00`. |

---

### B. Khu vực Miền Trung (5 Trường — 25 Mã Ngành)

#### 13. `DDK` — Trường Đại học Bách khoa - ĐH Đà Nẵng (DUT)
- **`data_source_2026`**: `Công bố điểm chuẩn ĐH Bách khoa - ĐH Đà Nẵng tháng 8/2026 (VietNamNet, Tuyensinh247, CellphoneS) — Điểm thi tốt nghiệp THPT thang 30.`

| `major_id` | Tên ngành | `cutoff_2025` | `cutoff_2026` (Thang 30) | Provenance | Ghi chú chính thức 2026 |
| :--- | :--- | :---: | :---: | :---: | :--- |
| `DDK-DS` | Công nghệ Thông tin (Đặc thù - Khoa học Dữ liệu & AI) | 26.95 | **26.38** | `official_2026` | Chuyên ngành KHDL & AI `26.38` (CT Kỹ sư tài năng: `27.00`). |
| `DDK-IC` | Kỹ thuật Điện tử - Viễn thông (Vi điện tử - Thiết kế Vi mạch) | 26.60 | **26.62** | `official_2026` | Chính thức chuyên ngành Vi điện tử - Thiết kế vi mạch. |
| `DDK-TDH` | Kỹ thuật Điều khiển và Tự động hóa | 25.55 | **26.40** | `official_2026` | Chương trình đại trà `26.40` (CT Kỹ sư tài năng `27.10` — cao nhất toàn trường). |
| `DDK-KTXD` | Kỹ thuật Xây dựng | 19.50 | **21.25** | `calibrated_2026` | Trung vị nhóm chuyên ngành Xây dựng đại trà (`20.00–22.25`; Kỹ sư tài năng `23.72`). |
| `DDK-SH` | Công nghệ Sinh học | 18.70 | **21.25** | `official_2026` | Chương trình đại trà `21.25` (CNSH Y Dược: `22.00`). |

---

#### 14. `DDQ` — Trường Đại học Kinh tế - ĐH Đà Nẵng (DUE)
- **`data_source_2026`**: `Công bố điểm chuẩn ĐH Kinh tế - ĐH Đà Nẵng tháng 8/2026 (chinhphu.vn, Tuyensinh247, CellphoneS) — Điểm thi tốt nghiệp THPT thang 30 và V-ACT.`

| `major_id` | Tên ngành | `cutoff_2025` | `cutoff_2026` (Thang 30) | Provenance | Điểm V-ACT & Xét kết hợp 2026 |
| :--- | :--- | :---: | :---: | :---: | :--- |
| `DDQ-KDQT` | Kinh doanh quốc tế | 26.80 | **25.00** | `official_2026` | THPT chương trình tiêu chuẩn `25.00`; V-ACT `990`; CT Ngoại thương tiếng Anh/Tài năng xét kết hợp `26.00`. |
| `DDQ-MKT` | Marketing (Digital Marketing) | 26.65 | **22.25** | `official_2026` | THPT chương trình tiêu chuẩn `22.25`; V-ACT `872`; Digital Marketing tiếng Anh xét kết hợp `25.00`. |
| `DDQ-TCNH` | Tài chính - Ngân hàng (Fintech & Ngân hàng) | 25.20 | **20.50** | `official_2026` | THPT chương trình tiêu chuẩn `20.50`; V-ACT `790`; bán phần tiếng Anh `22.50`. |
| `DDQ-LKT` | Luật Kinh tế | 25.00 | **20.00** | `official_2026` | THPT chương trình tiêu chuẩn `20.00`; V-ACT `765`; bán phần tiếng Anh `23.00`. |

---

#### 15. `DHH` — Đại học Huế
- **`data_source_2026`**: `Công bố điểm chuẩn Đại học Huế tháng 8/2026 (VTV, VnExpress, Tuyensinh247) — Điểm thi tốt nghiệp THPT thang 30 tại các trường thành viên.`

| `major_id` | Tên ngành | `cutoff_2025` | `cutoff_2026` (Thang 30) | Provenance | Ghi chú chính thức 2026 |
| :--- | :--- | :---: | :---: | :---: | :--- |
| `DHH-YK` | Y khoa (Trường ĐH Y - Dược Huế) | 26.55 | **26.00** | `official_2026` | ĐH Y - Dược Huế. |
| `DHH-DUOC` | Dược học (Trường ĐH Y - Dược Huế) | 24.40 | **21.85** | `official_2026` | ĐH Y - Dược Huế. |
| `DHH-SPTA` | Sư phạm Tiếng Anh (ĐH Ngoại ngữ Huế) | 26.50 | **27.77** | `official_2026` | Dẫn đầu toàn Trường ĐH Ngoại ngữ - ĐH Huế. |
| `DHH-CNTT` | Công nghệ Thông tin (ĐH Khoa học Huế) | 20.50 | **17.50** | `official_2026` | ĐH Khoa học - ĐH Huế. |
| `DHH-LUAT` | Luật (Trường ĐH Luật Huế) | 19.20 | **20.00** | `official_2026` | ĐH Luật - ĐH Huế (Luật & Luật Kinh tế cùng mức `20.00`). |
| `DHH-KT` | Quản trị Kinh doanh (ĐH Kinh tế Huế) | 18.00 | **18.00** | `official_2026` | ĐH Kinh tế - ĐH Huế (CT đào tạo tiếng Anh: `16.00`). |

---

#### 16. `TDV` — Trường Đại học Vinh
- **`data_source_2026`**: `Công bố điểm chuẩn ĐH Vinh tháng 8/2026 (chinhphu.vn, VnExpress, CellphoneS) — Điểm thi tốt nghiệp THPT thang 30.`

| `major_id` | Tên ngành | `cutoff_2025` | `cutoff_2026` (Thang 30) | Provenance | Ghi chú chính thức 2026 |
| :--- | :--- | :---: | :---: | :---: | :--- |
| `TDV-SPT` | Sư phạm Toán học | 27.00 | **25.50** | `official_2026` | Đại trà `25.50` (A00, A01); CT Tài năng `26.50` (cao nhất trường). |
| `TDV-GDTH` | Giáo dục Tiểu học | 26.65 | **24.55** | `official_2026` | Tổ hợp D01 `24.55` (tổ hợp C03: `26.05`). |
| `TDV-CNTT` | Công nghệ Thông tin | 20.60 | **19.50** | `official_2026` | Tổ hợp A00 `19.50` (tổ hợp A01: `18.50`). |
| `TDV-TDH` | Kỹ thuật Điều khiển và Tự động hóa | 18.20 | **21.50** | `official_2026` | Tổ hợp A00 `21.50`. |
| `TDV-TCNH` | Tài chính - Ngân hàng | 17.20 | **20.00** | `official_2026` | Tổ hợp D01 `20.00` (tổ hợp C01: `20.50`). |

---

#### 17. `QNU` — Trường Đại học Quy Nhơn
- **`data_source_2026`**: `Công bố điểm chuẩn ĐH Quy Nhơn tháng 8/2026 (Tuyensinh247) — Điểm thi tốt nghiệp THPT thang 30.`

| `major_id` | Tên ngành | `cutoff_2025` | `cutoff_2026` (Thang 30) | Provenance | Ghi chú chính thức 2026 |
| :--- | :--- | :---: | :---: | :---: | :--- |
| `QNU-SPT` | Sư phạm Toán học | 26.00 | **25.50** | `official_2026` | THPT thang 30. |
| `QNU-AI` | Trí tuệ nhân tạo & Khoa học Dữ liệu | 20.10 | **17.50** | `official_2026` | Ngành Trí tuệ nhân tạo. |
| `QNU-NNA` | Ngôn ngữ Anh | 18.00 | **21.75** | `official_2026` | THPT thang 30. |
| `QNU-KT` | Kế toán | 16.80 | **20.20** | `official_2026` | Kế toán đại trà `20.20` (Kế toán ACCA: `15.00`). |
| `QNU-LOG` | Logistics và Quản lý chuỗi cung ứng | 17.90 | **21.30** | `official_2026` | THPT thang 30. |

---

## 4. Ghi chú Triển khai cho `@dataset`

1. **Mở rộng chuỗi lịch sử 5 năm (`2022–2026`)**: Append `{"year": 2026, "cutoff": <cutoff_2026>, "quota": <quota_2026>}` vào `major.history`, đồng thời thêm `quota_2027` (mặc định ổn định ±0–5% so với `quota_2026`) và `cutoff_2026_provenance`.
2. **Hiệu chỉnh `dgnl_vact_cutoff` / `dgnl_hsa_cutoff`**: Ưu tiên dùng thẳng các mốc V-ACT/HSA 2026 công bố ở trên cho `MBS`, `DCT`, `NTT`, `DTT`, `DDQ`, và chuẩn hóa các trường còn lại theo đường cong bách phân vị HSA/V-ACT/TSA 2026 ở Mục 2.3.
3. **Điểm nổi bật về xu hướng 2025 → 2026**:
   - Nhóm ngành **AI / Vi mạch / Khoa học Máy tính / Logistics Top 1** tiếp tục lập đỉnh (`QSC-AI`: `30.00`, `QST-CS-APCS`: `29.32`, `KSA-LOG`: `29.10`, `BKA-IT-E10`: `29.54`).
   - Mặt bằng **điểm chuẩn THPT đại trà khu vực Trung & Nam** điều chỉnh giảm 1.0–3.0 điểm ở nhiều trường (`SPK`, `DDQ`, `DCT`, `NTT`, `MBS-CNTT`) phản ánh chính xác phổ điểm phân hóa mạnh của kỳ thi THPT 2026 (Lý, Địa, Tiếng Anh phân hóa sâu) và quy định quy đổi bách phân vị theo **Thông tư 06/2026/TT-BGDĐT**.
