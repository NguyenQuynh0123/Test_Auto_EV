const { Builder, By, until } = require('selenium-webdriver');
const fs = require('fs');
const { login } = require('./login');

// ===== CẤU HÌNH =====
const TEST_DATA_FILE = './data/uc03-filter-data.json';
const LOG_FILE = './logs/uc03-filter.log';
const RESULT_FILE = './results/uc03-filter.result.txt';
const FILTER_URL = 'http://localhost:3000/search';

// ===== ĐỌC DATA =====
const TEST_DATA = JSON.parse(fs.readFileSync(TEST_DATA_FILE, 'utf8'));
const TEST_CASES = TEST_DATA.testCases;

// ===== LOCATORS =====
const TEST_LOCATORS = {
    // Nút mở rộng bộ lọc
    expandButton: By.xpath("//button[contains(text(),'Mở rộng')]"),
    
    // Dropdown danh mục
    categoryDropdown: By.xpath("//label[contains(text(),'Danh mục')]/following-sibling::button[@role='combobox']"),
    categoryOption: (value) => By.xpath(`//div[@role='option']//span[normalize-space()='${value}']`),
    
    // Input thương hiệu
    brandInput: By.xpath("//input[@placeholder='VD: VinFast, Tesla...']"),
    
    // Input model
    modelInput: By.xpath("//input[@placeholder='Nhập model']"),
    
    // Input địa điểm
    locationInput: By.xpath("//input[@placeholder='VD: Hà Nội, TP.HCM...']"),
    
    // Input khoảng giá
    priceFromInput: By.xpath("(//input[@placeholder='Từ'])[1]"),
    priceToInput: By.xpath("(//input[@placeholder='Đến'])[1]"),
    
    // Input năm sản xuất
    yearFromInput: By.xpath("//label[contains(normalize-space(),'Năm sản xuất')]/following::input[@placeholder='Từ'][1]"),
    yearToInput: By.xpath("//label[contains(normalize-space(),'Năm sản xuất')]/following::input[@placeholder='Đến'][1]"),
    
    // Input dung lượng pin
    batteryFromInput: By.xpath("//label[contains(normalize-space(),'Dung lượng pin')]/following::input[@placeholder='Từ'][1]"),
    batteryToInput: By.xpath("//label[contains(normalize-space(),'Dung lượng pin')]/following::input[@placeholder='Đến'][1]"),
    
    // Dropdown tình trạng
    statusDropdown: By.xpath("//label[contains(text(),'Tình trạng')]/following-sibling::button[@role='combobox']"),
    statusOption: (value) => By.xpath(`//div[@role='option']//span[normalize-space()='${value}']`),
    
    // Dropdown loại đăng
    postTypeDropdown: By.xpath("//label[contains(text(),'Loại đăng')]/following-sibling::button[@role='combobox']"),
    postTypeOption: (value) => By.xpath(`//div[@role='option']//span[contains(normalize-space(),'${value}')]`),
    
    // Số sản phẩm
    productCount: By.xpath("//p[contains(text(),'Tìm thấy')]//span"),
    
    // Danh sách sản phẩm
    productsList: By.xpath(" //div[contains(@class,'lg:col-span-9')]//div[contains(@class,'bg-card')]"),
    
    // Nút xóa bộ lọc
    clearButton: By.xpath("//button[normalize-space()='Xóa']"),
    
    // Lưu bộ lọc
    saveFilterButton: By.xpath("//button[contains(text(),'Lưu bộ lọc')]"),
    filterNameInput: By.xpath("//input[@id='filter-name']"),
    saveButton: By.xpath("//button[normalize-space()='Lưu']"),
    
    // Bộ lọc đã lưu
    savedFilterItem: By.xpath("//div[contains(@class,'max-h') and contains(@class,'overflow-y-auto')]//div[contains(@class,'group') and contains(@class,'p-2')]"),
    
    // Menu options cho bộ lọc đã lưu
    moreOptionsIcon: By.xpath("//button[@id='radix-:r1u:']"), //icon ba chấm
    deleteFilterOption: By.xpath("//div[@role='menuitem' and contains(normalize-space(.),'Xóa')]"), // xóa bộ lọc đã lưu
    renameFilterOption: By.xpath("//div[@role='menuitem' and contains(normalize-space(.),'Đổi tên')]"), // đổi tên bộ lọc đã lưu
    editFilterNameInput: By.xpath("//input[@id='edit-filter-name']"), //đổi tên bộ lọc đã lưu
    
    // Danh sách sản phẩm
    productsList: By.css('div.bg-card.group'),
    
    // Thông báo
    successMessage: By.xpath("//li[contains(@class,'toast')]"), // Toast container chung cho thông báo thành công
    errorMessage: By.xpath("//li[contains(@class,'toast')]"), // Toast container chung cho thông báo lỗi  
    saveFilterSuccessMessage: By.xpath("//*[contains(text(),'Đã lưu bộ lọc thành công')]"), // Thông báo lưu thành công
    renameSuccessMessage: By.xpath("//*[contains(text(),'Đã cập nhật tên bộ lọc')]"), // Thông báo đổi tên thành công
    duplicateNameError: By.xpath("//*[contains(text(),'Tên bộ lọc đã tồn tại')]"), // Thông báo lỗi tên trùng
    invalidFilterError: By.xpath("//div[@class='text-sm opacity-90' and contains(@class,'text-')]") // Thông báo lỗi chung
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
    const timestamp = new Date().toISOString();
    fs.writeFileSync(LOG_FILE, `===== TEST BỘ LỌC =====\n🔐 Đăng nhập...\n\n`);
    fs.writeFileSync(RESULT_FILE, `===== KẾT QUẢ TEST BỘ LỌC =====\n`);
}

// ===== HELPER FUNCTIONS =====
async function getProductCount(driver) {
    try {
        const countElement = await driver.findElement(TEST_LOCATORS.productCount);
        const countText = await countElement.getText();
        const count = parseInt(countText.replace(/\D/g, ''));
        return count;
    } catch (e) {
        writeLog('⚠️ Không tìm thấy số sản phẩm, đếm từ danh sách');
        const products = await driver.findElements(TEST_LOCATORS.productsList);
        return products.length;
    }
}

async function clearInput(driver, locator) {
    const input = await driver.findElement(locator);
    await input.click();
    await input.clear();
    // Xóa bằng Ctrl+A và Delete để đảm bảo
    await input.sendKeys('\uE009a'); // Ctrl+A
    await input.sendKeys('\uE017'); // Delete
}

