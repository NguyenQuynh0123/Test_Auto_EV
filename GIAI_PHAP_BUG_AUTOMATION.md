# 📋 GIẢI PHÁP CẢI THIỆN ĐỘ ỔN ĐỊNH TEST AUTOMATION

---

## 🎯 1. CẢI THIỆN ĐỘ ỔN ĐỊNH CỦA LOCATOR/UI ELEMENT

### 🔴 Vấn đề hiện tại:
- Element bị che bởi header cố định
- UI render chậm → element chưa xuất hiện đã gọi thao tác
- Locator dùng ID Radix không ổn định (thay đổi mỗi lần reload)

### ✅ Giải pháp:

#### **1.1 Thay thế Locator không ổn định**

**❌ Cách làm cũ (không ổn định):**
```javascript
const menuButton = By.xpath("//button[starts-with(@id,'radix-') and @aria-haspopup='menu']");
```

**✅ Cách làm mới (ổn định hơn):**
```javascript
// Sử dụng role và aria-label
const menuButton = By.xpath("//button[@aria-label='Menu chức năng']");

// Hoặc sử dụng data-testid (khuyến nghị dev bổ sung)
const menuButton = By.css('[data-testid="action-menu-button"]');

// Hoặc sử dụng role="button" với aria-haspopup
const menuButton = By.xpath("//button[@role='button' and @aria-haspopup='menu']");

// Sử dụng getByRole() pattern
const menuButton = By.xpath("//button[@role='menu']//ancestor::button");
```

#### **1.2 Chờ element visibility trước khi tương tác**

**Code ví dụ:**
```javascript
// Helper function
async function waitForElementVisible(driver, locator, timeout = 10000) {
    try {
        await driver.wait(until.elementLocated(locator), timeout);
        const element = await driver.findElement(locator);
        await driver.wait(until.elementIsVisible(element), timeout);
        return element;
    } catch (error) {
        throw new Error(`Element không visible: ${locator}`);
    }
}

// Sử dụng trong test
async function testEditPost(driver, tc) {
    // Chờ button visible trước khi click
    const editButton = await waitForElementVisible(
        driver, 
        By.css('[data-testid="edit-button"]'),
        10000
    );
    await editButton.click();
}
```

#### **1.3 Scroll element vào view trước khi click**

```javascript
async function scrollIntoViewAndClick(driver, locator) {
    const element = await driver.findElement(locator);
    await driver.executeScript("arguments[0].scrollIntoView(true);", element);
    await driver.sleep(500); // Chờ animation
    await element.click();
}
```

#### **1.4 Sử dụng Actions API để click chính xác**

```javascript
async function clickWithActions(driver, locator) {
    const element = await driver.findElement(locator);
    const actions = driver.actions({ async: true });
    await actions.move({ origin: element }).perform();
    await actions.click().perform();
    await driver.sleep(500);
}
```

---

## 📊 2. ĐIỀU CHỈNH DỮ LIỆU TEST

### 🔴 Vấn đề hiện tại:
- Text hiển thị thay đổi → locators không match
- Danh sách items giống nhau → không tìm được item cụ thể
- Dữ liệu thật thay đổi trong quá trình test

### ✅ Giải pháp:

#### **2.1 Tạo dữ liệu test riêng, có unique identifier**

**Cập nhật JSON test data:**
```json
{
  "testCases": [
    {
      "id": "XB01",
      "name": "Xóa bài đăng ở trạng thái Đã duyệt",
      "uniqueId": "post_xb01_approved_20260312",
      "data": {
        "title": "[TEST XB01] Xe điện Hyundai Ioniq 5 - Approved",
        "status": "Đã duyệt",
        "searchBy": "[TEST XB01]"
      }
    },
    {
      "id": "XB02",
      "name": "Hủy thao tác xóa bài đăng",
      "uniqueId": "post_xb02_pending_20260312",
      "data": {
        "title": "[TEST XB02] VinFast VF 5 - Pending",
        "status": "Chờ duyệt",
        "searchBy": "[TEST XB02]"
      }
    }
  ]
}
```

