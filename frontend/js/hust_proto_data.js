/**
 * HUST Pathfinder Prototype v1 — Supplementary HUST (BKA) Majors, Compare Metadata (C32),
 * 4-Year Roadmap Data (IT1, IT2, ET1 × 8 Semesters), Mentor Profiles (C62) & Admin Mock Data.
 * Original 35-school JSON files in backend/data and frontend/data remain untouched.
 */

export const HUST_SUPPLEMENTARY_MAJORS = [
  {
    major_id: 'BKA-IT2',
    short_code: 'IT2',
    major_code: '7480106',
    name: 'Kỹ thuật Máy tính (IT2)',
    category: 'CNTT & AI',
    exam_blocks: ['A00', 'A01'],
    quota_2026: 240,
    quota_2027: 240,
    tuition_m: 32.0,
    history: [
      { year: 2022, cutoff: 27.55, quota: 220 },
      { year: 2023, cutoff: 28.29, quota: 230 },
      { year: 2024, cutoff: 28.10, quota: 240 },
      { year: 2025, cutoff: 28.45, quota: 240 },
      { year: 2026, cutoff: 28.72, quota: 240 },
    ],
    dgtd_tsa_cutoff: 81.2,
    holland_codes: ['R', 'I', 'C'],
    career_paths: ['Kỹ sư Hệ thống nhúng / Firmware', 'Kỹ sư IoT & Edge AI', 'Thiết kế Vi mạch số (IC/FPGA)'],
    avg_starting_salary_m: '16 - 30 triệu/tháng',
    demand_trend: 'Rất cao',
    cutoff_2026_provenance: 'calibrated_2026',
  },
  {
    major_id: 'BKA-ET1',
    short_code: 'ET1',
    major_code: '7520207',
    name: 'Kỹ thuật Điện tử - Viễn thông (ET1)',
    category: 'Kỹ thuật & Bán dẫn',
    exam_blocks: ['A00', 'A01'],
    quota_2026: 350,
    quota_2027: 350,
    tuition_m: 28.0,
    history: [
      { year: 2022, cutoff: 26.95, quota: 330 },
      { year: 2023, cutoff: 27.61, quota: 340 },
      { year: 2024, cutoff: 27.92, quota: 350 },
      { year: 2025, cutoff: 28.15, quota: 350 },
      { year: 2026, cutoff: 28.57, quota: 350 },
    ],
    dgtd_tsa_cutoff: 78.5,
    holland_codes: ['R', 'I', 'E'],
    career_paths: ['Kỹ sư Thiết kế Vi mạch (IC/VLSI)', 'Kỹ sư Hệ thống nhúng & IoT', 'Kỹ sư Mạng 5G/6G & RF'],
    avg_starting_salary_m: '15 - 28 triệu/tháng',
    demand_trend: 'Rất cao',
    cutoff_2026_provenance: 'official_2026',
  },
  {
    major_id: 'BKA-EE1',
    short_code: 'EE1',
    major_code: '7520201',
    name: 'Kỹ thuật Điện (EE1)',
    category: 'Kỹ thuật & Bán dẫn',
    exam_blocks: ['A00', 'A01'],
    quota_2026: 300,
    quota_2027: 300,
    tuition_m: 27.0,
    history: [
      { year: 2022, cutoff: 25.60, quota: 280 },
      { year: 2023, cutoff: 26.10, quota: 290 },
      { year: 2024, cutoff: 25.85, quota: 300 },
      { year: 2025, cutoff: 25.95, quota: 300 },
      { year: 2026, cutoff: 25.80, quota: 300 },
    ],
    dgtd_tsa_cutoff: 69.5,
    holland_codes: ['R', 'I'],
    career_paths: ['Kỹ sư Hệ thống Điện & Năng lượng tái tạo', 'Kỹ sư Điện công nghiệp', 'Quản lý Vận hành Lưới điện thông minh'],
    avg_starting_salary_m: '13 - 22 triệu/tháng',
    demand_trend: 'Cao',
    cutoff_2026_provenance: 'calibrated_2026',
  },
  {
    major_id: 'BKA-EM2',
    short_code: 'EM2',
    major_code: '7340101',
    name: 'Quản trị Kinh doanh (EM2)',
    category: 'Kinh tế & Quản trị',
    exam_blocks: ['A00', 'A01', 'D01'],
    quota_2026: 180,
    quota_2027: 180,
    tuition_m: 26.0,
    history: [
      { year: 2022, cutoff: 25.10, quota: 170 },
      { year: 2023, cutoff: 25.45, quota: 175 },
      { year: 2024, cutoff: 25.30, quota: 180 },
      { year: 2025, cutoff: 25.40, quota: 180 },
      { year: 2026, cutoff: 25.25, quota: 180 },
    ],
    dgtd_tsa_cutoff: 67.0,
    holland_codes: ['E', 'C', 'S'],
    career_paths: ['Chuyên viên Phân tích Kinh doanh (BA)', 'Quản trị Sản phẩm (PM)', 'Quản lý Vận hành & Dự án'],
    avg_starting_salary_m: '12 - 20 triệu/tháng',
    demand_trend: 'Ổn định',
    cutoff_2026_provenance: 'calibrated_2026',
  },
];

export const MAJOR_ID_TO_SHORT_CODE = {
  'BKA-IT1': 'IT1',
  'BKA-IT2': 'IT2',
  'BKA-IT-E10': 'IT-E10',
  'BKA-ET1': 'ET1',
  'BKA-EE1': 'EE1',
  'BKA-EE2': 'EE2',
  'BKA-MS2': 'MS2',
  'BKA-ME1': 'ME1',
  'BKA-EM-E14': 'EM-E14',
  'BKA-EM2': 'EM2',
};

export function extractShortCode(major) {
  if (major?.short_code) return major.short_code;
  if (major?.major_id && MAJOR_ID_TO_SHORT_CODE[major.major_id]) {
    return MAJOR_ID_TO_SHORT_CODE[major.major_id];
  }
  const paren = String(major?.name || major?.major_name || '').match(/\(([A-Z0-9-]+)\)/);
  if (paren) return paren[1];
  return String(major?.major_id || '').replace(/^BKA-/, '') || 'HUST';
}

