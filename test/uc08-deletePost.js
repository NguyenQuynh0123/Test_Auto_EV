const { Builder, By } = require('selenium-webdriver');
const fs = require('fs');
const { login } = require('./login');

// ===== CẤU HÌNH =====
const TEST_DATA_FILE = './data/uc08-deletePost-data.json';
const LOG_FILE = './logs/uc08-deletePost.log';
const RESULT_FILE = './results/uc08-deletePost.result.txt';

// ===== ĐỌC DATA =====
let TEST_CASES = [];
try {
    const TEST_DATA = JSON.parse(fs.readFileSync(TEST_DATA_FILE, 'utf8'));
    TEST_CASES = TEST_DATA.testCases || [];
} catch (e) {
    // Nếu không có file data, sử dụng test cases mặc định
    TEST_CASES = [
        {
            id: 'XB01',
            name: 'Xóa bài đăng ở trạng thái Đã duyệt'
        },
        {
            id: 'XB04',
            name: 'Xóa bài đăng ở trạng thái Chờ duyệt'
        }
    ];
}

// ===== LOCATORS =====
const TEST_LOCATORS = {
    // Menu profile
    profileMenuButton: By.xpath("//button[starts-with(@id,'radix-') and @aria-haspopup='menu'][2]"),
    myPostsLink: By.xpath("//a[contains(text(),'Tin đăng của tôi')]"),
    
    // Nút xóa cho bài đăng ở trạng thái "Đã duyệt"
    deleteButtonApproved: By.xpath("(//div[normalize-space()='Đã duyệt'])[2]/ancestor::div[contains(@class,'rounded-lg')]//button[contains(.,'Xóa')]"),
    
    // Nút xóa cho bài đăng ở trạng thái "Chờ duyệt"
    deleteButtonPending: By.xpath("(//div[normalize-space()='Chờ duyệt'])[1]/ancestor::div[contains(@class,'rounded-lg')]//button[contains(.,'Xóa')]"),
    
    // Nút xóa cho bài đăng ở trạng thái "Nháp"
    deleteButtonDraft: By.xpath("(//div[normalize-space()='Nháp'])[1]/ancestor::div[contains(@class,'rounded-lg')]//button[contains(.,'Xóa')]"),
    
    // Nút xóa cho bài đăng ở trạng thái "Bị từ chối"
    deleteButtonRejected: By.xpath("(//div[normalize-space()='Từ chối'])[2]/ancestor::div[contains(@class,'rounded-lg')]//button[contains(.,'Xóa')]"),
    
    // Nút xóa trong popup
    confirmDeleteButton: By.xpath("//button[@type='button'][normalize-space()='Xóa']"),
    
    // Thông báo thành công
    successMessage: By.xpath("//div[text()='Bài đăng đã được xóa']"),
    
    // Nút chuyển trang
    nextPageButton: By.xpath("//button[contains(.,'Sau')]"),
    
    // Nút hủy trong popup
    cancelDeleteButton: By.xpath("//button[contains(text(),'Hủy')]"),
    
    // Dialog xác nhận
    confirmDialog: By.xpath("//div[@id='radix-:rgv:']")
};

// ===== UTILITY FUNCTIONS =====
function writeLog(message) {
    console.log(message);
    fs.appendFileSync(LOG_FILE, message + '\n');
}

function writeResult(testId, testName, status, note = '') {
    const statusText = status === 'PASSED' ? 'PASS ✅' : 'FAIL ❌';
    const result = `${testId}: ${testName}: ${statusText}\n`;
    fs.appendFileSync(RESULT_FILE, result);
}

function initLogFiles() {
    fs.writeFileSync(LOG_FILE, `===== TEST XÓA BÀI ĐĂNG =====\n🔐 Đăng nhập...\n\n`);
    fs.writeFileSync(RESULT_FILE, `===== KẾT QUẢ TEST XÓA BÀI ĐĂNG =====\n`);
}

// ===== HELPER FUNCTIONS =====

async function findPostByStatus(driver, statusLocator, statusName) {
    try {
        const deleteButton = await driver.findElement(statusLocator);
        return true;
    } catch (error) {
        return false;
    }
}