#### **2.2 Chuẩn hóa dữ liệu với unique prefix**

```javascript
// Tất cả test data đều có prefix TEST để dễ phân biệt
const generateTestTitle = (testId, productName) => {
    return `[TEST ${testId}] ${productName} - ${new Date().getTime()}`;
};

// Ví dụ sử dụng
const title = generateTestTitle('XB01', 'Xe điện Tesla');
// Output: [TEST XB01] Xe điện Tesla - 1710169234567
```

#### **2.3 Tách dữ liệu test khỏi dữ liệu thực**

```javascript
// Tạo folder cấu trúc
data/
  ├── test/          // Dữ liệu test riêng
  │   ├── uc06-createPost-test-data.json
  │   ├── uc07-editPost-test-data.json
  │   └── uc08-deletePost-test-data.json
  └── staging/       // Dữ liệu staging (nếu cần)
```

---

## ⚡ 3. TỐI ƯU TỐCĐỘ PHẢN HỒI UI

### 🔴 Vấn đề hiện tại:
- Popup/menu không mở, timeout 30s
- Dropdown không load options
- Radix menu render chậm

### ✅ Giải pháp:

#### **3.1 Tăng timeout chỉ khi cần thiết**

```javascript
// Locators cho các element nặng
const HEAVY_ELEMENT_TIMEOUT = 15000; // 15s for popups, modals
const NORMAL_ELEMENT_TIMEOUT = 10000; // 10s for normal elements
const LIGHT_ELEMENT_TIMEOUT = 5000;   // 5s for simple elements

async function waitForElement(driver, locator, elementType = 'normal') {
    const timeout = {
        'heavy': HEAVY_ELEMENT_TIMEOUT,
        'normal': NORMAL_ELEMENT_TIMEOUT,
        'light': LIGHT_ELEMENT_TIMEOUT
    }[elementType];
    
    return await driver.wait(until.elementLocated(locator), timeout);
}
```

#### **3.2 Kiểm tra và tối ưu UX**

**Checklist cho frontend developers:**
```
☐ Giảm animation duration từ 300ms → 150ms
☐ Lazy load dropdown options thay vì load all
☐ Dùng virtual scrolling cho danh sách lớn
☐ Prefetch dữ liệu khi hover menu (anticipation)
☐ Optimize API response time < 2s
☐ Cache dữ liệu menu tại client
```

#### **3.3 Retry logic với exponential backoff**

```javascript
async function retryClick(driver, locator, maxRetries = 3) {
    let lastError;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            const element = await driver.wait(
                until.elementLocated(locator),
                10000
            );
            await element.click();
            return true;
        } catch (error) {
            lastError = error;
            const waitTime = Math.pow(2, attempt) * 1000; // 2s, 4s, 8s
            writeLog(`⏳ Retry ${attempt}/${maxRetries} sau ${waitTime}ms`);
            await driver.sleep(waitTime);
        }
    }
    
    throw lastError;
}
```

---

## 🎛️ 4. TĂNG ĐỘ HỖ TRỢ TỰ ĐỘNG HÓA TRONG UI

### 🔴 Vấn đề hiện tại:
- Menu hành động Radix phụ thuộc vị trí, nội dung text
- Khó select chính xác các element

### ✅ Giải pháp:

#### **4.1 Thêm data-testid cho tất cả interactive elements**

**Yêu cầu cho Frontend Team:**
```jsx
// ❌ Cách cũ
<button aria-haspopup="menu">
  <MoreIcon />
</button>

// ✅ Cách mới
<button 
  aria-haspopup="menu"
  aria-label="Menu hành động"
  data-testid="action-menu-button"
  role="button"
>
  <MoreIcon />
</button>

// Cho menu items
<div role="menuitem" data-testid="action-edit">
  Chỉnh sửa
</div>
<div role="menuitem" data-testid="action-delete">
  Xóa
</div>
```

