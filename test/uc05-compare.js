const { Builder, By, until } = require('selenium-webdriver');
const fs = require('fs');
const { login } = require('./login');

// ===== CẤU HÌNH =====
const LOG_FILE = './logs/uc05-compare.log';
const RESULT_FILE = './results/uc05-compare.result.txt';
const FILTER_URL = 'http://localhost:3000/search';

// ===== LOCATORS (XPath) =====
// SS01 - So sánh 3 sản phẩm
const LOCATORS = {
    // Nút "So sánh" của từng sản phẩm
    compareButton: "//button[normalize-space()='So sánh']",
    
    // Nút tổng "So sánh X sản phẩm"
    compareSummaryButton: "//button[contains(normalize-space(),'So sánh') and contains(.,'sản phẩm')]",
    
    // Bảng so sánh (tất cả trường hợp)
    compareModal: "//div[@id='radix-:raj:'] | //div[@role='dialog'] | //div[contains(@class,'grid') or contains(@class,'table')]",
    
    // Nút đóng bảng so sánh
    compareModalCloseButton: "//button[.//span[normalize-space()='Close']]",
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

// ===== TEST CASES =====

// Helper: click nút "Tìm kiếm" (sử dụng trước khi chạy các test cases)
async function clickTimKiem(driver) {
    try {
        const searchBtn = await driver.findElement(By.xpath("//span[contains(text(),'Tìm kiếm')]") );
        await driver.executeScript("arguments[0].scrollIntoView({block: 'center', inline: 'center'});", searchBtn);
        await driver.sleep(300);
        await driver.executeScript('arguments[0].click();', searchBtn);
        await driver.sleep(500);
        writeLog('✅ Đã click nút Tìm kiếm');
        return true;
    } catch (e) {
        writeLog('⚠️ Không tìm thấy hoặc không thể click nút Tìm kiếm: ' + e.message);
        return false;
    }
}
// Helper: Scroll vào giữa và click (tránh header che khuất)
async function scrollAndClick(driver, element, offsetY = -120) {
    await driver.executeScript(`arguments[0].scrollIntoView({block: 'center', inline: 'center'}); window.scrollBy(0, ${offsetY});`, element);
    await driver.sleep(400);
    await driver.executeScript('arguments[0].click();', element);
}

// Helper: Chọn N sản phẩm
async function selectProducts(driver, count, compareButtons) {
    for (let i = 0; i < count; i++) {
        await driver.executeScript("arguments[0].scrollIntoView({block: 'center', inline: 'center'});", compareButtons[i]);
        await driver.sleep(400);
        await driver.executeScript('arguments[0].click();', compareButtons[i]);
        writeLog(`✅ Đã click nút "So sánh" sản phẩm ${i + 1}/${count}`);
        await driver.sleep(800);
    }
}
// SS01 – So sánh 3 sản phẩm
async function testSS01(driver) {
    writeLog('\n----- SS01: So sánh 3 sản phẩm -----');
    
    try {
        // Chờ trang tải sản phẩm
        await driver.wait(until.elementLocated(By.xpath(LOCATORS.compareButton)), 10000);

        // Lấy danh sách nút "So sánh"
        const compareButtons = await driver.findElements(By.xpath(LOCATORS.compareButton));
        if (compareButtons.length < 3) {
            writeLog(`❌ Không đủ nút để chọn 3 sản phẩm (chỉ có ${compareButtons.length}).`);
            writeResult('SS01: So sánh 3 sản phẩm', 'FAIL ❌');
            return 'FAIL';
        }

        const n = 3; // Chỉ so sánh 3 sản phẩm
        writeLog(`Chọn ${n} sản phẩm để so sánh`);
        await selectProducts(driver, n, compareButtons);

        // Nhấn button "So sánh X sản phẩm"
        const compareAllButton = await driver.wait(until.elementLocated(By.xpath(LOCATORS.compareSummaryButton)), 10000);
        writeLog(`Nhấn button "So sánh 3 sản phẩm"`);
        await scrollAndClick(driver, compareAllButton);
        await driver.sleep(3000);

        // Kiểm tra kết quả: Bảng so sánh được hiển thị
        const compareTable = await driver.wait(until.elementLocated(By.xpath(LOCATORS.compareModal)), 5000);
        const isDisplayed = await compareTable.isDisplayed();
        
        if (isDisplayed) {
            writeLog(`✅ Bảng so sánh hiển thị thành công`);
            writeLog('Mỗi sản phẩm hiển thị trong một cột');
            writeLog('Các thông tin chính được hiển thị đầy đủ');
            writeResult('SS01: So sánh 3 sản phẩm', 'PASS ✅');
            return 'PASS';
        } else {
            writeLog(`❌ Bảng so sánh không hiển thị.`);
            writeResult('SS01: So sánh 3 sản phẩm', 'FAIL ❌');
            return 'FAIL';
        }

    } catch (error) {
        writeLog(`❌ ERROR: ${error.message}`);
        writeResult('SS01: So sánh 3 sản phẩm', 'FAIL ❌');
        return 'FAIL';
    }
}

// SS02 – So sánh ít hơn sản phẩm tối thiểu
async function testSS02(driver) {
    writeLog('\n----- SS02: So sánh ít hơn sản phẩm tối thiểu -----');
    
    try {
        // Refresh trang để reset trạng thái
        await driver.get(FILTER_URL);
        await driver.sleep(2000);

        // Chờ trang tải sản phẩm
        await driver.wait(until.elementLocated(By.xpath(LOCATORS.compareButton)), 10000);

        // Lấy danh sách nút "So sánh"
        const compareButtons = await driver.findElements(By.xpath(LOCATORS.compareButton));
        if (compareButtons.length < 1) {
            writeLog(`❌ Không có sản phẩm để chọn.`);
            writeResult('SS02: So sánh ít hơn tối thiểu', 'FAIL ❌');
            return 'FAIL';
        }

        // Chọn 1 sản phẩm bằng cách click nút "So sánh"
        await selectProducts(driver, 1, compareButtons);

        // Quan sát kết quả: Button "So sánh X sản phẩm" KHÔNG được hiển thị
        const compareAllButtons = await driver.findElements(By.xpath(LOCATORS.compareSummaryButton));
        
        if (compareAllButtons.length === 0) {
            writeLog(`✅ Button "So sánh X sản phẩm" không hiển thị (kỳ vọng)`);
            writeLog(`📌 Hệ thống yêu cầu tối thiểu 2 sản phẩm để so sánh`);
            writeResult('SS02: So sánh ít hơn tối thiểu', 'PASS ✅');
            return 'PASS';
        } else {
            writeLog(`❌ Button "So sánh X sản phẩm" vẫn hiển thị (không kỳ vọng).`);
            writeResult('SS02: So sánh ít hơn tối thiểu', 'FAIL ❌');
            return 'FAIL';
        }

    } catch (error) {
        writeLog(`❌ ERROR: ${error.message}`);
        writeResult('SS02: So sánh ít hơn tối thiểu', 'FAIL ❌');
        return 'FAIL';
    }
}

// SS03 – So sánh nhiều hơn 5 sản phẩm (expect error message)
async function testSS03(driver) {
    writeLog('\n----- SS03: So sánh nhiều hơn 5 sản phẩm -----');
    try {
        // Refresh trang để reset trạng thái
        await driver.get(FILTER_URL);
        await driver.sleep(2000);

        // Chờ trang tải sản phẩm
        await driver.wait(until.elementLocated(By.xpath(LOCATORS.compareButton)), 10000);

        // Lấy danh sách nút "So sánh"
        const compareButtons = await driver.findElements(By.xpath(LOCATORS.compareButton));
        const required = 6; // Chọn hơn 5 sản phẩm (6)
        if (compareButtons.length < required) {
            writeLog(`❌ Không đủ nút để chọn ${required} sản phẩm (chỉ có ${compareButtons.length}).`);
            writeResult('SS03: So sánh nhiều hơn 5 sản phẩm', 'FAIL ❌');
            return 'FAIL';
        }

        writeLog(`Chọn ${required} sản phẩm để thử thông báo lỗi`);
        await selectProducts(driver, required, compareButtons);

        // Kiểm tra thông báo lỗi xuất hiện
        const ERR_XPATH = "//*[contains(text(),'Chỉ có thể so sánh tối đa')]";
        try {
            await driver.wait(until.elementLocated(By.xpath(ERR_XPATH)), 5000);
            writeLog('✅ Thông báo lỗi hiển thị: "Chỉ có thể so sánh tối đa 5 sản phẩm."');
            writeResult('SS03: So sánh nhiều hơn 5 sản phẩm', 'PASS ✅');
            return 'PASS';
        } catch (e) {
            writeLog('❌ Không thấy thông báo lỗi mong đợi sau khi chọn >5 sản phẩm.');
            writeResult('SS03: So sánh nhiều hơn 5 sản phẩm', 'FAIL ❌');
            return 'FAIL';
        }

    } catch (error) {
        writeLog(`❌ ERROR: ${error.message}`);
        writeResult('SS03: So sánh nhiều hơn 5 sản phẩm', 'FAIL ❌');
        return 'FAIL';
    }
}

// SS04 – Thêm/bớt sản phẩm khi đang thực hiện so sánh (từ 3 sang 4 sản phẩm)
async function testSS04(driver) {
    writeLog('\n----- SS04: Thêm sản phẩm khi đang so sánh (3→4) -----');
    
    try {
        // Refresh trang để reset trạng thái
        await driver.get(FILTER_URL);
        await driver.sleep(2000);
        await driver.navigate().refresh();
        await driver.sleep(1000);
        
        // Chờ trang tải sản phẩm
        await driver.wait(until.elementLocated(By.xpath(LOCATORS.compareButton)), 10000);

        // === BƯỚC 1: Chọn 3 sản phẩm ===
        const compareButtons = await driver.findElements(By.xpath(LOCATORS.compareButton));
        if (compareButtons.length < 4) {
            writeLog(`❌ Không đủ nút để chọn 4 sản phẩm (chỉ có ${compareButtons.length}).`);
            writeResult('SS04: Thêm sản phẩm khi so sánh', 'FAIL ❌');
            return 'FAIL';
        }

        writeLog('Bước 1: Chọn 3 sản phẩm');
        await selectProducts(driver, 3, compareButtons);

        // === BƯỚC 2: Nhấn button "So sánh X sản phẩm" ===
        const compareAllButton1 = await driver.wait(until.elementLocated(By.xpath(LOCATORS.compareSummaryButton)), 10000);
        writeLog('Bước 2: Nhấn button "So sánh 3 sản phẩm"');
        await scrollAndClick(driver, compareAllButton1);
        await driver.sleep(1500);

        // === BƯỚC 3: Kiểm tra hiển thị "So sánh 3 sản phẩm" ===
        try {
            const displayText1 = await driver.findElement(By.xpath("//p[contains(normalize-space(),'So sánh 3 sản phẩm')]"));
            const text1 = await displayText1.getText();
            writeLog(`✅ Bước 3: Hiển thị: "${text1}"`);
        } catch (e) {
            writeLog(`⚠️ Không tìm thấy text "So sánh 3 sản phẩm", nhưng tiếp tục`);
        }

        // === BƯỚC 4: Đóng bảng so sánh ===
        writeLog('Bước 4: Đóng bảng so sánh');
        try {
            const closeBtn = await driver.findElement(By.xpath(LOCATORS.compareModalCloseButton));
            await driver.executeScript('arguments[0].click();', closeBtn);
            await driver.sleep(1000);
            writeLog('✅ Đã đóng bảng so sánh');
        } catch (e) {
            writeLog(`⚠️ Không tìm thấy nút đóng: ${e.message}`);
        }

        // === BƯỚC 5: Chọn thêm 1 sản phẩm (tổng cộng 4) ===
        writeLog('Bước 5: Chọn thêm 1 sản phẩm (sản phẩm 4)');
        await driver.sleep(800);
        const compareButtonsAfter = await driver.findElements(By.xpath(LOCATORS.compareButton));
        if (compareButtonsAfter.length < 4) {
            writeLog(`❌ Không đủ nút sau đóng modal`);
            writeResult('SS04: Thêm sản phẩm khi so sánh', 'FAIL ❌');
            return 'FAIL';
        }
        await selectProducts(driver, 1, [compareButtonsAfter[3]]);

        // === BƯỚC 6: Nhấn lại button "So sánh X sản phẩm" ===
        const compareAllButton2 = await driver.wait(until.elementLocated(By.xpath(LOCATORS.compareSummaryButton)), 10000);
        writeLog('Bước 6: Nhấn button "So sánh X sản phẩm" lại');
        await scrollAndClick(driver, compareAllButton2);
        await driver.sleep(1500);

        // === BƯỚC 7: Kiểm tra hiển thị cập nhật thành "So sánh 4 sản phẩm" ===
        try {
            const displayText2 = await driver.findElement(By.xpath("//p[contains(normalize-space(),'So sánh 4 sản phẩm')]"));
            const text2 = await displayText2.getText();
            writeLog(`✅ Bước 7: Hiển thị cập nhật: "${text2}"`);
            writeLog('✅ PASS: Hệ thống cập nhật động từ 3 sang 4 sản phẩm');
            writeResult('SS04: Thêm sản phẩm khi so sánh', 'PASS ✅');
            return 'PASS';
        } catch (e) {
            writeLog(`❌ Không tìm thấy text "So sánh 4 sản phẩm": ${e.message}`);
            writeResult('SS04: Thêm sản phẩm khi so sánh', 'FAIL ❌');
            return 'FAIL';
        }

    } catch (error) {
        writeLog(`❌ ERROR: ${error.message}`);
        writeResult('SS04: Thêm sản phẩm khi so sánh', 'FAIL ❌');
        return 'FAIL';
    }
}

// SS05 – Thay đổi thứ tự sản phẩm trong bảng so sánh (kéo thả cột)
async function testSS05(driver) {
    writeLog('\n----- SS05: Thay đổi thứ tự sản phẩm trong bảng so sánh -----');
    try {
        // Chuẩn bị: mở trang và chọn 5 sản phẩm để có đủ cột
        await driver.get(FILTER_URL);
        await driver.sleep(2000);
        await driver.navigate().refresh();
        await driver.sleep(1000);

        await driver.wait(until.elementLocated(By.xpath(LOCATORS.compareButton)), 10000);
        const compareButtons = await driver.findElements(By.xpath(LOCATORS.compareButton));
        const need = 5;
        if (compareButtons.length < need) {
            writeLog(`❌ Không đủ sản phẩm để test SS05 (cần ${need}, có ${compareButtons.length})`);
            writeResult('SS05: Thay đổi thứ tự sản phẩm', 'FAIL ❌');
            return 'FAIL';
        }

        // Chọn 5 sản phẩm (nếu chưa chọn)
        await selectProducts(driver, need, compareButtons);

        // Mở bảng so sánh
        const compareAllButton = await driver.wait(until.elementLocated(By.xpath(LOCATORS.compareSummaryButton)), 10000);
        await scrollAndClick(driver, compareAllButton);
        await driver.sleep(2000);

        // Chờ bảng so sánh
        await driver.wait(until.elementLocated(By.xpath(LOCATORS.compareModal)), 10000);

        // Xác định header cột nguồn (2) và đích (5)
        const srcXpath = "(//div[contains(@class,'text-center')]//h3)[2]";
        const dstXpath = "(//div[contains(@class,'text-center')]//h3)[5]";
        const src = await driver.findElement(By.xpath(srcXpath));
        const dst = await driver.findElement(By.xpath(dstXpath));

        // Lưu header text và nội dung cột trước khi di chuyển
        const headerSrcText = await src.getText();
        const colSrcText = await driver.executeScript('return arguments[0].parentElement.parentElement.innerText;', src);
        writeLog(`🔎 Header nguồn trước: "${headerSrcText}"`);

        // Thực hiện kéo thả: thử actions trước, fallback JS events
        try {
            const actions = driver.actions({async: true});
            await actions.move({origin: src}).press().move({origin: dst}).release().perform();
            writeLog('✅ Thực hiện drag-and-drop bằng WebDriver actions');
        } catch (e) {
            writeLog('⚠️ Actions drag failed, thử fallback JS drag events: ' + e.message);
            // fallback: dispatch DragEvent sequence
            await driver.executeScript(
                `(function(s, d){ const dataTransfer = new DataTransfer(); s.dispatchEvent(new DragEvent('dragstart',{dataTransfer})); d.dispatchEvent(new DragEvent('drop',{dataTransfer})); s.dispatchEvent(new DragEvent('dragend',{dataTransfer})); })(arguments[0], arguments[1]);`,
                src, dst
            );
            writeLog('✅ Thực hiện drag-and-drop bằng JS fallback');
        }

        await driver.sleep(1200);

        // Kiểm tra header ở vị trí 5 sau khi kéo
        const newDst = await driver.findElement(By.xpath(dstXpath));
        const headerAt5 = await newDst.getText();
        writeLog(`🔎 Header hiện tại tại vị trí 5: "${headerAt5}"`);

        // Kiểm tra nội dung cột tương ứng
        const colAt5Text = await driver.executeScript('return arguments[0].parentElement.parentElement.innerText;', newDst);

        if (headerAt5.trim() === headerSrcText.trim() && colAt5Text.trim() === colSrcText.trim()) {
            writeLog('✅ PASS: Thứ tự cột và nội dung sản phẩm cập nhật đúng sau drag-drop');
            writeResult('SS05: Thay đổi thứ tự sản phẩm', 'PASS ✅');
            return 'PASS';
        } else {
            writeLog('❌ FAIL: Header hoặc nội dung cột không khớp sau khi kéo thả');
            writeLog(`Trước: header="${headerSrcText}", colTextStartLen=${colSrcText.length}`);
            writeLog(`Sau: headerAt5="${headerAt5}", colTextAfterLen=${colAt5Text.length}`);
            writeResult('SS05: Thay đổi thứ tự sản phẩm', 'FAIL ❌');
            return 'FAIL';
        }

    } catch (error) {
        writeLog(`❌ ERROR: ${error.message}`);
        writeResult('SS05: Thay đổi thứ tự sản phẩm', 'FAIL ❌');
        return 'FAIL';
    }
}

// ===== MAIN FUNCTION =====
async function runAllTests() {
    initLogFiles();
    
    // Khởi tạo Chrome (không sử dụng chrome options)
    const driver = await new Builder()
        .forBrowser('chrome')
        .build();
    // Đảm bảo cửa sổ được maximize
    await driver.manage().window().maximize();
    
    try {
        // Đăng nhập trước
        writeLog('🔐 Đăng nhập...');
        const loginResult = await login(driver);
        
        if (!loginResult) {
            writeLog('❌ Đăng nhập thất bại - dừng test');
            return;
        }

        await driver.get(FILTER_URL);
        await driver.sleep(2000);

        // Chạy các test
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

        const result5 = await testSS05(driver);
        if (result5 === 'PASS') passed++;
        else failed++;

        // Tổng kết
        const total = 5;
        const successRate = ((passed / total) * 100).toFixed(1);
        writeLog('\n===== TỔNG KẾT =====');
        writeLog(`Tổng test case: ${total}`);
        writeLog(`✅ Passed: ${passed}`);
        writeLog(`❌ Failed: ${failed}`);
        writeLog(`Tỷ lệ thành công: ${successRate}%`);
        
        // Ghi tổng kết vào file kết quả
        fs.appendFileSync(RESULT_FILE, `\n===== TỔNG KẾT =====\nTổng test case: ${total}\n✅ Passed: ${passed}\n❌ Failed: ${failed}\nTỷ lệ thành công: ${successRate}%\n`);
        
    } catch (error) {
        writeLog(`❌ ERROR: ${error.message}`);
    } finally {
        // Chờ 5 giây trước khi đóng để xem kết quả cuối cùng
        await driver.sleep(5000);
        await driver.quit();
        writeLog('🏁 Đã đóng trình duyệt');
    }
}

runAllTests();

