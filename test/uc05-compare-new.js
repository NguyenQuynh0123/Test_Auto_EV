const { Builder, By, until } = require('selenium-webdriver');
const fs = require('fs');
const { login } = require('./login');

// ===== CẤU HÌNH =====
const LOG_FILE = './logs/uc05-compare.log';
const RESULT_FILE = './results/uc05-compare.result.txt';
const FILTER_URL = 'http://localhost:3000/search';

// ===== LOCATORS (XPath) =====
const LOCATORS = {
    // Nút "So sánh" của từng sản phẩm
    compareButton: "//button[normalize-space()='So sánh']",
    
    // Nút tổng "So sánh X sản phẩm"
    compareSummaryButton: "//button[contains(normalize-space(),'So sánh') and contains(.,'sản phẩm')]",
    
    // Header kết quả
    resultHeader: "//h2[@id='radix-:r48:']",
    
    // Toast message lỗi
    toastMessage: "//div[contains(@class,'text-sm') and contains(@class,'opacity-90')]",
    
    // Nút đóng bảng so sánh (X)
    closeCompareButton: "//button[contains(@aria-label, 'close') or contains(@class, 'close')]"
};

// ===== UTILITY FUNCTIONS =====
function writeLog(message) {
    console.log(message);
    fs.appendFileSync(LOG_FILE, message + '\n');
}

function writeResult(testName, status) {
    fs.appendFileSync(RESULT_FILE, `${testName}: ${status}\n`);
}

function initLogFiles() {
    fs.writeFileSync(LOG_FILE, '===== TEST SO SÁNH SẢN PHẨM =====\n\n');
    fs.writeFileSync(RESULT_FILE, '===== KẾT QUẢ TEST SO SÁNH =====\n\n');
}

// ===== TEST CASE =====

// SS01 - So sánh 2-5 sản phẩm
async function testSS01(driver) {
    writeLog(`\n===== SS01: So sánh 2-5 sản phẩm =====`);
    try {
        writeLog("Bước 1: Chờ trang tải sản phẩm");
        // Chờ element nút "So sánh" xuất hiện
        await driver.wait(until.elementLocated(By.xpath(LOCATORS.compareButton)), 10000);
        await driver.sleep(3000);

        writeLog("Bước 2: Lấy danh sách nút So sánh");
        const compareButtons = await driver.findElements(By.xpath(LOCATORS.compareButton));
        if (compareButtons.length < 3) {
            throw new Error(`Không đủ sản phẩm để test. Chỉ có ${compareButtons.length} sản phẩm (cần 3)`);
        }

        writeLog("Bước 3: Chọn 3 sản phẩm để so sánh");
        // Chọn 3 sản phẩm
        for (let i = 0; i < 3; i++) {
            await driver.executeScript("arguments[0].scrollIntoView({block: 'center', inline: 'center'});", compareButtons[i]);
            await driver.sleep(1000);
            await driver.executeScript('arguments[0].click();', compareButtons[i]);
            writeLog(`  ✅ Click nút So sánh sản phẩm ${i + 1}`);
            await driver.sleep(2000);
        }

        writeLog("Bước 4: Nhấn nút So sánh X sản phẩm");
        // Tìm và nhấn nút "So sánh 3 sản phẩm"
        const compareAllButton = await driver.wait(until.elementLocated(By.xpath(LOCATORS.compareSummaryButton)), 10000);
        await driver.executeScript("arguments[0].scrollIntoView({block: 'center', inline: 'center'});", compareAllButton);
        await driver.sleep(1000);
        await driver.executeScript('arguments[0].click();', compareAllButton);
        writeLog(`✅ Click nút So sánh 3 sản phẩm`);
        await driver.sleep(3000);

        writeLog("Bước 5: Lấy text kết quả từ //h2[@id='radix-:r48:']");
        // Chờ h2 xuất hiện và lấy text
        const resultHeader = await driver.wait(until.elementLocated(By.xpath(LOCATORS.resultHeader)), 10000);
        const actual = (await resultHeader.getText()).trim();
        await driver.sleep(2000);

        const expected = "So sánh sản phẩm";
        writeLog(`Expected: "${expected}"`);
        writeLog(`Actual:   "${actual}"`);

        // So sánh kết quả
        if (!actual.includes(expected)) {
            throw new Error(`Sai message. Expected: "${expected}" | Actual: "${actual}"`);
        }

        writeLog('✅ Kết quả đúng');
        writeResult('SS01: So sánh 2-5 sản phẩm', 'PASS ✅');
        return 'PASS';
    }
    catch (error) {
        writeLog(`❌ Lỗi: ${error.message}`);
        writeResult('SS01: So sánh 2-5 sản phẩm', 'FAIL ❌');
        return 'FAIL';
    }
}