export const HUST_COMPARE_META = {
  IT1: {
    shortCode: 'IT1',
    credits: '132 TC (~40% đại cương & nền tảng / 60% chuyên ngành & đồ án)',
    creditsNum: 132,
    keyDifference: 'Thuần phần mềm, thuật toán, AI/ML, hệ thống phân tán và phát triển ứng dụng quy mô lớn.',
    jobs: 'Software Engineer, AI/ML Engineer, Backend/Cloud Engineer, Data Scientist',
    salary: '20 – 38 triệu/tháng (tham khảo thị trường)',
    scholarship: 'Học bổng KKHT HUST, học bổng doanh nghiệp (Viettel, FPT, Samsung, VNG) & AWS/GCP Cloud.',
  },
  IT2: {
    shortCode: 'IT2',
    credits: '132 TC (~42% đại cương & mạch số / 58% nhúng, kiến trúc & đồ án)',
    creditsNum: 132,
    keyDifference: 'Giao điểm phần cứng – phần mềm: thêm mạch số, vi xử lý, RTOS, FPGA và hệ thống nhúng/IoT.',
    jobs: 'Embedded/Firmware Engineer, IoT & Edge AI Engineer, RTL/FPGA Engineer',
    salary: '16 – 30 triệu/tháng (tham khảo thị trường)',
    scholarship: 'Học bổng KKHT HUST, tài trợ lab bán dẫn/ô tô (Renesas, Bosch, VinFast) & chứng chỉ ARM/Linux.',
  },
  'IT-E10': {
    shortCode: 'IT-E10',
    credits: '136 TC (Chương trình Elitech giảng dạy bằng tiếng Anh)',
    creditsNum: 136,
    keyDifference: 'Hệ tiên tiến Elitech học bằng tiếng Anh, chuyên sâu Khoa học dữ liệu, AI & nghiên cứu quốc tế.',
    jobs: 'AI Research Engineer, Data Scientist, MLOps Engineer, Applied LLM Engineer',
    salary: '22 – 40 triệu/tháng (tham khảo thị trường)',
    scholarship: 'Học bổng trao đổi quốc tế, học bổng lab AI & ưu thế thi chứng chỉ TensorFlow/Azure AI.',
  },
  ET1: {
    shortCode: 'ET1',
    credits: '132 TC (~45% toán-lý-mạch-tín hiệu / 55% vi mạch, RF & đồ án)',
    creditsNum: 132,
    keyDifference: 'Trọng tâm phần cứng, tín hiệu, vi mạch bán dẫn (IC/VLSI), PCB và mạng viễn thông 5G/6G.',
    jobs: 'IC Design/DV Engineer, Hardware/PCB Engineer, Telecom/5G Engineer, Embedded Engineer',
    salary: '15 – 28 triệu/tháng (tham khảo thị trường)',
    scholarship: 'Học bổng ngành bán dẫn quốc gia, học bổng Viettel/Samsung/Intel & chứng chỉ Altium/Cadence.',
  },
  EE1: {
    shortCode: 'EE1',
    credits: '132 TC (~44% đại cương & điện từ / 56% hệ thống điện & thiết bị)',
    creditsNum: 132,
    keyDifference: 'Tập trung hệ thống điện, truyền tải, điện công nghiệp và năng lượng tái tạo (mặt trời, gió).',
    jobs: 'Kỹ sư Hệ thống Điện, Kỹ sư Điện công nghiệp, Năng lượng tái tạo, Smart Grid',
    salary: '13 – 22 triệu/tháng (tham khảo thị trường)',
    scholarship: 'Học bổng KKHT HUST, tài trợ EVN/Schneider/ABB & chứng chỉ an toàn điện công nghiệp.',
  },
  EE2: {
    shortCode: 'EE2',
    credits: '132 TC (~42% nền tảng điều khiển / 58% tự động hóa, PLC & robot)',
    creditsNum: 132,
    keyDifference: 'Mạnh về điều khiển tự động, PLC/SCADA, robot công nghiệp và tự động hóa nhà máy thông minh.',
    jobs: 'Automation Engineer, Robotics Engineer, PLC/SCADA Specialist, Control Engineer',
    salary: '15 – 26 triệu/tháng (tham khảo thị trường)',
    scholarship: 'Học bổng Siemens/Rockwell/ABB/Samsung & cơ hội phòng thí nghiệm Robotics HUST.',
  },
  MS2: {
    shortCode: 'MS2',
    credits: '132 TC (~43% vật lý bán dẫn & hóa lý / 57% vi điện tử & nano)',
    creditsNum: 132,
    keyDifference: 'Đi sâu vật lý chất rắn, chế tạo linh kiện bán dẫn, vật liệu nano và đóng gói vi mạch.',
    jobs: 'Process Engineer, Semiconductor R&D, Yield/Test Engineer, IC Layout Engineer',
    salary: '16 – 30 triệu/tháng (tham khảo thị trường)',
    scholarship: 'Học bổng nhân lực bán dẫn ưu tiên & cơ hội thực tập Hàn Quốc/Nhật Bản/Đài Loan.',
  },
  ME1: {
    shortCode: 'ME1',
    credits: '132 TC (~42% cơ học & CAD / 58% cơ điện tử & điều khiển)',
    creditsNum: 132,
    keyDifference: 'Kết hợp cơ khí chính xác, điện tử và điều khiển máy tự động, CNC, robot sản xuất.',
    jobs: 'Mechatronics Engineer, Mechanical Design (CAD/CAM), Automation System Engineer',
    salary: '14 – 24 triệu/tháng (tham khảo thị trường)',
    scholarship: 'Học bổng KKHT HUST, Denso/Canon/Toyota/VinFast & chứng chỉ SolidWorks/AutoCAD.',
  },
  'EM-E14': {
    shortCode: 'EM-E14',
    credits: '132 TC (Hệ Elitech tiếng Anh, kết hợp kinh tế & dữ liệu)',
    creditsNum: 132,
    keyDifference: 'Chương trình liên ngành phân tích dữ liệu kinh doanh, chuỗi cung ứng số & quản trị vận hành.',
    jobs: 'Business Analyst, Supply Chain Analyst, Logistics Coordinator, Demand Planner',
    salary: '14 – 25 triệu/tháng (tham khảo thị trường)',
    scholarship: 'Học bổng trao đổi quốc tế, hỗ trợ thi chứng chỉ SAP/Google Data Analytics/CSCP.',
  },
  EM2: {
    shortCode: 'EM2',
    credits: '130 TC (~40% đại cương & kinh tế học / 60% quản trị & dự án)',
    creditsNum: 130,
    keyDifference: 'Quản trị doanh nghiệp gắn nền tảng kỹ thuật số đặc thù của Bách khoa Hà Nội.',
    jobs: 'Business Analyst, Product Associate, Project Coordinator, Operations Specialist',
    salary: '12 – 20 triệu/tháng (tham khảo thị trường)',
    scholarship: 'Học bổng KKHT HUST, học bổng khởi nghiệp & chứng chỉ Google Project Management.',
  },
};

export function getCompareMeta(major) {
  const code = extractShortCode(major);
  if (HUST_COMPARE_META[code]) return HUST_COMPARE_META[code];
  return {
    shortCode: code,
    credits: 'Theo Đề án HUST (khoảng 130–136 tín chỉ)',
    creditsNum: 132,
    keyDifference: 'Chương trình đào tạo thuộc Đại học Bách khoa Hà Nội (Theo Đề án HUST).',
    jobs: Array.isArray(major?.career_paths) && major.career_paths.length
      ? major.career_paths.join(', ')
      : 'Theo Đề án HUST',
    salary: major?.avg_starting_salary_m ? `${major.avg_starting_salary_m} (tham khảo)` : 'Theo Đề án HUST',
    scholarship: 'Học bổng khuyến khích học tập HUST & học bổng doanh nghiệp đối tác (Theo Đề án HUST).',
  };
}

export const HUST_STARTER_PROMPTS = [
  'Phân biệt nhanh IT1, IT2 và IT-E10 tại HUST',
  'Điểm A01 25.50 hợp với ngành HUST nào?',
  'Quy đổi TSA & cộng điểm IELTS 5.5–8.0+ ra sao?',
  'Học phí và cơ hội học bổng tại Bách khoa?',
];

export const HUST_MENTORS = [
  {
    id: 'mentor-it1',
    majorCode: 'IT1',
    name: 'Nguyễn Minh Quân',
    role: 'SV năm 3 · Khoa học Máy tính (IT1)',
    school: 'Trường CNTT&TT (SoICT) — HUST',
    focus: 'AI & Data',
    topic: 'Khác biệt IT1/IT-E10, vượt năm 2 DSA & Toán',
    prefillQuestion: 'Em muốn tham vấn Mentor ngành IT1 về: Khác biệt IT1/IT-E10, cách vượt qua năm 2 môn DSA & Toán rời rạc.',
    avatarColor: '#dc2626',
    initials: 'MQ',
  },
  {
    id: 'mentor-it2',
    majorCode: 'IT2',
    name: 'Trần Hoàng Nam',
    role: 'SV năm 4 · Kỹ thuật Máy tính (IT2)',
    school: 'Trường CNTT&TT (SoICT) — HUST',
    focus: 'Embedded / Hệ thống',
    topic: 'Lộ trình nhúng, IoT, đồ án phần cứng',
    prefillQuestion: 'Em muốn tham vấn Mentor ngành IT2 về: Lộ trình học hệ thống nhúng, IoT và chuẩn bị đồ án phần cứng.',
    avatarColor: '#d97706',
    initials: 'HN',
  },
  {
    id: 'mentor-et1',
    majorCode: 'ET1',
    name: 'Lê Thu Hà',
    role: 'SV năm 4 · Kỹ thuật ĐT-VT (ET1)',
    school: 'Trường Điện - Điện tử (SEEE) — HUST',
    focus: 'Vi mạch IC / 5G',
    topic: 'Bắt đầu học PCB, FPGA & thực tập bán dẫn',
    prefillQuestion: 'Em muốn tham vấn Mentor ngành ET1 về: Cách bắt đầu học thiết kế PCB, FPGA và xin thực tập bán dẫn.',
    avatarColor: '#0284c7',
    initials: 'TH',
  },
];