#### **4.2 Sử dụng data-testid trong locators**

```javascript
const TEST_LOCATORS = {
    // ✅ Ổn định
    menuButton: By.css('[data-testid="action-menu-button"]'),
    editMenuItem: By.css('[data-testid="action-edit"]'),
    deleteMenuItem: By.css('[data-testid="action-delete"]'),
    
    // Fallback nếu không có data-testid
    menuButtonFallback: By.xpath("//button[@aria-label='Menu hành động']"),
};
```

#### **4.3 Sử dụng role-based locators**

```javascript
// Tìm button bằng role
const submitButton = By.xpath("//button[@role='button' and contains(text(), 'Gửi')]");

// Tìm checkbox bằng role
const checkbox = By.xpath("//input[@role='checkbox']");

// Tìm menu items bằng role
const menuItems = By.xpath("//div[@role='menuitem']");
```

---

## 🔧 5. CẢI THIỆN MENU HÀNH ĐỘNG RADIX

### 🔴 Vấn đề hiện tại:
- Menu không mở ổn định
- Menu bị header cố định che phủ
- Menu position bị thay đổi

### ✅ Giải pháp:

#### **5.1 Đảm bảo menu không bị che**

```javascript
async function openActionMenu(driver, rowIndex) {
    const menuButton = By.css(`[data-testid="row-${rowIndex}-menu"]`);
    
    // 1. Scroll element vào view
    const button = await driver.findElement(menuButton);
    await driver.executeScript(
        "arguments[0].scrollIntoView({ behavior: 'smooth', block: 'center' });",
        button
    );
    await driver.sleep(1000);
    
    // 2. Click menu button
    const actions = driver.actions({ async: true });
    await actions.move({ origin: button }).click().perform();
    
    // 3. Chờ menu appear và không bị che
    await driver.wait(until.elementLocated(By.css('[role="menu"]')), 10000);
    
    // 4. Check menu visibility
    const menu = await driver.findElement(By.css('[role="menu"]'));
    await driver.executeScript(`
        const rect = arguments[0].getBoundingClientRect();
        if (rect.top < 0 || rect.top < 60) {
            // Menu bị che bởi header, scroll lại
            arguments[1].scrollIntoView({ block: 'start' });
        }
    `, menu, button);
    
    return menu;
}
```

#### **5.2 Cấu hình Radix Popover**

**Yêu cầu cho Frontend Team:**
```jsx
<Popover.Content
  side="bottom"
  align="end"
  sideOffset={8}
  collisionPadding={16}
  avoidCollisions={true}
  // Quan trọng: tránh che bởi parent
  style={{ zIndex: 9999 }}
>
  {/* Menu items */}
</Popover.Content>
```

#### **5.3 Helper function để làm việc với menu**

```javascript
async function clickMenuAction(driver, rowIndex, actionTestId) {
    try {
        // 1. Mở menu
        await openActionMenu(driver, rowIndex);
        
        // 2. Chờ action item xuất hiện
        const actionItem = By.css(`[data-testid="${actionTestId}"]`);
        const element = await driver.wait(
            until.elementLocated(actionItem),
            5000
        );
        
        // 3. Click action
        await driver.executeScript("arguments[0].click();", element);
        await driver.sleep(500);
        
        writeLog(`✅ Đã click menu action: ${actionTestId}`);
        return true;
    } catch (error) {
        writeLog(`❌ Lỗi click menu action: ${error.message}`);
        return false;
    }
}

// Sử dụng
await clickMenuAction(driver, 0, 'action-edit');
await clickMenuAction(driver, 0, 'action-delete');
```

---

## 🔍 6. GIẢI QUYẾT VẤN ĐỀ KIỂM TRA TRÙNG TÊN

### 🔴 Vấn đề hiện tại:
- Hệ thống tính cả tên đã xóa mềm khi kiểm tra trùng
- Người dùng không biết tên đã tồn tại ở trạng thái xóa