// Hàm chung để tìm và click vào nút "Xóa" của bài đăng
async function findAndClickEditPost(driver, statusLocator, statusName) {
    let foundPost = false;
    let pageNumber = 1;
    const maxPages = 20; // Tối đa 20 trang

    while (!foundPost && pageNumber <= maxPages) {
        writeLog(`\n📄 Trang ${pageNumber}:`);
        
        // Kiểm tra xem có bài trên trang hiện tại
        foundPost = await findPostByStatus(driver, statusLocator, statusName);
        
        if (foundPost) {
            writeLog(`✅ Tìm thấy bài "${statusName}"`);
            break;
        }

        // Không tìm thấy, cuộn xuống 500px mỗi lần để tìm
        let scrollSearchDistance = 0;
        const maxScrollSearch = 3000; // Tối đa tìm 3000px

        while (scrollSearchDistance < maxScrollSearch && !foundPost) {
            writeLog(`⬇️ Cuộn xuống 500px để tìm...`);
            await driver.executeScript('window.scrollBy(0, 500);');
            scrollSearchDistance += 500;
            await driver.sleep(3000);

            // Kiểm tra
            foundPost = await findPostByStatus(driver, statusLocator, statusName);
            
            if (foundPost) {
                writeLog(`✅ Tìm thấy bài "${statusName}"`);
                break;
            }
        }

        // Nếu tìm được, break
        if (foundPost) {
            break;
        }

        // Nếu không tìm được, cuộn xuống để ấn "Sau"
        writeLog(`⬇️ Cuộn xuống để ấn nút "Sau"...`);
        await driver.executeScript('window.scrollBy(0, 2000);');
        await driver.sleep(3000);

        // Click nút "Sau" để sang trang
        try {
            const nextBtn = await driver.findElement(TEST_LOCATORS.nextPageButton);
            await nextBtn.click();
            writeLog(`✅ Đã click "Sau", sang trang ${pageNumber + 1}`);
            pageNumber++;
            await driver.sleep(3000);
        } catch (error) {
            writeLog('❌ Không tìm thấy nút "Sau" - đã hết trang');
            break;
        }

        // Sau khi sang trang mới, cuộn lên 2500px để bắt đầu tìm
        writeLog(`⬆️ Cuộn lên 2500px để bắt đầu tìm...`);
        await driver.executeScript('window.scrollBy(0, -2500);');
        await driver.sleep(3000);
    }

    if (!foundPost) {
        writeLog(`❌ Không tìm thấy bài "${statusName}" sau tìm kiếm toàn bộ`);
        return false;
    }

    // Click nút "Xóa"
    const deleteButton = await driver.findElement(statusLocator);
    await deleteButton.click();
    writeLog(`✅ Đã click nút "Xóa" cho bài đăng ${statusName}`);
    
    return true;
}

// ===== TEST CASE EXECUTION =====

// XB01 - Xóa bài đăng ở trạng thái Đã duyệt
async function testDeletePostApproved(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    
    try {
        // Bước 1: Click vào Tin đăng của tôi
        const profileMenuButton = await driver.findElement(TEST_LOCATORS.profileMenuButton);
        await profileMenuButton.click();
        await driver.sleep(3000);
        writeLog('✅ Đã click menu profile');
        
        const myPostsLink = await driver.findElement(TEST_LOCATORS.myPostsLink);
        await myPostsLink.click();
        await driver.sleep(3000);
        writeLog('✅ Đã vào trang Tin đăng của tôi');
        
        // Bước 2: Tìm và click nút Xóa cho bài "Đã duyệt"
        const found = await findAndClickEditPost(driver, TEST_LOCATORS.deleteButtonApproved, 'Đã duyệt');
        if (!found) {
            writeLog('❌ Không tìm thấy bài đăng cần xóa');
            writeResult(tc.id, tc.name, 'FAILED', 'Không tìm thấy bài đăng');
            return 'FAIL';
        }
        await driver.sleep(3000);
        
        // Bước 3: Confirm xóa trong popup
        const confirmButton = await driver.findElement(TEST_LOCATORS.confirmDeleteButton);
        await confirmButton.click();
        await driver.sleep(3000);
        writeLog('✅ Đã confirm xóa');
        
        // Bước 4: Kiểm tra thông báo thành công
        try {
            const toastElement = await driver.findElement(By.xpath("//li[@data-state='open']//div[contains(@class,'opacity-90')]"));
            const actual = await toastElement.getText();
            const expected = "Bài đăng đã được xóa";
            
            writeLog(`Expected: "${expected}"`);
            writeLog(`Actual:   "${actual}"`);
            
            if (actual.trim().includes(expected)) {
                writeLog(`✅ Thông báo đúng`);
                writeResult(tc.id, tc.name, 'PASSED', `Expected: "${expected}" | Actual: "${actual}"`);
                return 'PASS';
            } else {
                writeLog(`❌ Thông báo không đúng`);
                writeResult(tc.id, tc.name, 'FAILED', `Expected: "${expected}" | Actual: "${actual}"`);
                return 'FAIL';
            }
        } catch (e) {
            writeLog(`❌ Không tìm thấy thông báo toast: ${e.message}`);
            writeResult(tc.id, tc.name, 'FAILED', `Không tìm thấy toast: ${e.message}`);
            return 'FAIL';
        }
    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return 'FAIL';
    }
}