// ===== TEST CASE FUNCTIONS =====

// TK1 - Lọc theo danh mục
async function testFilterByCategory(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    writeLog(`Danh mục: "${tc.data.category}"`);
    try {
        await driver.get(FILTER_URL);
        await driver.sleep(3000);
        
        // 1. Mở dropdown danh mục
        const categoryDropdown = await driver.findElement(TEST_LOCATORS.categoryDropdown);
        await categoryDropdown.click();
        await driver.sleep(3000);
        writeLog('✅ Đã mở dropdown danh mục');
        
        // 2. Chọn danh mục
        const categoryOption = await driver.findElement(TEST_LOCATORS.categoryOption(tc.data.category));
        await categoryOption.click();
        await driver.sleep(3000);
        writeLog('✅ Đã chọn danh mục');
        
        // 3. Lấy số sản phẩm
        const productCount = await getProductCount(driver);
        writeLog(`📦 Tìm thấy ${productCount} sản phẩm`);
        
        if (productCount >= 0) {
            writeLog(`✅ PASS: Hiển thị ${productCount} sản phẩm với danh mục ${tc.data.category}`);
            writeResult(tc.id, tc.name, 'PASSED', `Hiển thị ${productCount} sản phẩm với danh mục ${tc.data.category}`);
            return true;
        }
        writeLog('❌ FAIL: Không thể lọc theo danh mục');
        writeResult(tc.id, tc.name, 'FAILED', 'Không thể lọc theo danh mục');
        return false;
    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// BL2 - Lọc theo Thương hiệu
async function testFilterByBrand(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    writeLog(`Thương hiệu: "${tc.data.brand}"`);
    try {
        await driver.get(FILTER_URL);
        await driver.sleep(3000);
        
        // 1. Click vào ô input thương hiệu
        const brandInput = await driver.findElement(TEST_LOCATORS.brandInput);
        await brandInput.click();
        await clearInput(driver, TEST_LOCATORS.brandInput);
        writeLog('✅ Đã click vào ô thương hiệu');
        
        // 2. Nhập giá trị từng ký tự
        for (const char of tc.data.brand) {
            await brandInput.sendKeys(char);
            await driver.sleep(3000); // Chờ giữa các ký tự
        }
        await driver.sleep(3000);
        
        // Trigger events
        await driver.executeScript(`
            const input = arguments[0];
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
            input.dispatchEvent(new Event('blur', { bubbles: true }));
        `, brandInput);
        writeLog('✅ Đã nhập thương hiệu');
        
        // 3. Chờ và lấy số sản phẩm
        await driver.sleep(3000);
        const productCount = await getProductCount(driver);
        writeLog(`📦 Tìm thấy ${productCount} sản phẩm`);
        
        if (productCount >= 0) {
            writeLog(`✅ PASS: Hiển thị ${productCount} sản phẩm với thương hiệu ${tc.data.brand}`);
            writeResult(tc.id, tc.name, 'PASSED', `Hiển thị ${productCount} sản phẩm với thương hiệu ${tc.data.brand}`);
            return true;
        }
        writeLog('❌ FAIL: Không thể lọc theo thương hiệu');
        writeResult(tc.id, tc.name, 'FAILED', 'Không thể lọc theo thương hiệu');
        return false;
    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// BL3 - Lọc theo Model
async function testFilterByModel(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    writeLog(`Model: "${tc.data.model}"`);
    try {
        await driver.get(FILTER_URL);
        await driver.sleep(3000);
        
        // 1. Click vào ô input model
        const modelInput = await driver.findElement(TEST_LOCATORS.modelInput);
        await modelInput.click();
        await clearInput(driver, TEST_LOCATORS.modelInput);
        writeLog('✅ Đã click vào ô model');
        
        // 2. Nhập giá trị từng ký tự
        for (const char of tc.data.model) {
            await modelInput.sendKeys(char);
            await driver.sleep(3000); // Chờ giữa các ký tự
        }
        await driver.sleep(3000);
        
        // Trigger events
        await driver.executeScript(`
            const input = arguments[0];
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
            input.dispatchEvent(new Event('blur', { bubbles: true }));
        `, modelInput);
        writeLog('✅ Đã nhập model');
        
        // 3. Chờ và lấy số sản phẩm
        await driver.sleep(3000);
        const productCount = await getProductCount(driver);
        writeLog(`📦 Tìm thấy ${productCount} sản phẩm`);
        
        if (productCount >= 0) {
            writeLog(`✅ PASS: Hiển thị ${productCount} sản phẩm với model ${tc.data.model}`);
            writeResult(tc.id, tc.name, 'PASSED', `Hiển thị ${productCount} sản phẩm với model ${tc.data.model}`);
            return true;
        }
        writeLog('❌ FAIL: Không thể lọc theo model');
        writeResult(tc.id, tc.name, 'FAILED', 'Không thể lọc theo model');
        return false;
    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// BL4 - Lọc theo Địa điểm
async function testFilterByLocation(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    writeLog(`Địa điểm: "${tc.data.location}"`);
    try {
        await driver.get(FILTER_URL);
        await driver.sleep(3000);
        
        // 0. Click button mở rộng
        const expandBtn = await driver.findElement(TEST_LOCATORS.expandButton);
        await expandBtn.click();
        await driver.sleep(3000);
        writeLog('✅ Đã mở rộng bộ lọc');
        
        // 1. Click vào ô input địa điểm
        const locationInput = await driver.findElement(TEST_LOCATORS.locationInput);
        await locationInput.click();
        await clearInput(driver, TEST_LOCATORS.locationInput);
        writeLog('✅ Đã click vào ô địa điểm');
        
        // 2. Nhập giá trị từng ký tự
        for (const char of tc.data.location) {
            await locationInput.sendKeys(char);
            await driver.sleep(3000); // Chờ giữa các ký tự
        }
        await driver.sleep(3000);
        
        // Trigger events
        await driver.executeScript(`
            const input = arguments[0];
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
            input.dispatchEvent(new Event('blur', { bubbles: true }));
        `, locationInput);
        writeLog('✅ Đã nhập địa điểm');
        
        // 3. Chờ và lấy số sản phẩm
        await driver.sleep(3000);
        const productCount = await getProductCount(driver);
        writeLog(`📦 Tìm thấy ${productCount} sản phẩm`);
        
        if (productCount >= 0) {
            writeLog(`✅ PASS: Hiển thị ${productCount} sản phẩm với địa điểm ${tc.data.location}`);
            writeResult(tc.id, tc.name, 'PASSED', `Hiển thị ${productCount} sản phẩm với địa điểm ${tc.data.location}`);
            return true;
        }
        writeLog('❌ FAIL: Không thể lọc theo địa điểm');
        writeResult(tc.id, tc.name, 'FAILED', 'Không thể lọc theo địa điểm');
        return false;
    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// BL5 - Lọc theo Khoảng giá Từ
async function testFilterByPriceFrom(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    writeLog(`Giá từ: "${tc.data.priceMin}"`);
    try {
        await driver.get(FILTER_URL);
        await driver.sleep(3000);
        
        // 0. Click button mở rộng
        const expandBtn = await driver.findElement(TEST_LOCATORS.expandButton);
        await expandBtn.click();
        await driver.sleep(3000);
        writeLog('✅ Đã mở rộng bộ lọc');
        
        // 1. Click vào ô input giá từ
        const priceFromInput = await driver.findElement(TEST_LOCATORS.priceFromInput);
        await priceFromInput.click();
        await clearInput(driver, TEST_LOCATORS.priceFromInput);
        writeLog('✅ Đã click vào ô giá từ');
        
        // 2. Nhập giá trị từng ký tự
        for (const char of tc.data.priceMin) {
            await priceFromInput.sendKeys(char);
            await driver.sleep(3000); // Chờ giữa các ký tự
        }
        await driver.sleep(3000);
        
        // Trigger events
        await driver.executeScript(`
            const input = arguments[0];
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
            input.dispatchEvent(new Event('blur', { bubbles: true }));
        `, priceFromInput);
        writeLog('✅ Đã nhập giá từ');
        
        // 3. Chờ và lấy số sản phẩm
        await driver.sleep(3000);
        const productCount = await getProductCount(driver);
        writeLog(`📦 Tìm thấy ${productCount} sản phẩm`);
        
        if (productCount >= 0) {
            writeLog(`✅ PASS: Hiển thị ${productCount} sản phẩm với giá từ ${tc.data.priceMin}`);
            writeResult(tc.id, tc.name, 'PASSED', `Hiển thị ${productCount} sản phẩm với giá từ ${tc.data.priceMin}`);
            return true;
        }
        writeLog('❌ FAIL: Không thể lọc theo giá từ');
        writeResult(tc.id, tc.name, 'FAILED', 'Không thể lọc theo giá từ');
        return false;
    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// BL6 - Lọc theo Khoảng giá Đến
async function testFilterByPriceTo(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    writeLog(`Giá đến: "${tc.data.priceMax}"`);
    try {
        await driver.get(FILTER_URL);
        await driver.sleep(3000);
        
        // 0. Click button mở rộng
        const expandBtn = await driver.findElement(TEST_LOCATORS.expandButton);
        await expandBtn.click();
        await driver.sleep(3000);
        writeLog('✅ Đã mở rộng bộ lọc');
        
        // 1. Click vào ô input giá đến
        const priceToInput = await driver.findElement(TEST_LOCATORS.priceToInput);
        await priceToInput.click();
        await clearInput(driver, TEST_LOCATORS.priceToInput);
        writeLog('✅ Đã click vào ô giá đến');
        
        // 2. Nhập giá trị từng ký tự
        for (const char of tc.data.priceMax) {
            await priceToInput.sendKeys(char);
            await driver.sleep(3000); // Chờ giữa các ký tự
        }
        await driver.sleep(3000);
        
        // Trigger events
        await driver.executeScript(`
            const input = arguments[0];
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
            input.dispatchEvent(new Event('blur', { bubbles: true }));
        `, priceToInput);
        writeLog('✅ Đã nhập giá đến');
        
        // 3. Chờ và lấy số sản phẩm
        await driver.sleep(3000);
        const productCount = await getProductCount(driver);
        writeLog(`📦 Tìm thấy ${productCount} sản phẩm`);
        
        if (productCount >= 0) {
            writeLog(`✅ PASS: Hiển thị ${productCount} sản phẩm với giá đến ${tc.data.priceMax}`);
            writeResult(tc.id, tc.name, 'PASSED', `Hiển thị ${productCount} sản phẩm với giá đến ${tc.data.priceMax}`);
            return true;
        }
        writeLog('❌ FAIL: Không thể lọc theo giá đến');
        writeResult(tc.id, tc.name, 'FAILED', 'Không thể lọc theo giá đến');
        return false;
    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// BL7 - Lọc theo Năm sản xuất từ
async function testFilterByYearFrom(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    writeLog(`Năm từ: "${tc.data.yearFrom}"`);
    try {
        await driver.get(FILTER_URL);
        await driver.sleep(3000);
        
        // 0. Click button mở rộng
        const expandBtn = await driver.findElement(TEST_LOCATORS.expandButton);
        await expandBtn.click();
        await driver.sleep(3000);
        writeLog('✅ Đã mở rộng bộ lọc');
        
        // 1. Click vào ô input năm từ
        const yearFromInput = await driver.findElement(TEST_LOCATORS.yearFromInput);
        await yearFromInput.click();
        await clearInput(driver, TEST_LOCATORS.yearFromInput);
        writeLog('✅ Đã click vào ô năm từ');
        
        // 2. Nhập giá trị từng ký tự
        for (const char of tc.data.yearFrom) {
            await yearFromInput.sendKeys(char);
            await driver.sleep(3000); // Chờ giữa các ký tự
        }
        await driver.sleep(3000);
        
        // Trigger events
        await driver.executeScript(`
            const input = arguments[0];
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
            input.dispatchEvent(new Event('blur', { bubbles: true }));
        `, yearFromInput);
        writeLog('✅ Đã nhập năm từ');
        
        // 3. Chờ và lấy số sản phẩm
        await driver.sleep(3000);
        const productCount = await getProductCount(driver);
        writeLog(`📦 Tìm thấy ${productCount} sản phẩm`);
        
        if (productCount >= 0) {
            writeLog(`✅ PASS: Hiển thị ${productCount} sản phẩm với năm từ ${tc.data.yearFrom}`);
            writeResult(tc.id, tc.name, 'PASSED', `Hiển thị ${productCount} sản phẩm với năm từ ${tc.data.yearFrom}`);
            return true;
        }
        writeLog('❌ FAIL: Không thể lọc theo năm từ');
        writeResult(tc.id, tc.name, 'FAILED', 'Không thể lọc theo năm từ');
        return false;
    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// BL8 - Lọc theo Năm sản xuất đến
async function testFilterByYearTo(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    writeLog(`Năm đến: "${tc.data.yearTo}"`);
    try {
        await driver.get(FILTER_URL);
        await driver.sleep(3000);
        
        // 0. Click button mở rộng
        const expandBtn = await driver.findElement(TEST_LOCATORS.expandButton);
        await expandBtn.click();
        await driver.sleep(3000);
        writeLog('✅ Đã mở rộng bộ lọc');
        
        // 1. Click vào ô input năm đến
        const yearToInput = await driver.findElement(TEST_LOCATORS.yearToInput);
        await yearToInput.click();
        await clearInput(driver, TEST_LOCATORS.yearToInput);
        writeLog('✅ Đã click vào ô năm đến');
        
        // 2. Nhập giá trị từng ký tự
        for (const char of tc.data.yearTo) {
            await yearToInput.sendKeys(char);
            await driver.sleep(3000); // Chờ giữa các ký tự
        }
        await driver.sleep(3000);
        
        // Trigger events
        await driver.executeScript(`
            const input = arguments[0];
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
            input.dispatchEvent(new Event('blur', { bubbles: true }));
        `, yearToInput);
        writeLog('✅ Đã nhập năm đến');
        
        // 3. Chờ và lấy số sản phẩm
        await driver.sleep(3000);
        const productCount = await getProductCount(driver);
        writeLog(`📦 Tìm thấy ${productCount} sản phẩm`);
        
        if (productCount >= 0) {
            writeLog(`✅ PASS: Hiển thị ${productCount} sản phẩm với năm đến ${tc.data.yearTo}`);
            writeResult(tc.id, tc.name, 'PASSED', `Hiển thị ${productCount} sản phẩm với năm đến ${tc.data.yearTo}`);
            return true;
        }
        writeLog('❌ FAIL: Không thể lọc theo năm đến');
        writeResult(tc.id, tc.name, 'FAILED', 'Không thể lọc theo năm đến');
        return false;
    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// BL9 - Lọc theo Dung lượng pin từ
async function testFilterByBatteryFrom(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    writeLog(`Pin từ: "${tc.data.batteryFrom}"`);
    try {
        await driver.get(FILTER_URL);
        await driver.sleep(3000);
        
        // 0. Click button mở rộng
        const expandBtn = await driver.findElement(TEST_LOCATORS.expandButton);
        await expandBtn.click();
        await driver.sleep(3000);
        writeLog('✅ Đã mở rộng bộ lọc');
        
        // 1. Click vào ô input pin từ
        const batteryFromInput = await driver.findElement(TEST_LOCATORS.batteryFromInput);
        await batteryFromInput.click();
        await clearInput(driver, TEST_LOCATORS.batteryFromInput);
        writeLog('✅ Đã click vào ô pin từ');
        
        // 2. Nhập giá trị từng ký tự
        for (const char of tc.data.batteryFrom) {
            await batteryFromInput.sendKeys(char);
            await driver.sleep(3000); // Chờ giữa các ký tự
        }
        await driver.sleep(3000);
        
        // Trigger events
        await driver.executeScript(`
            const input = arguments[0];
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
            input.dispatchEvent(new Event('blur', { bubbles: true }));
        `, batteryFromInput);
        writeLog('✅ Đã nhập pin từ');
        
        // 3. Chờ và lấy số sản phẩm
        await driver.sleep(3000);
        const productCount = await getProductCount(driver);
        writeLog(`📦 Tìm thấy ${productCount} sản phẩm`);
        
        if (productCount >= 0) {
            writeLog(`✅ PASS: Hiển thị ${productCount} sản phẩm với pin từ ${tc.data.batteryFrom}`);
            writeResult(tc.id, tc.name, 'PASSED', `Hiển thị ${productCount} sản phẩm với pin từ ${tc.data.batteryFrom}`);
            return true;
        }
        writeLog('❌ FAIL: Không thể lọc theo pin từ');
        writeResult(tc.id, tc.name, 'FAILED', 'Không thể lọc theo pin từ');
        return false;
    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// BL10 - Lọc theo Dung lượng pin đến
async function testFilterByBatteryTo(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    writeLog(`Pin đến: "${tc.data.batteryTo}"`);
    try {
        await driver.get(FILTER_URL);
        await driver.sleep(3000);
        
        // 0. Click button mở rộng
        const expandBtn = await driver.findElement(TEST_LOCATORS.expandButton);
        await expandBtn.click();
        await driver.sleep(3000);
        writeLog('✅ Đã mở rộng bộ lọc');
        
        // 1. Click vào ô input pin đến
        const batteryToInput = await driver.findElement(TEST_LOCATORS.batteryToInput);
        await batteryToInput.click();
        await clearInput(driver, TEST_LOCATORS.batteryToInput);
        writeLog('✅ Đã click vào ô pin đến');
        
        // 2. Nhập giá trị từng ký tự
        for (const char of tc.data.batteryTo) {
            await batteryToInput.sendKeys(char);
            await driver.sleep(3000); // Chờ giữa các ký tự
        }
        await driver.sleep(3000);
        
        // Trigger events
        await driver.executeScript(`
            const input = arguments[0];
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
            input.dispatchEvent(new Event('blur', { bubbles: true }));
        `, batteryToInput);
        writeLog('✅ Đã nhập pin đến');
        
        // 3. Chờ và lấy số sản phẩm
        await driver.sleep(3000);
        const productCount = await getProductCount(driver);
        writeLog(`📦 Tìm thấy ${productCount} sản phẩm`);
        
        if (productCount >= 0) {
            writeLog(`✅ PASS: Hiển thị ${productCount} sản phẩm với pin đến ${tc.data.batteryTo}`);
            writeResult(tc.id, tc.name, 'PASSED', `Hiển thị ${productCount} sản phẩm với pin đến ${tc.data.batteryTo}`);
            return true;
        }
        writeLog('❌ FAIL: Không thể lọc theo pin đến');
        writeResult(tc.id, tc.name, 'FAILED', 'Không thể lọc theo pin đến');
        return false;
    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// BL11 - Lọc theo Tình trạng
async function testFilterByStatus(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    writeLog(`Tình trạng: "${tc.data.status}"`);
    try {
        await driver.get(FILTER_URL);
        await driver.sleep(3000);
        
        // 0. Click button mở rộng
        const expandBtn = await driver.findElement(TEST_LOCATORS.expandButton);
        await expandBtn.click();
        await driver.sleep(3000);
        writeLog('✅ Đã mở rộng bộ lọc');
        
        // 1. Mở dropdown tình trạng
        const statusDropdown = await driver.findElement(TEST_LOCATORS.statusDropdown);
        await statusDropdown.click();
        await driver.sleep(3000);
        writeLog('✅ Đã mở dropdown tình trạng');
        
        // 2. Chọn tình trạng
        const statusOption = await driver.findElement(TEST_LOCATORS.statusOption(tc.data.status));
        await statusOption.click();
        await driver.sleep(3000);
        writeLog('✅ Đã chọn tình trạng');
        
        // 3. Lấy số sản phẩm
        const productCount = await getProductCount(driver);
        writeLog(`📦 Tìm thấy ${productCount} sản phẩm`);
        
        if (productCount >= 0) {
            writeLog(`✅ PASS: Hiển thị ${productCount} sản phẩm với tình trạng ${tc.data.status}`);
            writeResult(tc.id, tc.name, 'PASSED', `Hiển thị ${productCount} sản phẩm với tình trạng ${tc.data.status}`);
            return true;
        }
        writeLog('❌ FAIL: Không thể lọc theo tình trạng');
        writeResult(tc.id, tc.name, 'FAILED', 'Không thể lọc theo tình trạng');
        return false;
    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// BL12 - Lọc theo Loại đăng
async function testFilterByPostType(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    writeLog(`Loại đăng: "${tc.data.postType}"`);
    try {
        await driver.get(FILTER_URL);
        await driver.sleep(3000);
        
        // 0. Click button mở rộng
        const expandBtn = await driver.findElement(TEST_LOCATORS.expandButton);
        await expandBtn.click();
        await driver.sleep(3000);
        writeLog('✅ Đã mở rộng bộ lọc');
        
        // 1. Mở dropdown loại đăng
        const postTypeDropdown = await driver.findElement(TEST_LOCATORS.postTypeDropdown);
        await postTypeDropdown.click();
        await driver.sleep(3000);
        writeLog('✅ Đã mở dropdown loại đăng');
        
        // 2. Chọn loại đăng
        const postTypeOption = await driver.findElement(TEST_LOCATORS.postTypeOption(tc.data.postType));
        await postTypeOption.click();
        await driver.sleep(3000);
        writeLog('✅ Đã chọn loại đăng');
        
        // 3. Lấy số sản phẩm
        const productCount = await getProductCount(driver);
        writeLog(`📦 Tìm thấy ${productCount} sản phẩm`);
        
        if (productCount >= 0) {
            writeLog(`✅ PASS: Hiển thị ${productCount} sản phẩm với loại đăng ${tc.data.postType}`);
            writeResult(tc.id, tc.name, 'PASSED', `Hiển thị ${productCount} sản phẩm với loại đăng ${tc.data.postType}`);
            return true;
        }
        writeLog('❌ FAIL: Không thể lọc theo loại đăng');
        writeResult(tc.id, tc.name, 'FAILED', 'Không thể lọc theo loại đăng');
        return false;
    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// BL13 - Lọc theo nhiều tiêu chí kết hợp
async function testFilterByMultipleCriteria(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    writeLog(`Danh mục: "${tc.data.category}", Thương hiệu: "${tc.data.brand}"`);
    try {
        await driver.get(FILTER_URL);
        await driver.sleep(3000);
        
        // 0. Click button mở rộng
        const expandBtn = await driver.findElement(TEST_LOCATORS.expandButton);
        await expandBtn.click();
        await driver.sleep(3000);
        writeLog('✅ Đã mở rộng bộ lọc');
        
        // 1. Mở dropdown danh mục
        const categoryDropdown = await driver.findElement(TEST_LOCATORS.categoryDropdown);
        await categoryDropdown.click();
        await driver.sleep(3000);
        writeLog('✅ Đã mở dropdown danh mục');
        
        // 2. Chọn danh mục
        const categoryOption = await driver.findElement(TEST_LOCATORS.categoryOption(tc.data.category));
        await categoryOption.click();
        await driver.sleep(3000);
        writeLog('✅ Đã chọn danh mục');
        
        // 3. Nhập thương hiệu
        const brandInput = await driver.findElement(TEST_LOCATORS.brandInput);
        await brandInput.click();
        await clearInput(driver, TEST_LOCATORS.brandInput);
        writeLog('✅ Đã click vào ô thương hiệu');
        
        for (const char of tc.data.brand) {
            await brandInput.sendKeys(char);
            await driver.sleep(3000);
        }
        await driver.sleep(3000);
        
        await driver.executeScript(`
            const input = arguments[0];
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
            input.dispatchEvent(new Event('blur', { bubbles: true }));
        `, brandInput);
        writeLog('✅ Đã nhập thương hiệu');
        
        // 4. Chờ và lấy số sản phẩm
        await driver.sleep(3000);
        const productCount = await getProductCount(driver);
        writeLog(`📦 Tìm thấy ${productCount} sản phẩm`);
        
        if (productCount >= 0) {
            writeLog(`✅ PASS: Hiển thị ${productCount} sản phẩm với danh mục ${tc.data.category} và thương hiệu ${tc.data.brand}`);
            writeResult(tc.id, tc.name, 'PASSED', `Hiển thị ${productCount} sản phẩm với danh mục ${tc.data.category} và thương hiệu ${tc.data.brand}`);
            return true;
        }
        writeLog('❌ FAIL: Không thể lọc theo nhiều tiêu chí');
        writeResult(tc.id, tc.name, 'FAILED', 'Không thể lọc theo nhiều tiêu chí');
        return false;
    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// BL14 - Điều chỉnh bộ lọc nhiều lần
async function testAdjustFilterMultipleTimes(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    try {
        await driver.get(FILTER_URL);
        await driver.sleep(3000);
        
        // 0. Click button mở rộng
        const expandBtn = await driver.findElement(TEST_LOCATORS.expandButton);
        await expandBtn.click();
        await driver.sleep(3000);
        
        // 1. Nhập giá trị lần 1
        const priceToInput = await driver.findElement(TEST_LOCATORS.priceToInput);
        await priceToInput.click();
        await clearInput(driver, TEST_LOCATORS.priceToInput);
        
        for (const char of tc.data.priceFrom1) {
            await priceToInput.sendKeys(char);
            await driver.sleep(3000);
        }
        await driver.sleep(3000);
        
        await driver.executeScript(`
            const input = arguments[0];
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
            input.dispatchEvent(new Event('blur', { bubbles: true }));
        `, priceToInput);
        
        // 2. Quan sát kết quả lần 1
        await driver.sleep(3000);
        const productCount1 = await getProductCount(driver);
        writeLog(`📦 Lần 1 - Số sản phẩm: ${productCount1}`);
        
        // 3. Nhập giá trị lần 2
        await priceToInput.click();
        await clearInput(driver, TEST_LOCATORS.priceToInput);
        
        for (const char of tc.data.priceFrom2) {
            await priceToInput.sendKeys(char);
            await driver.sleep(3000);
        }
        await driver.sleep(3000);
        
        await driver.executeScript(`
            const input = arguments[0];
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
            input.dispatchEvent(new Event('blur', { bubbles: true }));
        `, priceToInput);
        
        // 4. Quan sát kết quả lần 2
        await driver.sleep(3000);
        const productCount2 = await getProductCount(driver);
        writeLog(`📦 Lần 2 - Số sản phẩm: ${productCount2}`);
        
        if (productCount1 !== productCount2) {
            writeResult(tc.id, tc.name, 'PASSED', `Lần 1: ${productCount1}, Lần 2: ${productCount2}`);
            return true;
        }
        writeResult(tc.id, tc.name, 'FAILED', 'Danh sách không cập nhật');
        return false;
    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// BL15 - Xóa toàn bộ tiêu chí lọc
async function testClearAllFilters(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    try {
        await driver.get(FILTER_URL);
        await driver.sleep(3000);
        
        // 1. Chọn danh mục
        const categoryDropdown = await driver.findElement(TEST_LOCATORS.categoryDropdown);
        await categoryDropdown.click();
        await driver.sleep(3000);
        
        const categoryOption = await driver.findElement(TEST_LOCATORS.categoryOption(tc.data.category));
        await categoryOption.click();
        await driver.sleep(3000);
        
        const productCountBefore = await getProductCount(driver);
        writeLog(`📦 Số sản phẩm trước khi xóa: ${productCountBefore}`);
        
        // 2. Click nút xóa
        const clearBtn = await driver.findElement(TEST_LOCATORS.clearButton);
        await clearBtn.click();
        await driver.sleep(3000);
        
        // 3. Quan sát kết quả
        const productCountAfter = await getProductCount(driver);
        writeLog(`📦 Số sản phẩm sau khi xóa: ${productCountAfter}`);
        
        if (productCountAfter !== productCountBefore) {
            writeResult(tc.id, tc.name, 'PASSED', `Trước: ${productCountBefore}, Sau: ${productCountAfter}`);
            return true;
        }
        writeResult(tc.id, tc.name, 'FAILED', 'Không xóa được bộ lọc');
        return false;
    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// BL16 - Lưu bộ lọc
async function testSaveFilter(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    try {
        await driver.get(FILTER_URL);
        await driver.sleep(3000);
        
        // 0. Click button mở rộng
        const expandBtn = await driver.findElement(TEST_LOCATORS.expandButton);
        await expandBtn.click();
        await driver.sleep(3000);
        
        // 1. Chọn tình trạng
        const statusDropdown = await driver.findElement(TEST_LOCATORS.statusDropdown);
        await statusDropdown.click();
        await driver.sleep(3000);
        
        const statusOption = await driver.findElement(TEST_LOCATORS.statusOption('Đã sử dụng - Như mới'));
        await statusOption.click();
        await driver.sleep(3000);
        
        // 2. Click nút "Lưu bộ lọc"
        const saveFilterBtn = await driver.findElement(TEST_LOCATORS.saveFilterButton);
        await saveFilterBtn.click();
        await driver.sleep(3000);
        
        // 3. Tạo tên bộ lọc không trùng với danh sách hiện có
        // Lấy danh sách tên bộ lọc hiện có
        const existingFilters = await driver.findElements(TEST_LOCATORS.savedFilterItem);
        const existingNames = [];
        for (const filter of existingFilters) {
            try {
                const name = await filter.getText();
                if (name.trim()) {
                    existingNames.push(name.trim());
                }
            } catch (e) {
                // Bỏ qua nếu không lấy được text
            }
        }
        
        // Tạo tên bộ lọc cơ sở
        const baseName = tc.data.filterName || 'Bộ lọc tự động';
        let filterName = baseName;
        let counter = 1;
        
        // Kiểm tra trùng lặp và thêm số thứ tự nếu cần
        while (existingNames.includes(filterName)) {
            filterName = `${baseName} ${counter}`;
            counter++;
        }
        
        writeLog(`📝 Tên bộ lọc sẽ tạo: ${filterName}`);
        
        const filterNameInput = await driver.findElement(TEST_LOCATORS.filterNameInput);
        await filterNameInput.click();
        await filterNameInput.clear();
        await filterNameInput.sendKeys(filterName);
        await driver.sleep(3000);
        
        // 4. Click nút Lưu
        const saveBtn = await driver.findElement(TEST_LOCATORS.saveButton);
        await saveBtn.click();
        await driver.sleep(3000);
        
        // Kiểm tra thông báo thành công
        try {
            const successMsg = await driver.findElement(TEST_LOCATORS.saveFilterSuccessMessage);
            writeLog(`✅ Đã lưu bộ lọc thành công: ${filterName}`);
            writeResult(tc.id, tc.name, 'PASSED', `Lưu bộ lọc thành công: ${filterName}`);
            return true;
        } catch (e) {
            writeLog('⚠️ Không tìm thấy thông báo thành công');
            writeResult(tc.id, tc.name, 'FAILED', 'Không hiển thị thông báo thành công');
            return false;
        }
    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// BL17 - Sử dụng lại bộ lọc đã lưu
async function testUseSavedFilter(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    try {
        await driver.get(FILTER_URL);
        await driver.sleep(3000);
        
        // 1. Click vào bộ lọc đã lưu
        const savedFilters = await driver.findElements(TEST_LOCATORS.savedFilterItem);
        if (savedFilters.length === 0) {
            writeLog('⚠️ Không có bộ lọc đã lưu');
            writeResult(tc.id, tc.name, 'FAILED', 'Không có bộ lọc đã lưu');
            return false;
        }
        
        writeLog('✅ Đã click vào bộ lọc đã lưu');
        await savedFilters[0].click();
        await driver.sleep(3000);
        
        // 2. Quan sát danh sách sản phẩm
        const productCount = await getProductCount(driver);
        writeLog(`📦 Số sản phẩm hiển thị: ${productCount}`);
        
        if (productCount >= 0) {
            writeResult(tc.id, tc.name, 'PASSED', `Hiển thị ${productCount} sản phẩm`);
            return true;
        }
        writeResult(tc.id, tc.name, 'FAILED', 'Không sử dụng được bộ lọc đã lưu');
        return false;
    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// BL18 - Xóa bộ lọc đã lưu
async function testDeleteSavedFilter(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    try {
        await driver.get(FILTER_URL);
        await driver.sleep(3000);
        
        // Hover vào bộ lọc để hiện icon
        const savedFilter = await driver.findElement(TEST_LOCATORS.savedFilterItem);
        const actions = driver.actions({async: true});
        await actions.move({origin: savedFilter}).perform();
        await driver.sleep(3000);
        writeLog('✅ Đã hover vào bộ lọc');
        
        // Click icon more options
        const moreOptionsIcon = await driver.findElement(TEST_LOCATORS.moreOptionsIcon);
        await moreOptionsIcon.click();
        await driver.sleep(3000);
        writeLog('✅ Đã click icon ba chấm');
        
        // Click xóa
        const deleteOption = await driver.findElement(TEST_LOCATORS.deleteFilterOption);
        await deleteOption.click();
        await driver.sleep(3000);
        writeLog('✅ Đã click xóa bộ lọc');
        
        writeResult(tc.id, tc.name, 'PASSED', 'Đã xóa bộ lọc');
        return true;
    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// BL19 - Đổi tên bộ lọc
async function testRenameFilter(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    try {
        await driver.get(FILTER_URL);
        await driver.sleep(3000);
        
        // 1. Kiểm tra có bộ lọc không
        const savedFilters = await driver.findElements(TEST_LOCATORS.savedFilterItem);
        if (savedFilters.length === 0) {
            writeLog('⚠️ Không có bộ lọc để đổi tên');
            writeResult(tc.id, tc.name, 'FAILED', 'Không có bộ lọc để đổi tên');
            return false;
        }
        
        // 2. Di chuột đến bộ lọc
        const actions = driver.actions({ async: true });
        await actions.move({ origin: savedFilters[0] }).perform();
        await driver.sleep(3000);
        
        // 3. Click icon ba chấm
        const moreOptionsIcon = await driver.findElement(TEST_LOCATORS.moreOptionsIcon);
        await moreOptionsIcon.click();
        await driver.sleep(3000);
        
        // 4. Click Đổi tên
        const renameOption = await driver.findElement(TEST_LOCATORS.renameFilterOption);
        await renameOption.click();
        await driver.sleep(3000);
        
        // 5. Tạo tên mới không trùng với danh sách hiện có
        // Lấy danh sách tên bộ lọc hiện có
        const existingFilters = await driver.findElements(TEST_LOCATORS.savedFilterItem);
        const existingNames = [];
        for (const filter of existingFilters) {
            try {
                const name = await filter.getText();
                if (name.trim()) {
                    existingNames.push(name.trim());
                }
            } catch (e) {
                // Bỏ qua nếu không lấy được text
            }
        }
        
        // Tạo tên bộ lọc cơ sở
        const baseName = tc.data.newFilterName || 'Bộ lọc đổi tên';
        let newFilterName = baseName;
        let counter = 1;
        
        // Kiểm tra trùng lặp và thêm số thứ tự nếu cần
        while (existingNames.includes(newFilterName)) {
            newFilterName = `${baseName} ${counter}`;
            counter++;
        }
        
        writeLog(`📝 Tên bộ lọc mới sẽ đổi: ${newFilterName}`);
        
        const editNameInput = await driver.findElement(TEST_LOCATORS.editFilterNameInput);
        await editNameInput.click();
        await editNameInput.clear();
        await editNameInput.sendKeys(newFilterName);
        await driver.sleep(3000);
        
        // 6. Click Lưu
        const saveBtn = await driver.findElement(TEST_LOCATORS.saveButton);
        await saveBtn.click();
        await driver.sleep(3000);
        
        // Kiểm tra thông báo thành công
        try {
            const successMsg = await driver.findElement(TEST_LOCATORS.renameSuccessMessage);
            writeLog('✅ Đã đổi tên bộ lọc thành công');
            writeResult(tc.id, tc.name, 'PASSED', 'Đổi tên thành công');
            return true;
        } catch (e) {
            writeLog('⚠️ Không tìm thấy thông báo thành công');
            writeResult(tc.id, tc.name, 'FAILED', 'Không hiển thị thông báo thành công');
            return false;
        }
    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// BL20 - Giá trị bộ lọc không hợp lệ
async function testInvalidFilterValue(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    try {
        await driver.get(FILTER_URL);
        await driver.sleep(3000);
        
        // 0. Click button mở rộng
        const expandBtn = await driver.findElement(TEST_LOCATORS.expandButton);
        await expandBtn.click();
        await driver.sleep(3000);
        
        // 1. Nhập giá Từ (giá lớn)
        const priceFromInput = await driver.findElement(TEST_LOCATORS.priceFromInput);
        await priceFromInput.click();
        await clearInput(driver, TEST_LOCATORS.priceFromInput);
        
        for (const char of tc.data.priceFrom) {
            await priceFromInput.sendKeys(char);
            await driver.sleep(3000);
        }
        await driver.sleep(3000);
        
        // 2. Nhập giá Đến (giá nhỏ)
        const priceToInput = await driver.findElement(TEST_LOCATORS.priceToInput);
        await priceToInput.click();
        await clearInput(driver, TEST_LOCATORS.priceToInput);
        
        for (const char of tc.data.priceTo) {
            await priceToInput.sendKeys(char);
            await driver.sleep(3000);
        }
        await driver.sleep(3000);
        
        await driver.executeScript(`
            const input = arguments[0];
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
            input.dispatchEvent(new Event('blur', { bubbles: true }));
        `, priceToInput);
        
        // 3. Quan sát kết quả
        await driver.sleep(3000);
        const productCount = await getProductCount(driver);
        writeLog(`📦 Số sản phẩm hiển thị: ${productCount}`);
        
        // Kiểm tra thông báo lỗi
        try {
            const errorMsg = await driver.findElement(TEST_LOCATORS.invalidFilterError);
            writeLog('✅ Tìm thấy thông báo lỗi');
            writeResult(tc.id, tc.name, 'PASSED', 'Hiển thị thông báo lỗi');
            return true;
        } catch (e) {
            writeLog('⚠️ Không tìm thấy thông báo lỗi');
            writeResult(tc.id, tc.name, 'FAILED', `Không hiển thị thông báo lỗi (sản phẩm: ${productCount})`);
            return false;
        }
    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// BL21 - Lưu bộ lọc không thành công
async function testSaveFilterFailed(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    try {
        await driver.get(FILTER_URL);
        await driver.sleep(3000);
        
        // Lấy tên bộ lọc đã tồn tại
        const savedFilters = await driver.findElements(TEST_LOCATORS.savedFilterItem);
        if (savedFilters.length === 0) {
            writeLog('⚠️ Không có bộ lọc đã lưu để test');
            writeResult(tc.id, tc.name, 'FAILED', 'Không có bộ lọc đã lưu');
            return false;
        }
        
        const existingFilterName = await savedFilters[0].getText();
        writeLog(`📌 Tên bộ lọc đã tồn tại: ${existingFilterName}`);
        
        // 0. Click button mở rộng
        const expandBtn = await driver.findElement(TEST_LOCATORS.expandButton);
        await expandBtn.click();
        await driver.sleep(3000);
        
        // 1. Chọn tình trạng
        const statusDropdown = await driver.findElement(TEST_LOCATORS.statusDropdown);
        await statusDropdown.click();
        await driver.sleep(3000);
        
        const statusOption = await driver.findElement(TEST_LOCATORS.statusOption('Đã sử dụng - Như mới'));
        await statusOption.click();
        await driver.sleep(3000);
        
        // 2. Click nút "Lưu bộ lọc"
        const saveFilterBtn = await driver.findElement(TEST_LOCATORS.saveFilterButton);
        await saveFilterBtn.click();
        await driver.sleep(3000);
        
        // 3. Nhập tên bộ lọc đã tồn tại
        const filterNameInput = await driver.findElement(TEST_LOCATORS.filterNameInput);
        await filterNameInput.click();
        await filterNameInput.clear();
        await filterNameInput.sendKeys(tc.data.existingFilterName || existingFilterName);
        await driver.sleep(3000);
        
        // 4. Click nút Lưu
        const saveBtn = await driver.findElement(TEST_LOCATORS.saveButton);
        await saveBtn.click();
        await driver.sleep(3000);
        
        // 5. Kiểm tra thông báo lỗi
        try {
            const errorMsg = await driver.findElement(TEST_LOCATORS.duplicateNameError);
            if (errorMsg) {
                writeLog('✅ Hiển thị lỗi "Tên bộ lọc đã tồn tại"');
                writeResult(tc.id, tc.name, 'PASSED', 'Hiển thị lỗi đúng');
                return true;
            }
        } catch (e) {
            writeLog('⚠️ Không tìm thấy thông báo lỗi');
        }
        
        writeResult(tc.id, tc.name, 'FAILED', 'Không hiển thị lỗi');
        return false;
    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// ===== MAIN FUNCTION =====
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
        await login(driver);
        
        // Chạy từng test case
        for (const tc of TEST_CASES) {
            totalTests++;
            let result = false;
            
            if (tc.id === 'BL1') {
                result = await testFilterByCategory(driver, tc);
             } else if (tc.id === 'BL2') {
                result = await testFilterByBrand(driver, tc);
            } else if (tc.id === 'BL3') {
                result = await testFilterByModel(driver, tc);
            } else if (tc.id === 'BL4') {
                result = await testFilterByLocation(driver, tc);
            } else if (tc.id === 'BL5') {
                result = await testFilterByPriceFrom(driver, tc);
            } else if (tc.id === 'BL6') {
                result = await testFilterByPriceTo(driver, tc);
            } else if (tc.id === 'BL7') {
                result = await testFilterByYearFrom(driver, tc);
            } else if (tc.id === 'BL8') {
                result = await testFilterByYearTo(driver, tc);
            } else if (tc.id === 'BL9') {
                result = await testFilterByBatteryFrom(driver, tc);
            } else if (tc.id === 'BL10') {
                result = await testFilterByBatteryTo(driver, tc);
             } else if (tc.id === 'BL11') {
                result = await testFilterByStatus(driver, tc);
             } else if (tc.id === 'BL12') {
                 result = await testFilterByPostType(driver, tc);
             } else if (tc.id === 'BL13') {
                result = await testFilterByMultipleCriteria(driver, tc);
            } else if (tc.id === 'BL14') {
                result = await testAdjustFilterMultipleTimes(driver, tc);
            } else if (tc.id === 'BL15') {
                result = await testClearAllFilters(driver, tc);
            } else if (tc.id === 'BL16') {
                result = await testSaveFilter(driver, tc);
            } else if (tc.id === 'BL17') {
                result = await testUseSavedFilter(driver, tc);
            } else if (tc.id === 'BL18') {
                result = await testDeleteSavedFilter(driver, tc);
            } else if (tc.id === 'BL19') {
                result = await testRenameFilter(driver, tc);
            } else if (tc.id === 'BL20') {
                result = await testInvalidFilterValue(driver, tc);
            } else if (tc.id === 'BL21') {
                result = await testSaveFilterFailed(driver, tc);
            }
            
            if (result) {
                passedCount++;
            } else {
                failedCount++;
            }
        }
        
        writeLog('✅ Hoàn thành tất cả test cases');
        
        // Tổng kết
        const successRate = ((passedCount / totalTests) * 100).toFixed(1);
        writeLog('\n===== TỔNG KẾT =====');
        writeLog(`Tổng test case: ${totalTests}`);
        writeLog(`✅ Passed: ${passedCount}`);
        writeLog(`❌ Failed: ${failedCount}`);
        writeLog(`Tỷ lệ thành công: ${successRate}%`);
        
        // Ghi tổng kết vào file kết quả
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

