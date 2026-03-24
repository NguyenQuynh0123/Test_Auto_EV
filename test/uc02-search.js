const { Builder, By } = require('selenium-webdriver');
const fs = require('fs');
const { login } = require('./login');

// ===== CẤU HÌNH =====
const TEST_DATA_FILE = './data/uc02-search-data.json';
const LOG_FILE = './logs/uc02-search.log';
const RESULT_FILE = './results/uc02-search.result.txt';

// ===== ĐỌC DATA =====
const TEST_CASES = JSON.parse(fs.readFileSync(TEST_DATA_FILE, 'utf8'));

// ===== LOCATORS =====
const SEARCH_LOCATORS = {
    searchInput: By.xpath('//input[@placeholder="Tìm kiếm sản phẩm..."]'),
    searchButton: By.xpath('//button[contains(text(),"Tìm kiếm")]'),
    categorySelect: By.xpath('//button[@role="combobox"][contains(normalize-space(),"Tất cả danh mục") or contains(normalize-space(),"danh mục")]'),
    sortSelect: By.xpath('//button[@role="combobox" and contains(normalize-space(.),"Độ ưu tiên")]'),
    clearButton: By.xpath('//button[normalize-space()="Xóa"]'),
    productsList: By.css('div.bg-card.group'),
    noResults: By.xpath('//p[@class="text-muted-foreground text-lg"]'),
    productItem: By.css('div.bg-card.group, .product-item, .product-card'),
    // Số sản phẩm
    productCount: By.xpath("//p[contains(text(),'Tìm thấy')]//span")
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
    fs.writeFileSync(LOG_FILE, '===== TEST TÌM KIẾM =====\n');
    fs.writeFileSync(RESULT_FILE, '===== KẾT QUẢ TEST =====\n\n');
}