export const ROADMAP_DATA = {
  meta: {
    sourceNote: 'Dữ liệu mô phỏng tham khảo từ khung CTĐT công khai ĐHBK Hà Nội (Prototype v1 — Nhóm 11).',
    categories: {
      general: { label: 'Đại cương', color: '#3b82f6' },
      core: { label: 'Cơ sở cốt lõi ngành', color: '#f59e0b' },
      elective: { label: 'Tự chọn chuyên ngành (Năm 3–4)', color: '#8b5cf6' },
      project: { label: 'Thực tập / Đồ án', color: '#10b981' },
    },
  },
  majors: {
    IT1: {
      code: 'IT1',
      name: 'Khoa học Máy tính',
      school: 'Trường CNTT&TT (SoICT) — HUST',
      duration: '4 năm (8 học kỳ)',
      totalCredits: 132,
      holland: 'I-R-C',
      seniorOverview: 'Năm 1 và đầu năm 2 rất dễ bị ngợp vì Giải tích, Đại số, Vật lý đại cương và Toán rời rạc dồn liên tục. Bí quyết sống sót là không học tủ lý thuyết mà làm lab đều mỗi tuần; sang năm 3 khi vào Học máy, Hệ phân tán và Project thì chương trình cực kỳ cuốn và sát thực tế doanh nghiệp.',
      semesters: [
        {
          semester: 1, year: 1, title: 'Học kỳ 1',
          courses: [
            { code: 'MI1111', name: 'Giải tích I', credits: 4, category: 'general', whatItTeaches: 'Giới hạn, đạo hàm, vi phân, tích phân hàm một biến và ứng dụng mô hình hóa bài toán kỹ thuật.', difficulty: 4, difficultyNote: 'Khá nặng về tốc độ và dạng bài biến đổi so với THPT.', careerApp: 'Nền tảng toán học cho tối ưu hóa, Học máy (ML) và xử lý tín hiệu.', seniorTip: 'Làm đều bài tập sách bài tập mỗi tuần; để dồn trước kỳ thi 1 tuần rất dễ trượt.' },
            { code: 'MI1141', name: 'Đại số', credits: 4, category: 'general', whatItTeaches: 'Ma trận, định thức, hệ phương trình tuyến tính, không gian vector và trị riêng - vector riêng.', difficulty: 3, difficultyNote: 'Khái niệm trừu tượng nhưng luyện dạng bài chuẩn sẽ đạt điểm tốt.', careerApp: 'Cốt lõi của AI/Deep Learning, đồ họa máy tính 3D và khoa học dữ liệu.', seniorTip: 'Hiểu bản chất phép biến đổi không gian sẽ thấy học AI năm 3 dễ hơn nhiều.' },
            { code: 'IT1110', name: 'Tin học đại cương', credits: 4, category: 'core', whatItTeaches: 'Tư duy thuật toán, lập trình C cơ bản (vòng lặp, mảng, hàm, con trỏ, struct) và biểu diễn dữ liệu.', difficulty: 3, difficultyNote: 'Dễ với bạn đã code; hơi choáng với người mới nếu gặp phần con trỏ.', careerApp: 'Bước đệm cho mọi vị trí Software Engineer, Embedded và Hệ thống.', seniorTip: 'Tự gõ tay từng dòng code con trỏ, tuyệt đối đừng chỉ đọc slide mẫu.' },
          ],
        },
        {
          semester: 2, year: 1, title: 'Học kỳ 2',
          courses: [
            { code: 'MI1121', name: 'Giải tích II', credits: 3, category: 'general', whatItTeaches: 'Hàm nhiều biến, đạo hàm riêng, tích phân bội, tích phân đường/mặt và trường vector.', difficulty: 4, difficultyNote: 'Khối lượng công thức và hình dung không gian 3D khá nặng.', careerApp: 'Nền tảng giải thích Gradient Descent trong AI và mô phỏng vật lý.', seniorTip: 'Ôn chắc Giải tích I trước khi vào học để không bị đứt mạch kiến thức.' },
            { code: 'PH1110', name: 'Vật lý đại cương I', credits: 3, category: 'general', whatItTeaches: 'Cơ học, nhiệt học và các định luật bảo toàn gắn với bài tập tính toán thực nghiệm.', difficulty: 4, difficultyNote: 'Nhiều sinh viên CNTT thấy nặng vì không gắn trực tiếp với code.', careerApp: 'Rèn tư duy mô hình hóa hệ thống vật lý, hữu ích cho Robotics và IoT.', seniorTip: 'Đừng hỏi "IT học Lý làm gì" mà hãy coi đây là bài kiểm tra kỷ luật tự học.' },
            { code: 'IT3011', name: 'Cấu trúc dữ liệu & Thuật toán', credits: 4, category: 'core', whatItTeaches: 'Danh sách liên kết, ngăn xếp, hàng đợi, cây, đồ thị, sắp xếp, tìm kiếm và đánh giá độ phức tạp Big-O.', difficulty: 5, difficultyNote: 'Môn "bộ lọc" quan trọng nhất năm 1–2, yêu cầu tư duy logic và code chắc.', careerApp: 'Trọng tâm vòng phỏng vấn kỹ thuật Big Tech, Backend và tối ưu hiệu năng.', seniorTip: 'Luyện thêm 1–2 bài LeetCode/Codeforces mỗi ngày song song bài tập lab.' },
          ],
        },
        {
          semester: 3, year: 2, title: 'Học kỳ 3',
          courses: [
            { code: 'IT3020', name: 'Toán rời rạc', credits: 3, category: 'general', whatItTeaches: 'Logic mệnh đề, tổ hợp, lý thuyết đồ thị, thuật toán tìm đường đi ngắn nhất và cây khung nhỏ nhất.', difficulty: 4, difficultyNote: 'Nhiều bài toán chứng minh và đếm tổ hợp dễ nhầm trường hợp biên.', careerApp: 'Cơ sở của mật mã học, mạng máy tính, cơ sở dữ liệu và AI lập kế hoạch.', seniorTip: 'Vẽ hình minh họa đồ thị ra giấy khi giải để giảm sai sót.' },
            { code: 'IT3030', name: 'Kiến trúc máy tính', credits: 3, category: 'core', whatItTeaches: 'Tổ chức CPU, pipeline, bộ nhớ cache, tập lệnh MIPS/RISC-V và cách mã máy vận hành trên phần cứng.', difficulty: 4, difficultyNote: 'Khác biệt lớn so với lập trình ứng dụng, cần hiểu ở mức bit và thanh ghi.', careerApp: 'Hữu ích cho System Engineer, tối ưu hiệu năng cao và compiler.', seniorTip: 'Hiểu cơ chế cache hit/miss sẽ giúp bạn viết code nhanh hơn gấp nhiều lần.' },
            { code: 'IT3100', name: 'Lập trình hướng đối tượng', credits: 3, category: 'core', whatItTeaches: 'Đóng gói, kế thừa, đa hình, trừu tượng, thiết kế lớp (UML) và bài tập lớn Java/C++.', difficulty: 3, difficultyNote: 'Dễ tiếp cận hơn DSA nhưng đòi hỏi tư duy thiết kế sạch.', careerApp: 'Kỹ năng bắt buộc cho Backend, Mobile và Kiến trúc phần mềm.', seniorTip: 'Tập làm quen với Git và phân chia module ngay từ bài tập lớn đầu tiên.' },
          ],
        },
        {
          semester: 4, year: 2, title: 'Học kỳ 4',
          courses: [
            { code: 'IT3070', name: 'Nguyên lý Hệ điều hành', credits: 3, category: 'core', whatItTeaches: 'Tiến trình, luồng, đồng bộ hóa, deadlock, lập lịch CPU và quản lý bộ nhớ ảo.', difficulty: 4, difficultyNote: 'Nhiều khái niệm chạy song song dễ gây lỗi khó tái hiện (race condition).', careerApp: 'Cần thiết cho Backend concurrency, DevOps/SRE, Cloud và Security.', seniorTip: 'Thực hành thêm lệnh Linux và viết demo đa luồng để hiểu sâu thay vì học thuộc.' },
            { code: 'IT3090', name: 'Cơ sở dữ liệu', credits: 3, category: 'core', whatItTeaches: 'Mô hình ER, đại số quan hệ, chuẩn hóa lược đồ, SQL nâng cao, Index và giao dịch ACID.', difficulty: 3, difficultyNote: 'Khối lượng bài tập SQL và thiết kế ERD khá dày nhưng rất trực quan.', careerApp: 'Dùng hằng ngày ở vị trí Backend, Data Engineer và System Analyst.', seniorTip: 'Nắm chắc chuẩn hóa 3NF và tối ưu truy vấn EXPLAIN để ghi điểm khi đi thực tập.' },
            { code: 'IT3150', name: 'Project I (Đồ án cơ sở)', credits: 2, category: 'project', whatItTeaches: 'Tự xây dựng ứng dụng hoàn chỉnh đầu tiên (Web/App/Thuật toán), viết báo cáo kỹ thuật và bảo vệ trước thầy cô.', difficulty: 3, difficultyNote: 'Chủ yếu vất vả ở kỹ năng tự học framework mới và quản lý tiến độ nhóm.', careerApp: 'Tạo sản phẩm đầu tay đưa vào CV xin thực tập năm 3.', seniorTip: 'Chọn phạm vi vừa sức nhưng deploy chạy thật — đừng tham tính năng dang dở.' },
          ],
        },
        {
          semester: 5, year: 3, title: 'Học kỳ 5',
          courses: [
            { code: 'IT3080', name: 'Mạng máy tính', credits: 3, category: 'core', whatItTeaches: 'Mô hình OSI/TCP-IP, giao thức HTTP, DNS, TCP/UDP, định tuyến IP và lập trình Socket.', difficulty: 3, difficultyNote: 'Nhiều lý thuyết giao thức nhưng có bài lab bắt gói Wireshark khá thú vị.', careerApp: 'Nền tảng cho Cloud, Backend API, An toàn thông tin và DevOps.', seniorTip: 'Nắm kỹ TCP handshake và REST/HTTPS — câu hỏi tủ khi phỏng vấn thực tập.' },
            { code: 'IT3160', name: 'Nhập môn Trí tuệ nhân tạo', credits: 3, category: 'core', whatItTeaches: 'Thuật toán tìm kiếm mù/A*, Minimax, logic suy diễn, biểu diễn tri thức và xác suất trong AI.', difficulty: 4, difficultyNote: 'Kết hợp chặt toán rời rạc, xác suất và cài đặt thuật toán.', careerApp: 'Nền tảng cho nhánh AI Engineer, Game AI và Hệ gợi ý.', seniorTip: 'Làm project nhỏ như AI giải cờ caro/tìm đường giúp nhớ lâu hơn học vẹt.' },
            { code: 'IT3180', name: 'Nhập môn Công nghệ phần mềm', credits: 3, category: 'core', whatItTeaches: 'Quy trình Agile/Scrum, thu thập yêu cầu, phân tích thiết kế hướng đối tượng, kiểm thử và bảo trì.', difficulty: 2, difficultyNote: 'Không quá khó về thuật toán nhưng nặng làm việc nhóm và tài liệu hóa.', careerApp: 'Áp dụng trực tiếp khi làm việc trong công ty phần mềm, vai trò BA/PM/Dev.', seniorTip: 'Rèn kỹ năng giao tiếp nhóm và viết README/Spec rõ ràng.' },
          ],
        },
        {
          semester: 6, year: 3, title: 'Học kỳ 6',
          courses: [
            { code: 'IT3190', name: 'Nhập môn Học máy & Khai phá dữ liệu', credits: 3, category: 'elective', whatItTeaches: 'Hồi quy, phân loại (SVM, Decision Tree, Random Forest), phân cụm, tiền xử lý và đánh giá mô hình.', difficulty: 4, difficultyNote: 'Yêu cầu vững xác suất thống kê, Đại số và Python (scikit-learn/pandas).', careerApp: 'Bước vào nghề Data Scientist, ML Engineer và AI Analyst.', seniorTip: 'Đừng chỉ gọi `.fit()` — hãy hiểu rõ vì sao model overfit và cách chọn metric.' },
            { code: 'IT4015', name: 'Nhập môn An toàn thông tin', credits: 3, category: 'elective', whatItTeaches: 'Mã hóa đối xứng/bất đối xứng, xác thực, lỗ hổng web phổ biến (OWASP Top 10) và phòng thủ cơ bản.', difficulty: 3, difficultyNote: 'Vừa có toán mật mã vừa có thực hành lab khai thác/vá lỗi.', careerApp: 'Hữu ích cho Security Engineer, DevSecOps và mọi lập trình viên Backend.', seniorTip: 'Thử chơi CTF mức cơ bản để cảm nhận rõ cơ chế tấn công/phòng vệ.' },
            { code: 'IT3930', name: 'Project II (Đồ án chuyên ngành)', credits: 2, category: 'project', whatItTeaches: 'Giải quyết một bài toán sâu theo hướng đã chọn (AI, Data, Web phân tán hoặc Hệ thống).', difficulty: 4, difficultyNote: 'Kỳ vọng chất lượng kỹ thuật và số liệu đánh giá cao hơn hẳn Project I.', careerApp: 'Thường là tiền đề phát triển thẳng lên Đồ án tốt nghiệp năm 4.', seniorTip: 'Chủ động xin hướng nghiên cứu sớm với giảng viên lab nếu định đi hướng AI.' },
          ],
        },
        {
          semester: 7, year: 4, title: 'Học kỳ 7',
          courses: [
            { code: 'IT4611', name: 'Các hệ thống phân tán', credits: 3, category: 'elective', whatItTeaches: 'Đồng thuận phân tán, replication, message queue, nhất quán dữ liệu và kiến trúc microservices.', difficulty: 5, difficultyNote: 'Khó hình dung lỗi thực tế khi nhiều node chạy đồng thời và rớt mạng.', careerApp: 'Kỹ năng trọng tâm cho Senior Backend, Cloud Architect và Platform Engineer.', seniorTip: 'Đọc thêm case study thực tế về Kafka/Redis để nắm nhanh bài toán chịu tải.' },
            { code: 'IT4772', name: 'Xử lý ngôn ngữ tự nhiên / Thị giác máy tính', credits: 3, category: 'elective', whatItTeaches: 'Mô hình Transformer, embedding, tìm kiếm ngữ nghĩa (RAG) hoặc CNN/phát hiện đối tượng tùy nhánh tự chọn.', difficulty: 4, difficultyNote: 'Cập nhật nhanh, cần GPU Colab/Kaggle và kỹ năng đọc paper tiếng Anh.', careerApp: 'Trực tiếp phục vụ vị trí AI/LLM Engineer và Computer Vision Engineer.', seniorTip: 'Kiên trì đọc paper gốc và tái lập baseline trước khi tối ưu thêm.' },
            { code: 'IT4991', name: 'Thực tập kỹ thuật (Doanh nghiệp)', credits: 2, category: 'project', whatItTeaches: 'Làm việc thực tế 8–10 tuần tại công ty công nghệ theo quy trình code review, CI/CD và sprint.', difficulty: 3, difficultyNote: 'Thách thức lớn nhất là thích nghi codebase lớn và áp lực deadline thật.', careerApp: 'Cửa ngõ chuyển đổi trực tiếp sang offer Fresher chính thức trước khi ra trường.', seniorTip: 'Bắt đầu chuẩn bị CV và phỏng vấn từ giữa HK6 để vào đúng đội ngũ chất lượng.' },
          ],
        },
        {
          semester: 8, year: 4, title: 'Học kỳ 8',
          courses: [
            { code: 'IT4995', name: 'Đồ án tốt nghiệp', credits: 6, category: 'project', whatItTeaches: 'Nghiên cứu, thiết kế, triển khai và thực nghiệm đánh giá một sản phẩm/đề tài kỹ thuật hoàn chỉnh trước hội đồng.', difficulty: 5, difficultyNote: 'Tổng hợp toàn bộ kiến thức 4 năm cùng kỹ năng viết luận văn và bảo vệ.', careerApp: 'Điểm cộng lớn khi xin học bổng cao học hoặc ứng tuyển vị trí R&D / Kỹ sư giỏi.', seniorTip: 'Chốt phạm vi bài toán và dữ liệu đo lường rõ ràng ngay trong 2 tuần đầu.' },
            { code: 'IT4501', name: 'Kỹ năng mềm & Đạo đức nghề nghiệp CNTT', credits: 2, category: 'elective', whatItTeaches: 'Đạo đức AI, bản quyền phần mềm, bảo vệ dữ liệu cá nhân và thuyết trình kỹ thuật chuyên nghiệp.', difficulty: 2, difficultyNote: 'Nhẹ nhàng, chủ yếu thảo luận tình huống và trình bày nhóm.', careerApp: 'Giúp làm việc chuẩn mực trong môi trường doanh nghiệp quốc tế.', seniorTip: 'Tận dụng môn này để luyện thuyết trình mạch lạc trước khi bảo vệ tốt nghiệp.' },
          ],
        },
      ],
    },
    IT2: {
      code: 'IT2',
      name: 'Kỹ thuật Máy tính',
      school: 'Trường CNTT&TT (SoICT) — HUST',
      duration: '4 năm (8 học kỳ)',
      totalCredits: 132,
      holland: 'R-I-C',
      seniorOverview: 'IT2 nằm đúng giao điểm giữa phần cứng và phần mềm: học thêm mạch điện, kỹ thuật số, vi xử lý và hệ thống nhúng bên cạnh nền tảng lập trình giống IT1. Nếu bạn thích "chạm tay" vào bo mạch, IoT, firmware, robot hoặc hiểu sâu máy tính chạy từ mức điện áp lên đến hệ điều hành thì IT2 rất hợp; ngược lại nếu chỉ muốn làm web/app thuần túy thì sẽ thấy các môn mạch hơi nặng.',
      semesters: [
        {
          semester: 1, year: 1, title: 'Học kỳ 1',
          courses: [
            { code: 'MI1111', name: 'Giải tích I', credits: 4, category: 'general', whatItTeaches: 'Giới hạn, đạo hàm, tích phân hàm một biến và ứng dụng mô hình hóa bài toán kỹ thuật.', difficulty: 4, difficultyNote: 'Tốc độ giảng nhanh và yêu cầu tự giải bài tập lớn.', careerApp: 'Cơ sở cho xử lý tín hiệu số, điều khiển và phân tích hệ thống.', seniorTip: 'Ghi chép kỹ phần biến đổi vi tích phân để dùng suốt 2 năm đầu.' },
            { code: 'MI1141', name: 'Đại số', credits: 4, category: 'general', whatItTeaches: 'Ma trận, định thức, không gian vector, ánh xạ tuyến tính và trị riêng.', difficulty: 3, difficultyNote: 'Dễ đạt điểm khá nếu chăm làm bài tập mẫu.', careerApp: 'Ứng dụng trong xử lý ảnh nhúng, lọc tín hiệu và AI biên (Edge AI).', seniorTip: 'Tự tóm tắt các định lý cốt lõi thành bảng 1 trang trước kỳ thi.' },
            { code: 'IT1110', name: 'Tin học đại cương', credits: 4, category: 'core', whatItTeaches: 'Lập trình C chuẩn, thao tác bit, con trỏ và quản lý bộ nhớ cơ bản.', difficulty: 3, difficultyNote: 'Đặc biệt quan trọng với IT2 vì C là ngôn ngữ chủ lực trong hệ thống nhúng.', careerApp: 'Nền tảng sống còn cho Embedded Software và Firmware Engineer.', seniorTip: 'Học cực chắc phần con trỏ và phép toán bitwise — dùng lại ở hầu hết môn năm 2–3.' },
          ],
        },
        {
          semester: 2, year: 1, title: 'Học kỳ 2',
          courses: [
            { code: 'PH1120', name: 'Vật lý đại cương II (Điện - Từ)', credits: 3, category: 'general', whatItTeaches: 'Điện trường, từ trường, dòng điện không đổi/xoay chiều và cảm ứng điện từ.', difficulty: 4, difficultyNote: 'Trực tiếp gắn với kiến thức mạch điện tử phía sau nên không thể bỏ qua.', careerApp: 'Giúp hiểu nhiễu điện từ, nguyên lý cảm biến và thiết kế PCB cơ bản.', seniorTip: 'Khác với IT1, IT2 nên học kỹ phần mạch điện vì năm 2 sẽ gặp lại ngay.' },
            { code: 'IT3011', name: 'Cấu trúc dữ liệu & Thuật toán', credits: 4, category: 'core', whatItTeaches: 'Cấu trúc dữ liệu tuyến tính/phi tuyến, thuật toán tìm kiếm, sắp xếp và tối ưu tài nguyên bộ nhớ.', difficulty: 5, difficultyNote: 'Môn nền nặng nhất năm nhất, đòi hỏi thực hành code liên tục.', careerApp: 'Áp dụng từ lập trình ứng dụng đến tối ưu bộ nhớ thiết bị nhúng hạn chế RAM.', seniorTip: 'Luyện tư duy ước lượng bộ nhớ song song với thời gian chạy.' },
            { code: 'MI1121', name: 'Giải tích II', credits: 3, category: 'general', whatItTeaches: 'Hàm nhiều biến, tích phân bội và ứng dụng trường vật lý.', difficulty: 4, difficultyNote: 'Cần giữ nhịp học đều, tránh dồn bài cuối kỳ.', careerApp: 'Phục vụ học phần tín hiệu, hệ thống và mô phỏng 3D.', seniorTip: 'Làm theo nhóm 2–3 bạn để kiểm tra nhanh lỗi biến đổi.' },
          ],
        },
        {
          semester: 3, year: 2, title: 'Học kỳ 3',
          courses: [
            { code: 'IT3420', name: 'Kỹ thuật điện tử & Mạch số', credits: 3, category: 'core', whatItTeaches: 'Cổng logic, đại số Boole, mạch tổ hợp, flip-flop, thanh ghi và thiết kế mạch số cơ bản.', difficulty: 4, difficultyNote: 'Bắt đầu thấy rõ sự khác biệt giữa IT2 và IT1.', careerApp: 'Nền tảng thiết kế vi mạch số (IC/FPGA) và kiểm thử phần cứng.', seniorTip: 'Mô phỏng trên phần mềm Logisim/Proteus để hiểu mạch chạy thực tế.' },
            { code: 'IT3030', name: 'Kiến trúc máy tính', credits: 3, category: 'core', whatItTeaches: 'Thiết kế datapath/control CPU, pipelining, phân cấp bộ nhớ và giao tiếp ngoại vi.', difficulty: 4, difficultyNote: 'Rất sâu về phần cứng logic, là "linh hồn" của ngành Kỹ thuật Máy tính.', careerApp: 'Bước đệm trực tiếp vào nghề Thiết kế Vi mạch (SoC/ASIC) và Kiến trúc CPU.', seniorTip: 'Vẽ lại đường đi dữ liệu trong CPU cho từng lệnh để không học vẹt.' },
            { code: 'IT3100', name: 'Lập trình hướng đối tượng', credits: 3, category: 'core', whatItTeaches: 'C++ / Java OOP, quản lý vòng đời đối tượng và cấu trúc code sạch.', difficulty: 3, difficultyNote: 'Dễ thở hơn các môn mạch và kiến trúc.', careerApp: 'Phục vụ cả mảng Software lẫn Embedded C++ hiện đại (ô tô, robotics).', seniorTip: 'Nếu thích hướng nhúng/game/ô tô, ưu tiên nắm sâu C++ hiện đại.' },
          ],
        },
        {
          semester: 4, year: 2, title: 'Học kỳ 4',
          courses: [
            { code: 'IT3070', name: 'Nguyên lý Hệ điều hành', credits: 3, category: 'core', whatItTeaches: 'Tiến trình, luồng, ngắt (interrupt), quản lý bộ nhớ và hệ thống tệp.', difficulty: 4, difficultyNote: 'Rất sát với lập trình Linux nhúng và hệ điều hành thời gian thực (RTOS).', careerApp: 'Nền tảng cho Embedded Linux, Kernel/Driver Developer và DevOps.', seniorTip: 'Cài đặt Ubuntu song song để thực hành quản lý tiến trình bằng terminal.' },
            { code: 'IT4210', name: 'Vi xử lý & Hệ thống nhúng cơ bản', credits: 3, category: 'core', whatItTeaches: 'Kiến trúc vi điều khiển ARM/AVR, GPIO, Timer, PWM, ngắt và giao tiếp UART/SPI/I2C.', difficulty: 4, difficultyNote: 'Môn thực hành cực vui nhưng đòi hỏi debug kiên nhẫn với phần cứng thật.', careerApp: 'Kỹ năng cốt lõi cho Embedded Engineer, Automotive và IoT Developer.', seniorTip: 'Mua sẵn một kit STM32/ESP32 giá mềm để tự nghịch cảm biến ở nhà.' },
            { code: 'IT3150', name: 'Project I (Đồ án kỹ thuật máy tính)', credits: 2, category: 'project', whatItTeaches: 'Xây dựng mô hình mạch/IoT hoặc công cụ hệ thống nhỏ chạy demo thực tế.', difficulty: 3, difficultyNote: 'Dễ phát sinh lỗi nguồn hoặc tiếp xúc dây vào sát ngày chấm.', careerApp: 'Sản phẩm thực tế đầu tiên thể hiện năng lực cả phần cứng lẫn phần mềm.', seniorTip: 'Hoàn thành demo chạy ổn định trước hạn nộp ít nhất 3 ngày để quay video dự phòng.' },
          ],
        },
        {
          semester: 5, year: 3, title: 'Học kỳ 5',
          courses: [
            { code: 'IT3080', name: 'Mạng máy tính', credits: 3, category: 'core', whatItTeaches: 'Giao thức mạng TCP/IP, routing, Socket programming và kết nối thiết bị IoT.', difficulty: 3, difficultyNote: 'Vừa phải, rất hữu ích khi đưa dữ liệu cảm biến lên cloud.', careerApp: 'Phục vụ Network Engineer, IoT Gateway và Hệ thống Cloud.', seniorTip: 'Thử kết hợp MQTT với kit ESP32 để nắm nhanh luồng dữ liệu IoT.' },
            { code: 'IT3090', name: 'Cơ sở dữ liệu & Lưu trữ', credits: 3, category: 'core', whatItTeaches: 'Thiết kế bảng quan hệ, SQL, tối ưu truy vấn và dữ liệu chuỗi thời gian cho thiết bị.', difficulty: 3, difficultyNote: 'Giúp sinh viên IT2 mở rộng cánh cửa sang vị trí Full-stack/Backend.', careerApp: 'Hữu ích khi xây dashboard giám sát IoT hoặc hệ thống phần mềm doanh nghiệp.', seniorTip: 'Biết thêm SQL giúp bạn linh hoạt hơn rất nhiều khi tìm chỗ thực tập.' },
            { code: 'IT4220', name: 'Thiết kế hệ thống số & FPGA (Verilog)', credits: 3, category: 'elective', whatItTeaches: 'Ngôn ngữ mô tả phần cứng Verilog/VHDL, mô phỏng sóng và tổng hợp logic lên chip FPGA.', difficulty: 5, difficultyNote: 'Tư duy song song hoàn toàn khác code tuần tự C/Python.', careerApp: 'Cửa ngõ trực tiếp vào ngành công nghiệp bán dẫn & thiết kế vi mạch (IC Design).', seniorTip: 'Phân biệt rõ coding style tuần tự và mô tả phần cứng tổ hợp/tuần tự.' },
          ],
        },
        {
          semester: 6, year: 3, title: 'Học kỳ 6',
          courses: [
            { code: 'IT4350', name: 'Lập trình nhúng thời gian thực (RTOS)', credits: 3, category: 'elective', whatItTeaches: 'FreeRTOS, task scheduling, semaphore, queue và ràng buộc thời gian thực trong điều khiển.', difficulty: 4, difficultyNote: 'Yêu cầu chắc cả Hệ điều hành lẫn vi điều khiển.', careerApp: 'Chuẩn kỹ năng tại các tập đoàn ô tô thông minh, thiết bị y tế và hàng không.', seniorTip: 'Ghi log timing bằng logic analyzer để hiểu rõ độ trễ phản hồi.' },
            { code: 'IT4244', name: 'Internet vạn vật (IoT) & Edge AI', credits: 3, category: 'elective', whatItTeaches: 'Kết nối cảm biến - gateway - cloud, bảo mật thiết bị và chạy mô hình AI gọn nhẹ trên thiết bị biên.', difficulty: 4, difficultyNote: 'Rộng nhưng rất sát nhu cầu tuyển dụng thiết bị thông minh hiện nay.', careerApp: 'Smart Home, Smart Factory, Camera AI biên và Robotics.', seniorTip: 'Ưu tiên hiểu giới hạn năng lượng và bộ nhớ trên thiết bị biên.' },
            { code: 'IT3930', name: 'Project II (Đồ án chuyên ngành)', credits: 2, category: 'project', whatItTeaches: 'Thiết kế hoàn chỉnh một hệ thống nhúng/FPGA/IoT hoặc công cụ bảo mật hệ thống.', difficulty: 4, difficultyNote: 'Tốn nhiều thời gian test ổn định và đo công suất/độ trễ.', careerApp: 'Portfolio cực mạnh để ứng tuyển công ty bán dẫn và phần mềm ô tô.', seniorTip: 'Ghi lại toàn bộ sơ đồ khối và kết quả đo để dùng ngay cho CV.' },
          ],
        },
        {
          semester: 7, year: 4, title: 'Học kỳ 7',
          courses: [
            { code: 'IT4650', name: 'An toàn hệ thống & Embedded Security', credits: 3, category: 'elective', whatItTeaches: 'Secure boot, mã hóa phần cứng, kiểm thử firmware và phòng chống tấn công vào thiết bị IoT.', difficulty: 4, difficultyNote: 'Kết hợp sâu kiến thức kiến trúc, hệ điều hành và mật mã.', careerApp: 'Security Researcher, Automotive Cybersecurity và Firmware Security.', seniorTip: 'Theo dõi các bản tin lỗ hổng CVE thiết bị nhúng để thấy bài toán thật.' },
            { code: 'IT4991', name: 'Thực tập kỹ thuật (Doanh nghiệp)', credits: 2, category: 'project', whatItTeaches: 'Tham gia dự án thật tại doanh nghiệp phần mềm ô tô, bán dẫn, viễn thông hoặc IoT.', difficulty: 3, difficultyNote: 'Làm quen quy trình chuẩn AUTOSAR/Git/Verification của doanh nghiệp lớn.', careerApp: 'Cơ hội giữ lại làm kỹ sư chính thức với lương khởi điểm rất tốt.', seniorTip: 'Nhớ mang theo demo Project I/II khi đi phỏng vấn thực tập.' },
          ],
        },
        {
          semester: 8, year: 4, title: 'Học kỳ 8',
          courses: [
            { code: 'IT4995', name: 'Đồ án tốt nghiệp', credits: 6, category: 'project', whatItTeaches: 'Thiết kế, chế tạo/mô phỏng và đánh giá toàn diện một hệ thống tính toán, vi mạch hoặc giải pháp nhúng hoàn chỉnh.', difficulty: 5, difficultyNote: 'Yêu cầu thực nghiệm rõ ràng và kiểm chứng thông số kỹ thuật đầy đủ.', careerApp: 'Khẳng định tay nghề kỹ sư lai phần cứng – phần mềm trước hội đồng và nhà tuyển dụng.', seniorTip: 'Bắt tay sớm với lab chuyên ngành từ cuối năm 3 để mượn kit đo đạt chuẩn.' },
            { code: 'IT4501', name: 'Quản lý dự án & Kỹ năng kỹ sư', credits: 2, category: 'elective', whatItTeaches: 'Lập kế hoạch sản phẩm kỹ thuật, ước lượng chi phí phần cứng, làm việc nhóm và đạo đức nghề nghiệp.', difficulty: 2, difficultyNote: 'Môn nhẹ, thiên về tư duy hệ thống và thuyết trình.', careerApp: 'Hỗ trợ thăng tiến lên Tech Lead hoặc Project Engineer.', seniorTip: 'Gắn bài tập nhóm với chính đề tài tốt nghiệp để tiết kiệm công sức.' },
          ],
        },
      ],
    },
    ET1: {
      code: 'ET1',
      name: 'Kỹ thuật Điện tử - Viễn thông',
      school: 'Trường Điện - Điện tử (SEEE) — HUST',
      duration: '4 năm (8 học kỳ)',
      totalCredits: 132,
      holland: 'R-I-E',
      seniorOverview: 'ET1 là ngành rộng và rất linh hoạt: nền tảng mạnh về Toán – Lý – Mạch – Tín hiệu, từ năm 3 bạn có thể rẽ rõ sang Vi mạch bán dẫn (IC), Hệ thống nhúng/IoT, Xử lý tín hiệu & AI, hoặc Mạng viễn thông 5G/6G. Hai năm đầu môn Lý thuyết mạch và Trường điện từ khá thách thức, nhưng qua được rồi thì cơ hội việc làm ở cả tập đoàn bán dẫn, viễn thông lẫn công ty công nghệ đều rất rộng.',
      semesters: [
        {
          semester: 1, year: 1, title: 'Học kỳ 1',
          courses: [
            { code: 'MI1111', name: 'Giải tích I', credits: 4, category: 'general', whatItTeaches: 'Giới hạn, đạo hàm, vi phân và tích phân hàm một biến.', difficulty: 4, difficultyNote: 'Môn nặng nền tảng đầu tiên ở Bách khoa.', careerApp: 'Bắt buộc cho phân tích mạch, tín hiệu và viễn thông.', seniorTip: 'Chăm giải bài tập từng chương, đừng ngại hỏi anh chị trợ giảng.' },
            { code: 'MI1141', name: 'Đại số', credits: 4, category: 'general', whatItTeaches: 'Số phức, ma trận, định thức, hệ phương trình tuyến tính và không gian vector.', difficulty: 3, difficultyNote: 'Cần chắc phần số phức vì dùng xuyên suốt Lý thuyết mạch và Tín hiệu.', careerApp: 'Ứng dụng trong giải mạch xoay chiều, MIMO 5G và AI xử lý tín hiệu.', seniorTip: 'Thành thạo bấm máy tính số phức sẽ tiết kiệm rất nhiều thời gian khi thi.' },
            { code: 'ET2000', name: 'Nhập môn Kỹ thuật Điện tử - Viễn thông', credits: 2, category: 'core', whatItTeaches: 'Bức tranh toàn cảnh 4 năm học, an toàn phòng lab, linh kiện cơ bản và làm quen dự án nhỏ.', difficulty: 2, difficultyNote: 'Khá nhẹ và giúp giữ cảm hứng học từ kỳ đầu.', careerApp: 'Giúp định hướng sớm nhánh Vi mạch, Nhúng, Tín hiệu hay Viễn thông.', seniorTip: 'Tận dụng hỏi trực tiếp thầy cô về các lab nghiên cứu của SEEE.' },
          ],
        },
        {
          semester: 2, year: 1, title: 'Học kỳ 2',
          courses: [
            { code: 'PH1120', name: 'Vật lý đại cương II (Điện - Từ)', credits: 3, category: 'general', whatItTeaches: 'Điện trường, từ trường, dòng điện và sóng điện từ.', difficulty: 4, difficultyNote: 'Trọng tâm gốc của toàn bộ ngành Điện tử - Viễn thông.', careerApp: 'Cơ sở của thiết kế anten, truyền sóng, RF và cảm biến.', seniorTip: 'Hiểu kỹ định luật Maxwell dạng cơ bản sẽ cứu bạn ở năm 2.' },
            { code: 'MI1131', name: 'Giải tích III (Chuỗi & Phương trình vi phân)', credits: 3, category: 'general', whatItTeaches: 'Chuỗi số, chuỗi Fourier, phương trình vi phân và biến đổi Laplace.', difficulty: 4, difficultyNote: 'Rất quan trọng vì là công cụ phân tích mạch động và bộ lọc tín hiệu.', careerApp: 'Trái tim toán học của Xử lý tín hiệu số (DSP) và Hệ thống viễn thông.', seniorTip: 'Học kỹ Laplace và Fourier — lên năm 2 dùng lại mỗi tuần.' },
            { code: 'ET2031', name: 'Kỹ thuật lập trình C/C++', credits: 3, category: 'core', whatItTeaches: 'Lập trình C/C++ ứng dụng, thao tác bit, file và xử lý mảng dữ liệu kỹ thuật.', difficulty: 3, difficultyNote: 'Dễ thở nếu luyện code đều đặn trên máy tính.', careerApp: 'Nền tảng cho Firmware, Embedded, mô phỏng MATLAB/Python và phần mềm mạng.', seniorTip: 'Đừng chỉ học phần cứng — kỹ sư ĐTVT code tốt có mức lương cao hơn hẳn.' },
          ],
        },
        {
          semester: 3, year: 2, title: 'Học kỳ 3',
          courses: [
            { code: 'ET2040', name: 'Lý thuyết mạch', credits: 3, category: 'core', whatItTeaches: 'Định luật Kirchhoff, phân tích mạch DC/AC, quá độ, hàm truyền và cộng hưởng.', difficulty: 4, difficultyNote: 'Dễ sai dấu và biến đổi số phức nếu tính ẩu.', careerApp: 'Bắt buộc cho Hardware Engineer, thiết kế PCB và kiểm tra bo mạch.', seniorTip: 'Luyện nhanh phương pháp điện thế nút và dòng vòng cho đến khi phản xạ tự nhiên.' },
            { code: 'ET2050', name: 'Tín hiệu và Hệ thống', credits: 3, category: 'core', whatItTeaches: 'Phân tích tín hiệu miền thời gian và tần số, phép chập, Fourier, Laplace và Z-transform.', difficulty: 5, difficultyNote: 'Môn "khó nhằn" bậc nhất năm 2 vì kết hợp trừu tượng toán học cao.', careerApp: 'Nền móng của âm thanh số, radar, 5G/6G và AI xử lý tín hiệu.', seniorTip: 'Dùng MATLAB/Python vẽ phổ tần số để "nhìn thấy" công thức thay vì tưởng tượng suông.' },
            { code: 'ET2060', name: 'Cấu kiện điện tử', credits: 3, category: 'core', whatItTeaches: 'Vật lý bán dẫn, Diode, BJT, MOSFET và đặc tuyến làm việc của linh kiện.', difficulty: 3, difficultyNote: 'Nhiều khái niệm vật lý bán dẫn nhưng rất cần nếu theo nghề thiết kế chip.', careerApp: 'Cơ sở của Thiết kế vi mạch tương tự (Analog IC) và Điện tử công suất.', seniorTip: 'Nắm chắc chế độ khuếch đại/bão hòa của MOSFET và BJT.' },
          ],
        },
        {
          semester: 4, year: 2, title: 'Học kỳ 4',
          courses: [
            { code: 'ET2080', name: 'Điện tử tương tự', credits: 3, category: 'core', whatItTeaches: 'Mạch khuếch đại, Op-Amp, hồi tiếp, tạo dao động và lọc tương tự.', difficulty: 4, difficultyNote: 'Tính toán dài nhưng có phần thực hành đo bằng dao động ký (oscilloscope).', careerApp: 'Kỹ sư thiết kế mạch tương tự, nguồn, âm thanh và IC Analog.', seniorTip: 'Chăm đi lab đo thật — nhìn sóng méo trên màn hình giúp nhớ ngay nguyên lý.' },
            { code: 'ET2090', name: 'Điện tử số', credits: 3, category: 'core', whatItTeaches: 'Hệ đếm nhị phân, tối thiểu hóa hàm logic, mạch tổ hợp/tuần tự và thanh ghi dịch.', difficulty: 3, difficultyNote: 'Logic rõ ràng, dễ kiếm điểm cao để kéo GPA.', careerApp: 'Cửa vào trực tiếp của Digital IC, FPGA và hệ thống nhúng.', seniorTip: 'Tự thiết kế vài mạch đếm bằng IC rời hoặc phần mềm mô phỏng.' },
            { code: 'ET3030', name: 'Trường điện từ & Siêu cao tần', credits: 3, category: 'core', whatItTeaches: 'Lan truyền sóng phẳng, đường dây truyền sóng, phối hợp trở kháng và ống dẫn sóng.', difficulty: 5, difficultyNote: 'Môn thử thách nổi tiếng ở ĐTVT vì toán vector không gian khá dày.', careerApp: 'Nền tảng cho kỹ sư RF, thiết kế Anten, 5G và Radar.', seniorTip: 'Ôn chắc Giải tích vector và làm quen sớm với biểu đồ Smith.' },
          ],
        },
        {
          semester: 5, year: 3, title: 'Học kỳ 5',
          courses: [
            { code: 'ET3100', name: 'Xử lý tín hiệu số (DSP)', credits: 3, category: 'core', whatItTeaches: 'Lấy mẫu Nyquist, FFT, thiết kế bộ lọc số FIR/IIR và ứng dụng xử lý tiếng nói/ảnh.', difficulty: 4, difficultyNote: 'Cần chắc Tín hiệu & Hệ thống; thực hành MATLAB/Python khá trực quan.', careerApp: 'Audio/Image Engineer, Radar DSP, Wireless Modem và AI âm thanh.', seniorTip: 'Thử tự lọc nhiễu cho một đoạn file âm thanh thật để thấy sức mạnh của DSP.' },
            { code: 'ET3220', name: 'Kỹ thuật vi xử lý', credits: 3, category: 'core', whatItTeaches: 'Kiến trúc vi điều khiển, lập trình C nhúng giao tiếp ngoại vi, ADC, PWM và UART/I2C.', difficulty: 3, difficultyNote: 'Môn "ăn điểm" và mở ra nhiều cơ hội làm đồ án, cuộc thi robot/IoT.', careerApp: 'Embedded Engineer, Thiết kế mạch điều khiển thông minh và Automotive.', seniorTip: 'Thực hành kỹ đọc datasheet tiếng Anh thay vì chỉ chép thư viện sẵn.' },
            { code: 'ET3230', name: 'Kỹ thuật truyền thông số', credits: 3, category: 'core', whatItTeaches: 'Điều chế QPSK/QAM, mã hóa kênh, chống nhiễu, tỷ lệ lỗi bit (BER) và đa truy nhập.', difficulty: 4, difficultyNote: 'Nhiều xác suất ngẫu nhiên nhưng cực kỳ sát chuẩn mạng 4G/5G.', careerApp: 'Telecom Engineer, Physical Layer (PHY) và hệ thống truyền dẫn quang/vô tuyến.', seniorTip: 'Mô phỏng đường cong BER theo SNR để hiểu sâu trade-off công suất/tốc độ.' },
          ],
        },
        {
          semester: 6, year: 3, title: 'Học kỳ 6',
          courses: [
            { code: 'ET4130', name: 'Thiết kế vi mạch (IC / VLSI Design)', credits: 3, category: 'elective', whatItTeaches: 'Quy trình RTL-to-GDSII, thiết kế CMOS, Verilog, mô phỏng chức năng và kiểm tra timing.', difficulty: 5, difficultyNote: 'Lượng kiến thức chuẩn công nghiệp bán dẫn khá dày nhưng tiềm năng lương rất cao.', careerApp: 'IC Design Engineer, Design Verification (DV) và Physical Design.', seniorTip: 'Nhánh bán dẫn rất trọng tiếng Anh và nền tảng mạch số — đầu tư sớm từ kỳ này.' },
            { code: 'ET4250', name: 'Mạng thông tin di động 4G/5G & Quang', credits: 3, category: 'elective', whatItTeaches: 'Kiến trúc mạng lõi, trạm gốc gNodeB, OFDM, MIMO và truyền dẫn cáp quang tốc độ cao.', difficulty: 3, difficultyNote: 'Nhẹ tính toán hơn DSP nhưng đòi hỏi nắm chắc kiến trúc hệ thống.', careerApp: 'Kỹ sư quy hoạch/vận hành mạng tại Viettel, VNPT, Ericsson, Nokia.', seniorTip: 'So sánh rõ sự khác biệt về độ trễ và băng thông giữa 4G và 5G.' },
            { code: 'ET3250', name: 'Đồ án thiết kế mạch & hệ thống (Project I/II)', credits: 2, category: 'project', whatItTeaches: 'Thiết kế schematic, vẽ mạch in PCB (Altium/KiCad), hàn linh kiện và lập trình kiểm thử hoàn chỉnh.', difficulty: 4, difficultyNote: 'Thường phát sinh lỗi nhiễu nguồn hoặc hàn hỏng chân nhỏ sát deadline.', careerApp: 'Sản phẩm cầm tay cực thuyết phục khi ứng tuyển kỹ sư phần cứng/nhúng.', seniorTip: 'Chừa test point trên PCB để dễ đo bằng đồng hồ và oscilloscope khi debug.' },
          ],
        },
        {
          semester: 7, year: 4, title: 'Học kỳ 7',
          courses: [
            { code: 'ET4420', name: 'AI ứng dụng trong Tín hiệu & IoT', credits: 3, category: 'elective', whatItTeaches: 'Phân loại tín hiệu y sinh/âm thanh, phát hiện bất thường và nén mô hình AI chạy trên chip.', difficulty: 4, difficultyNote: 'Giao thoa hấp dẫn giữa ngành Điện tử truyền thống và làn sóng AI.', careerApp: 'Edge AI Engineer, Signal Processing & ML, Thiết bị y tế thông minh.', seniorTip: 'Tận dụng dữ liệu công khai (ECG, âm thanh) để làm demo định lượng đẹp.' },
            { code: 'ET4991', name: 'Thực tập kỹ thuật (Doanh nghiệp)', credits: 2, category: 'project', whatItTeaches: 'Thực tập thực tế tại các công ty bán dẫn, điện tử, ô tô hoặc tập đoàn viễn thông.', difficulty: 3, difficultyNote: 'Làm quen thiết bị đo chuyên dụng và quy trình QA/Verification thực tế.', careerApp: 'Bước đệm nhận job chính thức ngay trong năm cuối.', seniorTip: 'Chuẩn bị sẵn tiếng Anh giao tiếp và CV nổi bật kỹ năng mạch/code.' },
          ],
        },
        {
          semester: 8, year: 4, title: 'Học kỳ 8',
          courses: [
            { code: 'ET4995', name: 'Đồ án tốt nghiệp', credits: 6, category: 'project', whatItTeaches: 'Thiết kế hoàn chỉnh phần cứng/vi mạch, thuật toán xử lý tín hiệu hoặc mô phỏng hệ thống viễn thông và bảo vệ trước hội đồng.', difficulty: 5, difficultyNote: 'Cần đo đạc thông số thực tế đầy đủ (tần số, độ lợi, BER, công suất).', careerApp: 'Khẳng định năng lực kỹ sư ĐTVT sẵn sàng làm việc ngay ở R&D hoặc sản xuất.', seniorTip: 'Kiểm tra linh kiện nhập về từ sớm — tránh bị kẹt giao hàng sát tháng bảo vệ.' },
            { code: 'ET4510', name: 'Đo lường & Đánh giá chất lượng hệ thống', credits: 2, category: 'elective', whatItTeaches: 'Kỹ thuật đo kiểm công nghiệp, kiểm tra EMC/EMI cơ bản và tiêu chuẩn chất lượng sản phẩm điện tử.', difficulty: 2, difficultyNote: 'Kiến thức thực tế, nhẹ nhàng và hữu ích khi đi làm nhà máy/lab.', careerApp: 'Test Engineer, QA/QC phần cứng và Kỹ sư phòng lab.', seniorTip: 'Hỏi kỹ các tình huống debug thực tế từ giảng viên phụ trách.' },
          ],
        },
      ],
    },
  },
};

