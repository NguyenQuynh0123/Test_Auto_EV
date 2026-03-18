# Automation-EV: Selenium Testing Framework

Dự án Selenium automation testing cho website EV (Electric Vehicle) - http://localhost:3000

## 📁 Cấu trúc dự án

```
Automation-EV/
├── login.js              # Hàm đăng nhập tái sử dụng
├── search.js             # Test chức năng tìm kiếm (6 test cases - 100% PASS)
├── filter.js             # Test chức năng bộ lọc (13 test cases - 76.9% PASS)
├── data/
│   ├── login-data.json   # Dữ liệu đăng nhập
│   ├── search-data.json  # 6 test case cho search
│   └── filter-data.json  # 13 test case cho filter
├── logs/                 # Log file từ quá trình chạy test
├── results/              # Kết quả test
└── node_modules/         # Dependencies
```

## 🚀 Cách chạy

### Chuẩn bị
```bash
npm install
```

### Chạy test tìm kiếm
```bash
node search.js
```
- **Kết quả**: 6/6 PASS (100%)
- **Test cases**: TK1-TK6 (tìm kiếm, lọc, sắp xếp, xóa)

### Chạy test bộ lọc
```bash
node filter.js
```
- **Kết quả**: 10/13 PASS (76.9%)
- **Test cases**: TC01-TC13 (lọc, lưu, tải, xóa, đổi tên)

## 📊 Kết quả chi tiết

### Search Testing (search.js)
| Test | Tên | Kết quả |
|------|-----|---------|
| TK1 | Tìm kiếm theo từ khóa | ✅ PASS |
| TK2 | Lọc theo danh mục | ✅ PASS |
| TK3 | Sắp xếp sản phẩm | ✅ PASS |
| TK4 | Lọc nhiều tiêu chí | ✅ PASS |
| TK5 | Xóa bộ lọc | ✅ PASS |
| TK6 | Tìm kiếm không tìm thấy | ✅ PASS |

### Filter Testing (filter.js)
| Test | Tên | Kết quả | Ghi chú |
|------|-----|---------|---------|
| TC01 | Lọc theo danh mục | ✅ PASS | - |
| TC02 | Lọc theo giá | ✅ PASS | - |
| TC03 | Điều chỉnh nhiều lần | ❌ FAIL | Không có data phù hợp |
| TC04 | Xóa tiêu chí riêng lẻ | ✅ PASS | - |
| TC05 | Xóa toàn bộ bộ lọc | ✅ PASS | - |
| TC06 | Lưu bộ lọc | ✅ PASS | - |
| TC07 | Load bộ lọc đã lưu | ✅ PASS | - |
| TC08 | Đổi tên bộ lọc | ✅ PASS | - |
| TC09 | Xóa bộ lọc đã lưu | ✅ PASS | - |
| TC10 | Không tìm thấy sản phẩm | ✅ PASS | - |
| TC11 | Giá min > max | ❌ FAIL | Website không validate |
| TC12 | Đổi tên với tên trống | ✅ PASS | - |
| TC13 | Lưu với tên trống | ❌ FAIL | Website không validate |

## 🔑 Tài khoản test

- **Phone**: 0796074631
- **Password**: Admin@123
- **URL**: http://localhost:3000

## 📝 File cấu hình chính

### login.js
```javascript
// Hàm đăng nhập tái sử dụng cho tất cả test files
async function login(driver)
```

### search.js
- Sử dụng: `require('./login')` để đăng nhập
- Data: `./data/search-data.json`
- Output: `./logs/search.log`, `./results/search.result.txt`

### filter.js
- Sử dụng: `require('./login')` để đăng nhập
- Data: `./data/filter-data.json`
- Output: `./logs/filter.log`, `./results/filter.result.txt`

## 🛠️ Công nghệ sử dụng

- **Selenium WebDriver**: Browser automation
- **Node.js v24.11.1**: Runtime
- **Chrome**: Browser
- **JSON**: Data storage

## ✅ Các tính năng đã implement

- ✅ Reusable login function
- ✅ Search functionality testing (6/6)
- ✅ Filter functionality testing (10/13)
- ✅ Save/Load/Rename/Delete saved filters
- ✅ Vietnamese naming convention
- ✅ Detailed logging
- ✅ Error handling

## ⚠️ Vấn đề cần xử lý

| TC | Vấn đề | Nguyên nhân |
|----|--------|-----------|
| TC03 | Không tìm thấy kết quả | Website không có data phù hợp |
| TC11 | Không validate min > max | Website không kiểm tra giá |
| TC13 | Không validate tên trống | Website cho phép lưu tên trống |

## 📌 Ghi chú

- Tất cả test đều sử dụng tài khoản test chung
- Log file tự động tạo trong `logs/` folder
- Kết quả test lưu trong `results/` folder
- Các dropdown sử dụng Radix UI với role="combobox"
- Wait time mặc định: 1-2 giây giữa các action

## 🔄 Tiếp theo

Cần implement các module khác:
- Profile functionality
- Product comparison
- Post listing (create/read/update/delete)
- Advanced search