// ===== TEST CASE EXECUTION =====
async function runTestCase(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    
    try {
        // Điều hướng đến trang search
        await driver.get('http://localhost:3000/search');
        await driver.sleep(3000);
        
        // === XỬ LÝ THEO LOẠI TEST CASE ===
        if (tc.keyword !== undefined) {
            // Test case tìm kiếm với từ khóa
            writeLog(`Từ khóa: "${tc.keyword}"`);
            
            // Nhập từ khóa
            const searchInput = await driver.findElement(SEARCH_LOCATORS.searchInput);
            await searchInput.clear();
            if (tc.keyword) {
                await searchInput.sendKeys(tc.keyword);
            }
            
            // Chọn danh mục nếu có
            if (tc.category) {
                writeLog(`Danh mục: ${tc.category}`);
                const categorySelect = await driver.findElement(SEARCH_LOCATORS.categorySelect);
                await categorySelect.click();
                await driver.sleep(3000);
                
                const categoryOption = await driver.findElement(
                    By.xpath(`//*[@role='option'][normalize-space()='${tc.category}']`)
                );
                await categoryOption.click();
                await driver.sleep(3000);
                writeLog('✅ Đã chọn danh mục');
            }
            
            // Click tìm kiếm
            const searchBtn = await driver.findElement(SEARCH_LOCATORS.searchButton);
            await searchBtn.click();
            writeLog('✅ Đã click Tìm kiếm');
            
        } else if (tc.sort) {
            // Test case sắp xếp kết quả
            writeLog(`Sắp xếp: ${tc.sort}`);
            const sortSelect = await driver.findElement(SEARCH_LOCATORS.sortSelect);
            await sortSelect.click();
            await driver.sleep(3000);
            
            const sortOption = await driver.findElement(
                By.xpath(`//div[@role='option'][contains(text(),'${tc.sort}')]`)
            );
            await sortOption.click();
            writeLog('✅ Đã chọn sắp xếp');
            
        } else if (tc.action === 'clear') {
            // Test case xóa tìm kiếm
            writeLog('Xóa tìm kiếm');
            const clearBtn = await driver.findElement(SEARCH_LOCATORS.clearButton);
            await clearBtn.click();
        }
        
        // Chờ kết quả load
        await driver.sleep(3000);
        
        // === KIỂM TRA KẾT QUẢ ===
        let testPassed = false;
        let actual = '';
        const expected = tc.expected.toLowerCase().trim();
        
        if (expected.includes('hiển thị danh sách') || expected.includes('hệ thống hiển thị')) {
            // Kiểm tra có sản phẩm không qua productCount
            try {
                const countElement = await driver.findElement(SEARCH_LOCATORS.productCount);
                const countText = await countElement.getText();
                const productNum = parseInt(countText);
                actual = `Hiển thị danh sách ${productNum} sản phẩm`;
                writeLog(`📦 ${actual}`);
                
                testPassed = productNum > 0;
            } catch (e) {
                actual = 'Không tìm thấy element số sản phẩm';
                writeLog(`❌ ${actual}`);
                testPassed = false;
            }
        } else if (expected.includes('không tìm thấy')) {
            // Kiểm tra thông báo không tìm thấy
            try {
                const noResultsElement = await driver.findElement(SEARCH_LOCATORS.noResults);
                const message = await noResultsElement.getText();
                actual = message.trim();
                writeLog(`📝 Actual: "${actual}"`);
                
                testPassed = actual.toLowerCase().includes('không tìm thấy');
            } catch (e) {
                actual = 'Không tìm thấy thông báo không tìm thấy';
                writeLog(`❌ ${actual}`);
                testPassed = false;
            }
        }
        
        // Ghi kết quả với so sánh chi tiết
        writeLog(`Expected: "${tc.expected}"`);
        writeLog(`Actual:   "${actual}"`);
        
        if (testPassed) {
            writeLog(`✅ PASS`);
            writeResult(`${tc.id}: ${tc.name}`, 'PASS ✅');
            return 'PASS';
        } else {
            writeLog(`❌ FAIL - Actual không khớp Expected`);
            writeResult(`${tc.id}: ${tc.name}`, `FAIL ❌ | Expected: "${tc.expected}" | Actual: "${actual}"`);
            return 'FAIL';
        }
        
    } catch (error) {
        writeLog(`❌ ERROR: ${error.message}`);
        writeResult(`${tc.id}: ${tc.name}`, 'FAIL ❌');
        return 'FAIL';
    }
}

// ===== MAIN FUNCTION =====
async function runAllTests() {
    initLogFiles();
    
    const driver = await new Builder().forBrowser('chrome').build();
    await driver.manage().window().maximize();
    
    try {
        // Đăng nhập trước
        writeLog('🔐 Đăng nhập...');
        const loginResult = await login(driver);
        
        if (!loginResult) {
            writeLog('❌ Đăng nhập thất bại - dừng test');
            return;
        }
        
        // Chạy từng test case
        let passed = 0;
        let failed = 0;
        
        for (const tc of TEST_CASES) {
            const result = await runTestCase(driver, tc);
            if (result === 'PASS') passed++;
            else failed++;
            
            await driver.sleep(3000); // Tăng thời gian nghỉ giữa các test
        }
        
        // Tổng kết
        const successRate = ((passed / TEST_CASES.length) * 100).toFixed(1);
        writeLog('\n===== TỔNG KẾT =====');
        writeLog(`Tổng test case: ${TEST_CASES.length}`);
        writeLog(`✅ Passed: ${passed}`);
        writeLog(`❌ Failed: ${failed}`);
        writeLog(`Tỷ lệ thành công: ${successRate}%`);
        
        // Ghi tổng kết vào file kết quả
        fs.appendFileSync(RESULT_FILE, `\n===== TỔNG KẾT =====\nTổng test case: ${TEST_CASES.length}\n✅ Passed: ${passed}\n❌ Failed: ${failed}\nTỷ lệ thành công: ${successRate}%\n`);
        
    } finally {
        await driver.quit();
        writeLog('🏁 Đã đóng trình duyệt');
    }
}

runAllTests();
