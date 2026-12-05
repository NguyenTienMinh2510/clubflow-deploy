## X2 — Kết quả kiểm tra trực tiếp của Sơn (05/12/2026)
@NguyenTienMinh2510 
**Environment:** main `0d00fd5`, PostgreSQL 17 cô lập, HTTP requests trên backend thật.

| Rule | Result | Evidence |
|---|---|---|
| R5 | PASS | HTTP 201, đúng interviewer, không trùng phòng/giờ, A08 unassigned có lý do. |
| R6 | PARTIAL PASS | Phát hiện đúng xung đột applicant, interviewer và room. Tuy nhiên, PATCH chứa applicationId A03 hai lần trả 200 thay vì 400. |
| R7 | PASS (available scope) | Confirm khi chưa đủ điều kiện trả 409. Confirm hợp lệ trả 200. Ba thao tác thay đổi lịch sau Confirm đều trả 409. |
| S1 | PARTIAL PASS | Các payload injection chính trả 401/401/400; bảng users còn 16 records. NUL byte trả 500 thay vì 4xx. |
| S2 | PASS | Chỉ có .env.example; không phát hiện secret thật qua các mẫu kiểm tra; thiếu JWT_SECRET khiến server thoát với exit code 1. |
| S3 | PASS | GET và preflight từ origin không hợp lệ đều không có Access-Control-Allow-Origin. |

**Confirmed findings:**

1. R6: Duplicate applicationId trong cùng PATCH schedule không bị từ chối.
2. Input validation: NUL byte gây HTTP 500.

Hai finding khớp với kết quả cross-check tự động trước đó.

**Limitations:** Route 04 chưa có trên main. R7 sử dụng SQL để thiết lập trạng thái fixture; cần kiểm tra bổ sung application mutations sau Confirm và S1 trên application search/filter/sort sau khi backend stack được merge.

**Human verification:** Sơn trực tiếp chạy các lệnh, đọc và đối chiếu response. Scripts và hướng dẫn được chuẩn bị bởi Claude Code; kết quả được đối chiếu với ChatGPT.