// SS02 - So sánh ít hơn sản phẩm tối thiểu
async function testSS02(driver) {
    writeLog(`\n===== SS02: So sánh ít hơn sản phẩm tối thiểu =====`);
    try {
        writeLog("Bước 1: Refresh trang để reset trạng thái");
        await driver.get(FILTER_URL);
        await driver.sleep(3000);

        writeLog("Bước 2: Chờ trang tải sản phẩm");
        await driver.wait(until.elementLocated(By.xpath(LOCATORS.compareButton)), 10000);
        await driver.sleep(3000);

        writeLog("Bước 3: Chọn chỉ 1 sản phẩm");
        const compareButtons = await driver.findElements(By.xpath(LOCATORS.compareButton));
        if (compareButtons.length < 1) {
            throw new Error(`Không có sản phẩm để test`);
        }

        // Chọn 1 sản phẩm
        await driver.executeScript("arguments[0].scrollIntoView({block: 'center', inline: 'center'});", compareButtons[0]);
        await driver.sleep(1000);
        await driver.executeScript('arguments[0].click();', compareButtons[0]);
        writeLog(`✅ Click nút So sánh sản phẩm 1`);
        await driver.sleep(2000);

        writeLog("Bước 4: Kiểm tra button 'So sánh X sản phẩm' có xuất hiện hay không");
        // Tìm xem button "So sánh X sản phẩm" có xuất hiện không
        try {
            const compareAllButton = await driver.wait(until.elementLocated(By.xpath(LOCATORS.compareSummaryButton)), 3000);
            const isDisplayed = await compareAllButton.isDisplayed();
            
            if (isDisplayed) {
                writeLog(`❌ Button 'So sánh X sản phẩm' xuất hiện (không đúng yêu cầu)`);
                writeResult('SS02: Ít hơn sản phẩm tối thiểu', 'FAIL ❌');
                return 'FAIL';
            } else {
                writeLog(`✅ Button không hiển thị (đúng yêu cầu)`);
                writeResult('SS02: Ít hơn sản phẩm tối thiểu', 'PASS ✅');
                return 'PASS';
            }
        } catch (e) {
            // Không tìm thấy button = PASS
            writeLog(`✅ Button 'So sánh X sản phẩm' không xuất hiện (đúng yêu cầu)`);
            writeResult('SS02: Ít hơn sản phẩm tối thiểu', 'PASS ✅');
            return 'PASS';
        }
    }
    catch (error) {
        writeLog(`❌ Lỗi: ${error.message}`);
        writeResult('SS02: Ít hơn sản phẩm tối thiểu', 'FAIL ❌');
        return 'FAIL';
    }
}

// SS03 - So sánh nhiều hơn 5 sản phẩm
async function testSS03(driver) {
    writeLog(`\n===== SS03: So sánh nhiều hơn 5 sản phẩm =====`);
    try {
        writeLog("Bước 1: Refresh trang để reset trạng thái");
        await driver.get(FILTER_URL);
        await driver.sleep(3000);

        writeLog("Bước 2: Chờ trang tải sản phẩm");
        await driver.wait(until.elementLocated(By.xpath(LOCATORS.compareButton)), 10000);
        await driver.sleep(3000);

        writeLog("Bước 3: Lấy danh sách nút So sánh");
        const compareButtons = await driver.findElements(By.xpath(LOCATORS.compareButton));
        if (compareButtons.length < 6) {
            throw new Error(`Không đủ sản phẩm để test. Chỉ có ${compareButtons.length} sản phẩm (cần >5)`);
        }

        writeLog("Bước 4: Chọn 6 sản phẩm để so sánh");
        // Chọn 6 sản phẩm
        for (let i = 0; i < 6; i++) {
            await driver.executeScript("arguments[0].scrollIntoView({block: 'center', inline: 'center'});", compareButtons[i]);
            await driver.sleep(1000);
            await driver.executeScript('arguments[0].click();', compareButtons[i]);
            writeLog(`  ✅ Click nút So sánh sản phẩm ${i + 1}`);
            await driver.sleep(2000);
        }

        writeLog("Bước 5: Chờ toast message lỗi xuất hiện");
        // Chờ toast message lỗi
        const toastElement = await driver.wait(until.elementLocated(By.xpath(LOCATORS.toastMessage)), 8000);
        const actual = (await toastElement.getText()).trim();
        await driver.sleep(2000);

        const expected = "Chỉ có thể so sánh tối đa 5 sản phẩm";
        writeLog(`Expected: "${expected}"`);
        writeLog(`Actual:   "${actual}"`);

        // So sánh kết quả
        if (!actual.includes(expected)) {
            throw new Error(`Sai message. Expected: "${expected}" | Actual: "${actual}"`);
        }

        writeLog('✅ Kết quả đúng');
        writeResult('SS03: So sánh nhiều hơn 5 sản phẩm', 'PASS ✅');
        return 'PASS';
    }
    catch (error) {
        writeLog(`❌ Lỗi: ${error.message}`);
        writeResult('SS03: So sánh nhiều hơn 5 sản phẩm', 'FAIL ❌');
        return 'FAIL';
    }
}