// XB02 - Hủy thao tác xóa bài đăng
async function testDeletePostCancel(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    
    try {
        // Bước 1: Click vào Tin đăng của tôi
        const profileMenuButton = await driver.findElement(TEST_LOCATORS.profileMenuButton);
        await profileMenuButton.click();
        await driver.sleep(3000);
        writeLog('✅ Đã click menu profile');
        
        const myPostsLink = await driver.findElement(TEST_LOCATORS.myPostsLink);
        await myPostsLink.click();
        await driver.sleep(3000);
        writeLog('✅ Đã vào trang Tin đăng của tôi');
        
        // Bước 2: Tìm và click nút Xóa cho bài "Chờ duyệt"
        const found = await findAndClickEditPost(driver, TEST_LOCATORS.deleteButtonPending, 'Chờ duyệt');
        if (!found) {
            writeLog('❌ Không tìm thấy bài đăng cần xóa');
            writeResult(tc.id, tc.name, 'FAILED', 'Không tìm thấy bài đăng');
            return 'FAIL';
        }
        await driver.sleep(3000);
        
        // Bước 3: Click nút Hủy trong popup
        const cancelButton = await driver.findElement(TEST_LOCATORS.cancelDeleteButton);
        await cancelButton.click();
        await driver.sleep(3000);
        writeLog('✅ Đã click nút Hủy');
        
        // Bước 4: Kiểm tra dialog đã đóng
        try {
            const dialog = await driver.findElement(TEST_LOCATORS.confirmDialog);
            const isDisplayed = await dialog.isDisplayed();
            if (!isDisplayed) {
                writeLog('✅ Dialog đã đóng');
                writeResult(tc.id, tc.name, 'PASSED', 'Hủy xóa bài đăng thành công');
                return 'PASS';
            } else {
                writeLog('❌ Dialog vẫn còn mở');
                writeResult(tc.id, tc.name, 'FAILED', 'Dialog không đóng');
                return 'FAIL';
            }
        } catch (e) {
            // Nếu không tìm thấy dialog, có nghĩa là nó đã đóng
            writeLog('✅ Dialog đã đóng');
            writeResult(tc.id, tc.name, 'PASSED', 'Hủy xóa bài đăng thành công');
            return 'PASS';
        }
    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return 'FAIL';
    }
}

// XB03 - Xóa bài đăng ở trạng thái Nháp
async function testDeletePostDraft(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    
    try {
        // Bước 1: Click vào Tin đăng của tôi
        const profileMenuButton = await driver.findElement(TEST_LOCATORS.profileMenuButton);
        await profileMenuButton.click();
        await driver.sleep(3000);
        writeLog('✅ Đã click menu profile');
        
        const myPostsLink = await driver.findElement(TEST_LOCATORS.myPostsLink);
        await myPostsLink.click();
        await driver.sleep(3000);
        writeLog('✅ Đã vào trang Tin đăng của tôi');
        
        // Bước 2: Tìm và click nút Xóa cho bài "Nháp"
        const found = await findAndClickEditPost(driver, TEST_LOCATORS.deleteButtonDraft, 'Nháp');
        if (!found) {
            writeLog('❌ Không tìm thấy bài đăng cần xóa');
            writeResult(tc.id, tc.name, 'FAILED', 'Không tìm thấy bài đăng');
            return 'FAIL';
        }
        await driver.sleep(3000);
        
        // Bước 3: Confirm xóa trong popup
        const confirmButton = await driver.findElement(TEST_LOCATORS.confirmDeleteButton);
        await confirmButton.click();
        await driver.sleep(3000);
        writeLog('✅ Đã confirm xóa');
        
        // Bước 4: Kiểm tra thông báo thành công
        try {
            const toastElement = await driver.findElement(By.xpath("//li[@data-state='open']//div[contains(@class,'opacity-90')]"));
            const actual = await toastElement.getText();
            const expected = "Bài đăng đã được xóa";
            
            writeLog(`Expected: "${expected}"`);
            writeLog(`Actual:   "${actual}"`);
            
            if (actual.trim().includes(expected)) {
                writeLog(`✅ Thông báo đúng`);
                writeResult(tc.id, tc.name, 'PASSED', `Expected: "${expected}" | Actual: "${actual}"`);
                return 'PASS';
            } else {
                writeLog(`❌ Thông báo không đúng`);
                writeResult(tc.id, tc.name, 'FAILED', `Expected: "${expected}" | Actual: "${actual}"`);
                return 'FAIL';
            }
        } catch (e) {
            writeLog(`❌ Không tìm thấy thông báo toast: ${e.message}`);
            writeResult(tc.id, tc.name, 'FAILED', `Không tìm thấy toast: ${e.message}`);
            return 'FAIL';
        }
    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return 'FAIL';
    }
}