export const ADMIN_MOCK_DATA = {
  isSimulated: true,
  label: 'Dữ liệu mô phỏng — Prototype v1',
  kpis: {
    views7Days: 4820,
    viewsTrend: '+18.2% so với tuần trước',
    aiQuestions: 1945,
    aiTrend: 'Cao điểm 20h00–24h00 (42%)',
    faqAutoResolveRate: 76.4,
    faqTargetNote: 'Mục tiêu báo cáo: 70%–80%',
  },
  topSearchedMajors: [
    { code: 'IT1', name: 'Khoa học Máy tính', count: 1240, color: '#dc2626' },
    { code: 'IT2', name: 'Kỹ thuật Máy tính', count: 980, color: '#ea580c' },
    { code: 'IT-E10', name: 'KH Dữ liệu & AI', count: 865, color: '#f59e0b' },
    { code: 'ET1', name: 'Điện tử - Viễn thông', count: 720, color: '#0ea5e9' },
    { code: 'EE1', name: 'Kỹ thuật Điện', count: 510, color: '#10b981' },
    { code: 'EE2', name: 'Điều khiển - Tự động hóa', count: 495, color: '#8b5cf6' },
  ],
  topAiTopics: [
    { topic: 'Phân biệt IT1, IT2 và IT-E10', count: 512, percent: 26.3, color: '#dc2626' },
    { topic: 'Công thức quy đổi TSA & cộng IELTS', count: 448, percent: 23.0, color: '#f59e0b' },
    { topic: 'Học phí hệ Chuẩn vs Elitech', count: 390, percent: 20.1, color: '#3b82f6' },
    { topic: 'Độ nặng môn đại cương năm 1–2', count: 335, percent: 17.2, color: '#8b5cf6' },
    { topic: 'Học bổng & cơ hội thực tập năm 3', count: 260, percent: 13.4, color: '#10b981' },
  ],
  initialLeads: [
    {
      id: 'LEAD-2026-001',
      fullName: 'Nguyễn Đức Minh',
      phone: '0912345678',
      majorCode: 'IT1',
      question: 'Em đang đạt 25.50 điểm A01, muốn hỏi khác biệt thực tế giữa IT1 và IT2 năm 3–4 để đặt nguyện vọng.',
      context: 'A01 · 25.50 đ · Chưa làm Holland',
      createdAt: '2026-12-22 20:15',
      status: 'Chờ xử lý',
    },
    {
      id: 'LEAD-2026-002',
      fullName: 'Chị Nguyễn Thị Mai (Phụ huynh)',
      phone: '0987654321',
      majorCode: 'IT-E10',
      question: 'Nhờ Ban Tuyển sinh gửi bảng tổng học phí 4 năm hệ chuẩn IT1 so với chương trình tiên tiến IT-E10.',
      context: 'Tra cứu học phí · Phụ huynh',
      createdAt: '2026-12-22 19:40',
      status: 'Đang liên hệ',
    },
  ],
};