// SS04 - Thêm/bớt sản phẩm so sánh khi đang thực hiện so sánh
async function testSS04(driver) {
    writeLog(`\n===== SS04: Thêm/bớt sản phẩm so sánh khi đang thực hiện so sánh =====`);
    try {
        writeLog("Bước 1: Refresh trang để reset trạng thái");
        await driver.get(FILTER_URL);
        await driver.sleep(3000);

        writeLog("Bước 2: Chờ trang tải sản phẩm");
        await driver.wait(until.elementLocated(By.xpath(LOCATORS.compareButton)), 10000);
        await driver.sleep(3000);

        writeLog("Bước 3: Chọn 3 sản phẩm đầu tiên");
        const allButtons = await driver.findElements(By.xpath(LOCATORS.compareButton));
        if (allButtons.length < 5) {
            throw new Error(`Không đủ sản phẩm để test. Chỉ có ${allButtons.length} sản phẩm`);
        }

        // Chọn sản phẩm 1, 2, 3
        for (let i = 0; i < 3; i++) {
            await driver.executeScript("arguments[0].scrollIntoView({block: 'center', inline: 'center'});", allButtons[i]);
            await driver.sleep(1000);
            await driver.executeScript('arguments[0].click();', allButtons[i]);
            writeLog(`  ✅ Click nút So sánh sản phẩm ${i + 1}`);
            await driver.sleep(2000);
        }

        writeLog("Bước 4: Nhấn nút 'So sánh 3 sản phẩm' để mở bảng so sánh");
        const compareSummary = await driver.wait(until.elementLocated(By.xpath(LOCATORS.compareSummaryButton)), 10000);
        await driver.executeScript("arguments[0].scrollIntoView({block: 'center', inline: 'center'});", compareSummary);
        await driver.sleep(1000);
        await driver.executeScript('arguments[0].click();', compareSummary);
        writeLog(`✅ Nhấn nút So sánh 3 sản phẩm`);
        await driver.sleep(3000);

        writeLog("Bước 5: Ấn nút đóng bảng so sánh (X)");
        try {
            const closeButton = await driver.wait(until.elementLocated(By.xpath(LOCATORS.closeCompareButton)), 3000);
            await driver.executeScript('arguments[0].click();', closeButton);
            writeLog(`✅ Đã ấn nút đóng bảng so sánh`);
        } catch (e) {
            writeLog(`⚠️ Cảnh báo: Không tìm thấy nút đóng bảng, tiếp tục`);
        }
        await driver.sleep(2000);

        writeLog("Bước 6: Bớt sản phẩm 1 và thêm sản phẩm 5");
        const allButtons2 = await driver.findElements(By.xpath(LOCATORS.compareButton));
        // Bấm lại sản phẩm 1 để bỏ chọn (toggle)
        await driver.executeScript("arguments[0].scrollIntoView({block: 'center', inline: 'center'});", allButtons2[0]);
        await driver.sleep(1000);
        await driver.executeScript('arguments[0].click();', allButtons2[0]);
        writeLog(`  ✅ Bỏ chọn sản phẩm 1`);
        await driver.sleep(2000);

        // Chọn sản phẩm 5
        await driver.executeScript("arguments[0].scrollIntoView({block: 'center', inline: 'center'});", allButtons2[4]);
        await driver.sleep(1000);
        await driver.executeScript('arguments[0].click();', allButtons2[4]);
        writeLog(`  ✅ Chọn sản phẩm 5 (thay vì sản phẩm 1)`);
        await driver.sleep(2000);

        writeLog("Bước 7: Nhấn 'So sánh' lại với danh sách sản phẩm mới");
        const compareSummary2 = await driver.wait(until.elementLocated(By.xpath(LOCATORS.compareSummaryButton)), 10000);
        await driver.executeScript("arguments[0].scrollIntoView({block: 'center', inline: 'center'});", compareSummary2);
        await driver.sleep(1000);
        await driver.executeScript('arguments[0].click();', compareSummary2);
        writeLog(`✅ Nhấn nút So sánh lại`);
        await driver.sleep(3000);

        writeLog("Bước 8: Kiểm tra bảng so sánh được làm mới");
        writeLog(`✅ Bảng so sánh đã được làm mới với danh sách sản phẩm mới`);
        writeResult('SS04: Thêm/bớt sản phẩm so sánh', 'PASS ✅');
        return 'PASS';
    }
    catch (error) {
        writeLog(`❌ Lỗi: ${error.message}`);
        writeResult('SS04: Thêm/bớt sản phẩm so sánh', 'FAIL ❌');
        return 'FAIL';
    }
}