// XB04 - Xóa bài đăng ở trạng thái Chờ duyệt
async function testDeletePostPending(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    
    try {
        // Bước 1: Click vào Tin đăng của tôi
        const profileMenuButton = await driver.findElement(TEST_LOCATORS.profileMenuButton);
        await profileMenuButton.click();
        await driver.sleep(3000);
        writeLog('✅ Đã click menu profile');
        
        const myPostsLink = await driver.findElement(TEST_LOCATORS.myPostsLink);
        await myPostsLink.click();
        await driver.sleep(3000);
        writeLog('✅ Đã vào trang Tin đăng của tôi');
        
        // Bước 2: Tìm và click nút Xóa cho bài "Chờ duyệt"
        const found = await findAndClickEditPost(driver, TEST_LOCATORS.deleteButtonPending, 'Chờ duyệt');
        if (!found) {
            writeLog('❌ Không tìm thấy bài đăng cần xóa');
            writeResult(tc.id, tc.name, 'FAILED', 'Không tìm thấy bài đăng');
            return 'FAIL';
        }
        await driver.sleep(3000);
        
        // Bước 3: Confirm xóa trong popup
        const confirmButton = await driver.findElement(TEST_LOCATORS.confirmDeleteButton);
        await confirmButton.click();
        await driver.sleep(3000);
        writeLog('✅ Đã confirm xóa');
        
        // Bước 4: Kiểm tra thông báo thành công
        try {
            const toastElement = await driver.findElement(By.xpath("//li[@data-state='open']//div[contains(@class,'opacity-90')]"));
            const actual = await toastElement.getText();
            const expected = "Bài đăng đã được xóa";
            
            writeLog(`Expected: "${expected}"`);
            writeLog(`Actual:   "${actual}"`);
            
            if (actual.trim().includes(expected)) {
                writeLog(`✅ Thông báo đúng`);
                writeResult(tc.id, tc.name, 'PASSED', `Expected: "${expected}" | Actual: "${actual}"`);
                return 'PASS';
            } else {
                writeLog(`❌ Thông báo không đúng`);
                writeResult(tc.id, tc.name, 'FAILED', `Expected: "${expected}" | Actual: "${actual}"`);
                return 'FAIL';
            }
        } catch (e) {
            writeLog(`❌ Không tìm thấy thông báo toast: ${e.message}`);
            writeResult(tc.id, tc.name, 'FAILED', `Không tìm thấy toast: ${e.message}`);
            return 'FAIL';
        }
    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return 'FAIL';
    }
}