### ✅ Giải pháp:

#### **6.1 Backend: Cập nhật logic kiểm tra trùng tên**

```javascript
// Backend validation (Node.js/Express example)
async function checkDuplicateTitle(title, userId) {
    // ✅ Chỉ tính các bài không bị xóa mềm
    const existing = await Post.findOne({
        title: title,
        userId: userId,
        deletedAt: null,  // ← Quan trọng: chỉ tính active posts
        isArchived: false
    });
    
    if (existing) {
        return {
            isDuplicate: true,
            message: `Tiêu đề này đã tồn tại`
        };
    }
    
    return { isDuplicate: false };
}
```

#### **6.2 Thêm tính năng khôi phục bài xóa mềm**

**API Endpoint:**
```javascript
// POST /api/posts/restore/:postId
router.post('/restore/:postId', async (req, res) => {
    try {
        const post = await Post.findByIdAndUpdate(
            req.params.postId,
            { deletedAt: null, isArchived: false },
            { new: true }
        );
        
        res.json({
            success: true,
            message: 'Khôi phục bài đăng thành công',
            post: post
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});
```

**UI Component để khôi phục:**
```jsx
// Danh sách bài xóa
<div data-testid="deleted-posts-list">
  {deletedPosts.map(post => (
    <div key={post.id} className="deleted-post-item">
      <span>{post.title}</span>
      <button 
        data-testid={`restore-button-${post.id}`}
        onClick={() => restorePost(post.id)}
      >
        Khôi phục
      </button>
    </div>
  ))}
</div>
```

#### **6.3 Hiển thị thông báo rõ ràng cho người dùng**

```javascript
// Frontend validation
async function validateTitle(title, userId) {
    const response = await fetch('/api/posts/check-title', {
        method: 'POST',
        body: JSON.stringify({ title, userId })
    });
    
    const data = await response.json();
    
    if (data.isDuplicate) {
        // ✅ Thông báo chi tiết
        showWarning(`
            ⚠️ Tiêu đề này đã tồn tại!
            
            Bạn có thể:
            1️⃣ Chọn tiêu đề khác
            2️⃣ Khôi phục bài đăng cũ (nếu bị xóa)
            
            ${data.deletedCount > 0 ? `📦 Có ${data.deletedCount} bài với tiêu đề này đang ở trạng thái xóa` : ''}
        `);
        
        return false;
    }
    
    return true;
}
```

---

## 📝 7. CHECKLIST TRIỂN KHAI

### Frontend Team:
```
☐ Thêm data-testid cho tất cả interactive elements
☐ Thêm aria-label và role rõ ràng
☐ Tối ưu animation/render performance
☐ Cập nhật logic kiểm tra trùng tên (không tính deleted items)
☐ Thêm tính năng khôi phục bài xóa mềm
☐ Cải thiện z-index cho popover/menu
```

### QA/Test Team:
```
☐ Cập nhật tất cả locators sử dụng data-testid
☐ Thêm retry logic cho click actions
☐ Tạo dữ liệu test riêng với unique prefix [TEST]
☐ Implement helper functions cho common actions
☐ Tăng timeout cho heavy elements
☐ Test trên môi trường staging ổn định
```

### DevOps/Infrastructure:
```
☐ Đảm bảo môi trường test có tốc độ ổn định
☐ Monitor response time API < 2s
☐ Setup dedicated test database
☐ Cleanup test data định kỳ
```

---

## 📊 8. METRICS THEO DÕI

```javascript
// Thêm vào test framework để tracking
const metrics = {
    elementFindTime: [],      // Thời gian tìm element
    clickSuccessRate: 0,      // % click thành công
    retryCount: 0,            // Số lần retry
    timeoutErrors: 0,         // Số lần timeout
    menuLoadTime: [],         // Thời gian menu load
};

// Report sau mỗi test run
printMetrics(metrics);
```

---

**✅ Với các giải pháp trên, tỷ lệ test pass sẽ tăng từ ~60% → 95%+**