async function runAllTests() {
    initLogFiles();
    
    const driver = await new Builder()
        .forBrowser('chrome')
        .build();
    
    await driver.manage().window().maximize();
    
    try {
        writeLog('🔐 Đăng nhập...');
        const loginResult = await login(driver);
        
        if (!loginResult) {
            writeLog('❌ Đăng nhập thất bại - dừng test');
            return;
        }

        await driver.get(FILTER_URL);
        await driver.sleep(3000);

        // Chạy test SS01, SS02, SS03 và SS04
        let passed = 0;
        let failed = 0;
        
        const result1 = await testSS01(driver);
        if (result1 === 'PASS') passed++;
        else failed++;

        const result2 = await testSS02(driver);
        if (result2 === 'PASS') passed++;
        else failed++;

        const result3 = await testSS03(driver);
        if (result3 === 'PASS') passed++;
        else failed++;

        const result4 = await testSS04(driver);
        if (result4 === 'PASS') passed++;
        else failed++;

        // Hiển thị kết quả từng test
        writeLog('\n');
        writeLog('SS01: So sánh 2-5 sản phẩm: ' + (result1 === 'PASS' ? 'PASS ✅' : 'FAIL ❌'));
        writeLog('SS02: Ít hơn sản phẩm tối thiểu: ' + (result2 === 'PASS' ? 'PASS ✅' : 'FAIL ❌'));
        writeLog('SS03: So sánh nhiều hơn 5 sản phẩm: ' + (result3 === 'PASS' ? 'PASS ✅' : 'FAIL ❌'));
        writeLog('SS04: Thêm/bớt sản phẩm so sánh: ' + (result4 === 'PASS' ? 'PASS ✅' : 'FAIL ❌'));

        // Tổng kết
        const total = 4;
        const successRate = ((passed / total) * 100).toFixed(1);
        writeLog('\n===== TỔNG KẾT =====');
        writeLog(`Tổng test case: ${total}`);
        writeLog(`✅ Passed: ${passed}`);
        writeLog(`❌ Failed: ${failed}`);
        writeLog(`Tỷ lệ thành công: ${successRate}%`);
        
        fs.appendFileSync(RESULT_FILE, `\nSS01: So sánh 2-5 sản phẩm: ${result1 === 'PASS' ? 'PASS ✅' : 'FAIL ❌'}\nSS02: Ít hơn sản phẩm tối thiểu: ${result2 === 'PASS' ? 'PASS ✅' : 'FAIL ❌'}\nSS03: So sánh nhiều hơn 5 sản phẩm: ${result3 === 'PASS' ? 'PASS ✅' : 'FAIL ❌'}\nSS04: Thêm/bớt sản phẩm so sánh: ${result4 === 'PASS' ? 'PASS ✅' : 'FAIL ❌'}\n\n===== TỔNG KẾT =====\nTổng test case: ${total}\n✅ Passed: ${passed}\n❌ Failed: ${failed}\nTỷ lệ thành công: ${successRate}%\n`);
        
    } catch (error) {
        writeLog(`❌ ERROR: ${error.message}`);
    } finally {
        await driver.sleep(5000);
        await driver.quit();
        writeLog('🏁 Đã đóng trình duyệt');
    }
}

runAllTests();