// XB05 - Xóa bài đăng ở trạng thái Bị từ chối
async function testDeletePostRejected(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    
    try {
        // Bước 1: Click vào Tin đăng của tôi
        const profileMenuButton = await driver.findElement(TEST_LOCATORS.profileMenuButton);
        await profileMenuButton.click();
        await driver.sleep(3000);
        writeLog('✅ Đã click menu profile');
        
        const myPostsLink = await driver.findElement(TEST_LOCATORS.myPostsLink);
        await myPostsLink.click();
        await driver.sleep(3000);
        writeLog('✅ Đã vào trang Tin đăng của tôi');
        
        // Bước 2: Tìm và click nút Xóa cho bài "Bị từ chối"
        const found = await findAndClickEditPost(driver, TEST_LOCATORS.deleteButtonRejected, 'Từ chối');
        if (!found) {
            writeLog('❌ Không tìm thấy bài đăng cần xóa');
            writeResult(tc.id, tc.name, 'FAILED', 'Không tìm thấy bài đăng');
            return 'FAIL';
        }
        await driver.sleep(3000);
        
        // Bước 3: Confirm xóa trong popup
        const confirmButton = await driver.findElement(TEST_LOCATORS.confirmDeleteButton);
        await confirmButton.click();
        await driver.sleep(3000);
        writeLog('✅ Đã confirm xóa');
        
        // Bước 4: Kiểm tra thông báo thành công
        try {
            const toastElement = await driver.findElement(By.xpath("//li[@data-state='open']//div[contains(@class,'opacity-90')]"));
            const actual = await toastElement.getText();
            const expected = "Bài đăng đã được xóa";
            
            writeLog(`Expected: "${expected}"`);
            writeLog(`Actual:   "${actual}"`);
            
            if (actual.trim().includes(expected)) {
                writeLog(`✅ Thông báo đúng`);
                writeResult(tc.id, tc.name, 'PASSED', `Expected: "${expected}" | Actual: "${actual}"`);
                return 'PASS';
            } else {
                writeLog(`❌ Thông báo không đúng`);
                writeResult(tc.id, tc.name, 'FAILED', `Expected: "${expected}" | Actual: "${actual}"`);
                return 'FAIL';
            }
        } catch (e) {
            writeLog(`❌ Không tìm thấy thông báo toast: ${e.message}`);
            writeResult(tc.id, tc.name, 'FAILED', `Không tìm thấy toast: ${e.message}`);
            return 'FAIL';
        }
    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return 'FAIL';
    }
}

async function runTestCase(driver, tc) {
    if (tc.id === 'XB01') {
        return await testDeletePostApproved(driver, tc);
    } else if (tc.id === 'XB02') {
        return await testDeletePostCancel(driver, tc);
    } else if (tc.id === 'XB03') {
        return await testDeletePostDraft(driver, tc);
    } else if (tc.id === 'XB04') {
        return await testDeletePostPending(driver, tc);
    } else if (tc.id === 'XB05') {
        return await testDeletePostRejected(driver, tc);
    }
    return null;
}

// ===== HÀM CHÍNH =====

async function runTests() {
    initLogFiles();

    let driver;
    let passedCount = 0;
    let failedCount = 0;
    let totalTests = 0;

    try {
        // Khởi tạo WebDriver
        driver = await new Builder().forBrowser('chrome').build();
        await driver.manage().window().maximize();

        // Đăng nhập
        writeLog('🔐 Đăng nhập...');
        await login(driver);
        writeLog('✅ Đã đăng nhập thành công\n');

        // Chạy từng test case
        for (const tc of TEST_CASES) {
            let result = null;
            if (
                tc.id === 'XB01' ||
                tc.id === 'XB02' ||
                tc.id === 'XB03'  ||
                tc.id === 'XB04' ||
                tc.id === 'XB05'
            ) 
            {
                totalTests++;
                result = await runTestCase(driver, tc);
                if (result === 'PASS') {
                    passedCount++;
                } else {
                    failedCount++;
                }
            }
        }

        // Tính tỷ lệ thành công
        const successRate = totalTests > 0 ? ((passedCount / totalTests) * 100).toFixed(1) : 0;

        // Ghi tổng kết
        writeLog('\n===== TỔNG KẾT =====');
        writeLog(`Tổng test case: ${totalTests}`);
        writeLog(`✅ Passed: ${passedCount}`);
        writeLog(`❌ Failed: ${failedCount}`);
        writeLog(`Tỷ lệ thành công: ${successRate}%`);

        // Ghi tổng kết vào file kết quả
        fs.appendFileSync(RESULT_FILE, `\n===== TỔNG KẾT =====\nTổng test case: ${totalTests}\n✅ Passed: ${passedCount}\n❌ Failed: ${failedCount}\nTỷ lệ thành công: ${successRate}%\n`);

    } finally {
        if (driver) {
            await driver.quit();
        }
        writeLog('🏁 Đã đóng trình duyệt');
    }
}

runTests();
