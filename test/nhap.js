const { Builder, By, until, Key } = require('selenium-webdriver');
const fs = require('fs');
const path = require('path');
const { login } = require('./login');

// ===== CẤU HÌNH =====
const TEST_DATA_FILE = './data/uc11-data.json';
const LOG_FILE = './logs/nhap.log';
const RESULT_FILE = './results/nhap.result.txt';

// ===== ĐỌC DATA =====
const TEST_CASES = JSON.parse(fs.readFileSync(TEST_DATA_FILE, 'utf8'));

// ===== LOCATORS =====
const TEST_LOCATORS = {
    // Nút menu profile
    profileMenuButton: By.xpath("//button[starts-with(@id,'radix-') and @aria-haspopup='menu'][2]"),
    profileMenuItem: By.xpath("//a[@role='menuitem' and normalize-space()='Trang cá nhân']"),

    // Nút chỉnh sửa
    editButton: By.xpath("//button[contains(text(),'Chỉnh sửa')]"),

    // Các trường nhập liệu
    fullNameInput: By.xpath("//input[@name='fullName']"),
    addressTextarea: By.xpath("//textarea[@name='address']"),
    idNumberInput: By.xpath("//input[@name='idNumber']"),

    // Nút lưu thay đổi
    saveButton: By.xpath("//button[contains(text(),'Lưu thay đổi')]"),

    // Nút xem thông tin
    viewInfoButton: By.xpath("//button[normalize-space()='Xem thông tin']"),

    // Các phần tử hiển thị thông tin
    displayedFullName: By.xpath("//div[contains(@class,'items-center')]//h3[contains(@class,'font-semibold')]"),
    displayedAddress: By.xpath("//p[normalize-space()='Địa chỉ']/following-sibling::p"),
    displayedIdNumber: By.xpath("//p[normalize-space()='Số CMND/CCCD']/following-sibling::p"),

}

// ===== HÀM HỖ TRỢ =====

// Ghi log ra console và file
function writeLog(message) {
    console.log(message);
    fs.appendFileSync(LOG_FILE, message + '\n');
}

// Ghi kết quả test
function writeResult(testId, testName, status, note = '') {
    const statusText = status === 'PASSED' ? 'PASS ✅' : 'FAIL ❌';
    let result = `${testId}: ${testName}: ${statusText}`;
    if (note) result += ` - ${note}`;
    result += '\n';
    fs.appendFileSync(RESULT_FILE, result);
}

// Khởi tạo file log
function initLogFiles() {
    const timestamp = new Date().toISOString();
    fs.writeFileSync(LOG_FILE, `===== TEST QUẢN LÝ HỒ SƠ CÁ NHÂN =====\n🔐 Đăng nhập...\n\n`);
    fs.writeFileSync(RESULT_FILE, `===== KẾT QUẢ TEST QUẢN LÝ HỒ SƠ CÁ NHÂN =====\n`);
}
async function clickElement(driver, locator, name = "") {
    let el = await driver.wait(until.elementLocated(locator), 5000);
    await el.click();
    writeLog(`👉 Click: ${name}`);
}

async function clearInput(driver, locator) {
    const input = await driver.wait(until.elementLocated(locator), 5000);
    await input.click();
    // select all + delete (cách chính)
    await input.sendKeys(Key.chord(Key.CONTROL, 'a'));
    await input.sendKeys(Key.BACK_SPACE);
    // clear thêm (phòng trường hợp đặc biệt)
    await input.clear();
}

//CN01 Cập nhật nhiều trường thông tin hợp lệ
async function testUpdateMultipleFields(driver, tc) {
         writeLog(`\n===== TC: ${tc.id} - ${tc.name} =====`);
    try {
        writeLog("Bước 1: Mở menu profile");
        //Mở profile
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "nút menu profile");
        await driver.sleep(1000); // Chờ dropdown

        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "menu Trang cá nhân");

        writeLog("Bước 2: Nhấn chỉnh sửa");
        //Nhấn chỉnh sửa
        await clickElement(driver, TEST_LOCATORS.editButton, "nút chỉnh sửa");

        writeLog("Bước 3: Cập nhật thông tin");
        await clearInput(driver, TEST_LOCATORS.fullNameInput);
        await driver.findElement(TEST_LOCATORS.fullNameInput).sendKeys(tc.data.fullName);

        await clearInput(driver, TEST_LOCATORS.addressTextarea);
        await driver.findElement(TEST_LOCATORS.addressTextarea).sendKeys(tc.data.address);

        await clearInput(driver, TEST_LOCATORS.idNumberInput);
        await driver.findElement(TEST_LOCATORS.idNumberInput).sendKeys(tc.data.idNumber);

        // Lưu thay đổi
        await clickElement(driver, TEST_LOCATORS.saveButton, "nút Lưu thay đổi");
        //chờ thông báo thành công
        await driver.sleep(2000);
        //Xác minh thông tin hiển thị
        // đợi toast xuất hiện
        let toast = await driver.wait(
            until.elementLocated(By.xpath("//div[@data-title]")),
            5000
        );

        let actual = (await toast.getText()).trim();
        let expected = "Cập nhật thông tin profile thành công";

        // so sánh
        if (actual !== expected) {
            throw new Error(`Sai message. Actual: "${actual}" | Expected: "${expected}"`);
        }
        // ===== GHI PASS =====
        writeResult(tc.id, tc.name, "PASSED");
        return true;
    }
    catch (error) {
        // ===== GHI FAIL =====
        writeLog(`❌ Lỗi: ${error.message}`);
        writeResult(tc.id, tc.name, "FAILED", error.message);
        return false;
    }
}

// Hàm chạy test case
async function runTestCase(driver, tc) {
    if (tc.id === 'CN01') {
        return await testUpdateMultipleFields(driver, tc);
    }
}
//Hàm chính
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
        const loginResult = await login(driver);
        if (!loginResult) {
            writeLog('❌ Đăng nhập thất bại - dừng test');
            return;
        }

        // Chạy từng test case (chỉ tính những test đã triển khai)
        for (const tc of TEST_CASES) {
            let result = null;
            if (
                tc.id === 'CN01'
                 
             ) {
                totalTests++;
                result = await runTestCase(driver, tc);
            } else {
                writeLog(`ℹ️ Bỏ qua test ${tc.id} (${tc.name})`);
            }

            if (result === true) passedCount++;
            else if (result === false) failedCount++;

            await driver.sleep(2000);
        }

        writeLog('✅ Hoàn thành các test đã triển khai');

        // Tổng kết
        const successRate = totalTests === 0 ? 0 : ((passedCount / totalTests) * 100).toFixed(1);
        writeLog('\n===== TỔNG KẾT =====');
        writeLog(`Tổng test case: ${totalTests}`);
        writeLog(`✅ Passed: ${passedCount}`);
        writeLog(`❌ Failed: ${failedCount}`);
        writeLog(`Tỷ lệ thành công: ${successRate}%`);
        fs.appendFileSync(RESULT_FILE, `\n===== TỔNG KẾT =====\nTổng test case: ${totalTests}\n✅ Passed: ${passedCount}\n❌ Failed: ${failedCount}\nTỷ lệ thành công: ${successRate}%\n`);

    } catch (e) {
        writeLog(`❌ Lỗi tổng thể: ${e.message}`);
    } finally {
        if (driver) {
            await driver.quit();
            writeLog('🏁 Đã đóng trình duyệt');
        }
    }
}

// Chạy test
runTests().catch(console.error);
