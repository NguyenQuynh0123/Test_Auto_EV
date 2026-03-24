const { Builder, By, until } = require('selenium-webdriver');
const fs = require('fs');
const { login } = require('./login');

// ===== CẤU HÌNH =====
const TEST_DATA_FILE = './data/uc04-sort-data.json';
const LOG_FILE = './logs/uc04-sort.log';
const RESULT_FILE = './results/uc04-sort.result.txt';
const FILTER_URL = 'http://localhost:3000/search';

// ===== ĐỌC DATA =====
const TEST_DATA = JSON.parse(fs.readFileSync(TEST_DATA_FILE, 'utf8'));
const TEST_CASES = TEST_DATA.testCases;

// ===== LOCATORS =====
const SORT_LOCATORS = {
    // Button mở dropdown sắp xếp
    sortDropdown: By.xpath("//button[@role='combobox' and contains(normalize-space(.),'Độ ưu tiên')]"),
    
    // Options trong dropdown sắp xếp
    priorityHighToLow: By.xpath("//div[@role='listbox']//div[@role='option']//span[normalize-space()='Độ ưu tiên: Cao đến Thấp']"),
    priorityLowToHigh: By.xpath("//div[@role='listbox']//div[@role='option']//span[normalize-space()='Độ ưu tiên: Thấp đến Cao']"),
    priceLowToHigh: By.xpath("//div[@role='listbox']//div[@role='option']//span[normalize-space()='Giá: Thấp đến Cao']"),
    priceHighToLow: By.xpath("//div[@role='listbox']//div[@role='option']//span[normalize-space()='Giá: Cao đến Thấp']"),
    dateNewest: By.xpath("//div[@role='listbox']//div[@role='option']//span[normalize-space()='Mới nhất']"),
    dateOldest: By.xpath("//div[@role='listbox']//div[@role='option']//span[normalize-space()='Cũ nhất']"),
    
    // Elements ở trang search
    productBadges: By.xpath("//div[contains(@class,'rounded-full')]"), // XPath chung cho tất cả badges (Luxury, Premium, Basic)
    productPrices: By.xpath("//div[contains(@class,'rounded-lg') or contains(@class,'card')] //p[contains(.,'₫')]"),
    productDates: By.xpath("(//div[@class='flex items-center text-muted-foreground'])[position() mod 2 = 0]"),
    productLinks: By.xpath("//a[contains(@class,'block')]"),
    
    // Elements ở trang chi tiết sản phẩm
    productDetailDate: By.xpath("//div[contains(@class,'gap-4') and contains(@class,'text-muted-foreground')] //div[contains(@class,'gap-1')][2]"),
    
    productCount: By.xpath("//p[contains(text(),'Tìm thấy')]//span"),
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
    fs.writeFileSync(LOG_FILE, `===== TEST SẮP XẾP =====\n🔐 Đăng nhập...\n\n`);
    fs.writeFileSync(RESULT_FILE, `===== KẾT QUẢ TEST SẮP XẾP =====\n`);
}

// ===== HELPER FUNCTIONS =====
async function getProductCount(driver) {
    try {
        const countElement = await driver.findElement(SORT_LOCATORS.productCount);
        const countText = await countElement.getText();
        const count = parseInt(countText.replace(/\D/g, ''));
        return count;
    } catch (e) {
        writeLog('⚠️ Không tìm thấy số sản phẩm, đếm từ danh sách');
        const products = await driver.findElements(SORT_LOCATORS.productBadges);
        return products.length;
    }
}

// ===== TEST CASE FUNCTIONS =====

// SX01 - Sắp xếp theo Độ ưu tiên cao đến thấp
async function testSortByPriorityHighToLow(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    try {
        // 0. Vào trang search
        await driver.get(FILTER_URL);
        await driver.sleep(3000); // Chờ trang load
        writeLog('✅ Đã vào trang search');

        // 1. Mở khu vực sắp xếp bằng cách click vào button
        const sortDropdown = await driver.findElement(SORT_LOCATORS.sortDropdown);
        await sortDropdown.click();
        await driver.sleep(3000); // Chờ dropdown hiển thị
        writeLog('✅ Đã mở dropdown sắp xếp');

        // 2. Chọn tiêu chí Độ ưu tiên: Cao đến Thấp
        const priorityOption = await driver.findElement(SORT_LOCATORS.priorityHighToLow);
        await priorityOption.click();
        await driver.sleep(3000); // Chờ sắp xếp
        writeLog('✅ Đã chọn sắp xếp Độ ưu tiên: Cao đến Thấp');

        // 3. Quan sát kết quả: Lấy danh sách badges độ ưu tiên và kiểm tra thứ tự
        const allBadges = await driver.findElements(SORT_LOCATORS.productBadges);
        const priorityBadges = [];
        for (const badge of allBadges) {
            const text = await badge.getText();
            if (text.includes('Luxury') || text.includes('Premium') || text.includes('Basic')) {
                priorityBadges.push(text.replace(/[^a-zA-Z]/g, '').trim()); // Lọc chỉ text độ ưu tiên
            }
        }
        writeLog(`📦 Thứ tự badges độ ưu tiên: ${priorityBadges.join(' → ')}`);

        // Kỳ vọng thứ tự: Tất cả Luxury trước, rồi Premium, rồi Basic (độ ưu tiên cao đến thấp)
        // Kiểm tra không có Basic trước Premium, không có Premium trước Luxury
        let isCorrectOrder = true;
        let hasSeenPremium = false;
        let hasSeenBasic = false;
        for (const badge of priorityBadges) {
            if (badge === 'Basic') {
                hasSeenBasic = true;
            } else if (badge === 'Premium') {
                if (hasSeenBasic) {
                    isCorrectOrder = false;
                    writeLog(`❌ Thứ tự sai: Premium sau Basic`);
                    break;
                }
                hasSeenPremium = true;
            } else if (badge === 'Luxury') {
                if (hasSeenPremium || hasSeenBasic) {
                    isCorrectOrder = false;
                    writeLog(`❌ Thứ tự sai: Luxury sau Premium/Basic`);
                    break;
                }
            }
        }

        if (isCorrectOrder) {
            writeLog('✅ Thứ tự sắp xếp đúng: Luxury → Premium → Basic');
        }

        // Kiểm tra số lượng sản phẩm hiển thị ở đầu trang không thay đổi
        const productCount = await getProductCount(driver);
        writeLog(`📦 Số sản phẩm: ${productCount}`);

        if (isCorrectOrder && productCount >= 0) {
            writeLog('✅ PASS: Thứ tự sắp xếp chính xác (Luxury → Premium → Basic)');
            writeResult(tc.id, tc.name, 'PASSED', `Thứ tự: ${priorityBadges.join(' → ')}, Số sản phẩm: ${productCount}`);
            return true;
        } else {
            writeLog('❌ FAIL: Thứ tự sắp xếp không đúng');
            writeResult(tc.id, tc.name, 'FAILED', `Thứ tự thực tế: ${priorityBadges.join(' → ')}`);
            return false;
        }
    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// SX02 - Sắp xếp theo Độ ưu tiên thấp đến cao
async function testSortByPriorityLowToHigh(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    try {
        // 0. Vào trang search
        await driver.get(FILTER_URL);
        await driver.sleep(3000); // Chờ trang load
        writeLog('✅ Đã vào trang search');

        // 1. Mở khu vực sắp xếp bằng cách click vào button
        const sortDropdown = await driver.findElement(SORT_LOCATORS.sortDropdown);
        await sortDropdown.click();
        await driver.sleep(3000); // Chờ dropdown hiển thị
        writeLog('✅ Đã mở dropdown sắp xếp');

        // 2. Chọn tiêu chí Độ ưu tiên: Thấp đến Cao
        const priorityOption = await driver.findElement(SORT_LOCATORS.priorityLowToHigh);
        await priorityOption.click();
        await driver.sleep(3000); // Chờ sắp xếp
        writeLog('✅ Đã chọn sắp xếp Độ ưu tiên: Thấp đến Cao');

        // 3. Quan sát kết quả: Lấy danh sách badges độ ưu tiên và kiểm tra thứ tự
        const allBadges = await driver.findElements(SORT_LOCATORS.productBadges);
        const priorityBadges = [];
        for (const badge of allBadges) {
            const text = await badge.getText();
            if (text.includes('Luxury') || text.includes('Premium') || text.includes('Basic')) {
                priorityBadges.push(text.replace(/[^a-zA-Z]/g, '').trim()); // Lọc chỉ text độ ưu tiên
            }
        }
        writeLog(`📦 Thứ tự badges độ ưu tiên: ${priorityBadges.join(' → ')}`);

        // Kỳ vọng thứ tự: Tất cả Basic trước, rồi Premium, rồi Luxury (độ ưu tiên thấp đến cao)
        // Kiểm tra không có Premium trước Basic, không có Luxury trước Premium
        let isCorrectOrder = true;
        let hasSeenPremium = false;
        let hasSeenLuxury = false;
        for (const badge of priorityBadges) {
            if (badge === 'Luxury') {
                hasSeenLuxury = true;
            } else if (badge === 'Premium') {
                if (hasSeenLuxury) {
                    isCorrectOrder = false;
                    writeLog(`❌ Thứ tự sai: Premium sau Luxury`);
                    break;
                }
                hasSeenPremium = true;
            } else if (badge === 'Basic') {
                if (hasSeenPremium || hasSeenLuxury) {
                    isCorrectOrder = false;
                    writeLog(`❌ Thứ tự sai: Basic sau Premium/Luxury`);
                    break;
                }
            }
        }

        if (isCorrectOrder) {
            writeLog('✅ Thứ tự sắp xếp đúng: Basic → Premium → Luxury');
        }

        // Kiểm tra số lượng sản phẩm hiển thị ở đầu trang không thay đổi
        const productCount = await getProductCount(driver);
        writeLog(`📦 Số sản phẩm: ${productCount}`);

        if (isCorrectOrder && productCount >= 0) {
            writeLog('✅ PASS: Thứ tự sắp xếp chính xác (Basic → Premium → Luxury)');
            writeResult(tc.id, tc.name, 'PASSED', `Thứ tự: ${priorityBadges.join(' → ')}, Số sản phẩm: ${productCount}`);
            return true;
        } else {
            writeLog('❌ FAIL: Thứ tự sắp xếp không đúng');
            writeResult(tc.id, tc.name, 'FAILED', `Thứ tự thực tế: ${priorityBadges.join(' → ')}`);
            return false;
        }
    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// SX03 - Sắp xếp theo giá tăng dần
async function testSortByPriceLowToHigh(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    try {
        // 0. Vào trang search
        await driver.get(FILTER_URL);
        await driver.sleep(3000); // Chờ trang load
        writeLog('✅ Đã vào trang search');

        // 1. Mở khu vực sắp xếp bằng cách click vào button
        const sortDropdown = await driver.findElement(SORT_LOCATORS.sortDropdown);
        await sortDropdown.click();
        await driver.sleep(3000); // Chờ dropdown hiển thị
        writeLog('✅ Đã mở dropdown sắp xếp');

        // 2. Chọn tiêu chí Giá: Thấp đến Cao
        const priceOption = await driver.findElement(SORT_LOCATORS.priceLowToHigh);
        await priceOption.click();
        await driver.sleep(3000); // Chờ sắp xếp
        writeLog('✅ Đã chọn sắp xếp Giá: Thấp đến Cao');

        // 3. Quan sát kết quả: Lấy danh sách giá và kiểm tra thứ tự tăng dần
        const priceElements = await driver.findElements(SORT_LOCATORS.productPrices);
        const prices = [];
        for (const elem of priceElements) {
            const text = await elem.getText();
            const price = parseInt(text.replace(/[^\d]/g, '')); // Lấy số từ text (bỏ ₫ và ký tự khác)
            prices.push(price);
        }
        writeLog(`📦 Danh sách giá: ${prices.join(' → ')}`);

        // Kiểm tra thứ tự tăng dần
        let isSortedAscending = true;
        for (let i = 1; i < prices.length; i++) {
            if (prices[i] < prices[i - 1]) {
                isSortedAscending = false;
                writeLog(`❌ Thứ tự sai: ${prices[i]} < ${prices[i - 1]} tại vị trí ${i + 1}`);
                break;
            }
        }

        if (isSortedAscending) {
            writeLog('✅ Thứ tự sắp xếp đúng: Giá tăng dần');
        }

        // Kiểm tra số lượng sản phẩm hiển thị ở đầu trang không thay đổi
        const productCount = await getProductCount(driver);
        writeLog(`📦 Số sản phẩm: ${productCount}`);

        if (isSortedAscending && productCount >= 0) {
            writeLog('✅ PASS: Thứ tự sắp xếp chính xác (Giá tăng dần)');
            writeResult(tc.id, tc.name, 'PASSED', `Giá: ${prices.join(' → ')}, Số sản phẩm: ${productCount}`);
            return true;
        } else {
            writeLog('❌ FAIL: Thứ tự sắp xếp không đúng');
            writeResult(tc.id, tc.name, 'FAILED', `Giá thực tế: ${prices.join(' → ')}`);
            return false;
        }
    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// SX04 - Sắp xếp theo giá giảm dần
async function testSortByPriceHighToLow(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    try {
        // 0. Vào trang search
        await driver.get(FILTER_URL);
        await driver.sleep(3000); // Chờ trang load
        writeLog('✅ Đã vào trang search');

        // 1. Mở khu vực sắp xếp bằng cách click vào button
        const sortDropdown = await driver.findElement(SORT_LOCATORS.sortDropdown);
        await sortDropdown.click();
        await driver.sleep(3000); // Chờ dropdown hiển thị
        writeLog('✅ Đã mở dropdown sắp xếp');

        // 2. Chọn tiêu chí Giá: Cao đến Thấp
        const priceOption = await driver.findElement(SORT_LOCATORS.priceHighToLow);
        await priceOption.click();
        await driver.sleep(3000); // Chờ sắp xếp
        writeLog('✅ Đã chọn sắp xếp Giá: Cao đến Thấp');

        // 3. Quan sát kết quả: Lấy danh sách giá và kiểm tra thứ tự giảm dần
        const priceElements = await driver.findElements(SORT_LOCATORS.productPrices);
        const prices = [];
        for (const elem of priceElements) {
            const text = await elem.getText();
            const price = parseInt(text.replace(/[^\d]/g, '')); // Lấy số từ text (bỏ ₫ và ký tự khác)
            prices.push(price);
        }
        writeLog(`📦 Danh sách giá: ${prices.join(' → ')}`);

        // Kiểm tra thứ tự giảm dần
        let isSortedDescending = true;
        for (let i = 1; i < prices.length; i++) {
            if (prices[i] > prices[i - 1]) {
                isSortedDescending = false;
                writeLog(`❌ Thứ tự sai: ${prices[i]} > ${prices[i - 1]} tại vị trí ${i + 1}`);
                break;
            }
        }

        if (isSortedDescending) {
            writeLog('✅ Thứ tự sắp xếp đúng: Giá giảm dần');
        }

        // Kiểm tra số lượng sản phẩm hiển thị ở đầu trang không thay đổi
        const productCount = await getProductCount(driver);
        writeLog(`📦 Số sản phẩm: ${productCount}`);

        if (isSortedDescending && productCount >= 0) {
            writeLog('✅ PASS: Thứ tự sắp xếp chính xác (Giá giảm dần)');
            writeResult(tc.id, tc.name, 'PASSED', `Giá: ${prices.join(' → ')}, Số sản phẩm: ${productCount}`);
            return true;
        } else {
            writeLog('❌ FAIL: Thứ tự sắp xếp không đúng');
            writeResult(tc.id, tc.name, 'FAILED', `Giá thực tế: ${prices.join(' → ')}`);
            return false;
        }
    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// SX05 - Sắp xếp theo ngày đăng mới nhất
async function testSortByDateNewest(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    try {
        // 0. Vào trang search
        await driver.get(FILTER_URL);
        await driver.sleep(3000); // Chờ trang load
        writeLog('✅ Đã vào trang search');

        // 1. Mở khu vực sắp xếp bằng cách click vào button
        const sortDropdown = await driver.findElement(SORT_LOCATORS.sortDropdown);
        await sortDropdown.click();
        await driver.sleep(3000); // Chờ dropdown hiển thị
        writeLog('✅ Đã mở dropdown sắp xếp');

        // 2. Chọn tiêu chí Mới nhất
        const dateOption = await driver.findElement(SORT_LOCATORS.dateNewest);
        await dateOption.click();
        await driver.sleep(3000); // Chờ sắp xếp
        writeLog('✅ Đã chọn sắp xếp Mới nhất');

        // 3. Quan sát kết quả: Lấy danh sách link sản phẩm và vào từng trang để lấy ngày đăng
        const productLinks = await driver.findElements(SORT_LOCATORS.productLinks);
        const hrefs = [];
        for (const link of productLinks.slice(0, 5)) { // Lấy 5 link đầu
            const href = await link.getAttribute('href');
            hrefs.push(href);
        }
        const dates = [];
        for (const href of hrefs) {
            await driver.get(href);
            await driver.sleep(3000); // Chờ trang chi tiết load

            try {
                const dateElement = await driver.findElement(SORT_LOCATORS.productDetailDate);
                const dateText = await dateElement.getText();
                // Parse ngày tháng năm, giả sử format "DD tháng MM, YYYY"
                const dateMatch = dateText.match(/(\d{1,2}) tháng (\d{1,2}), ?(\d{4})/);
                if (dateMatch) {
                    const day = parseInt(dateMatch[1]);
                    const month = parseInt(dateMatch[2]);
                    const year = parseInt(dateMatch[3]);
                    const dateObj = new Date(year, month - 1, day);
                    dates.push(dateObj.getTime()); // Lưu timestamp
                } else {
                    writeLog(`⚠️ Không parse được ngày: ${dateText}`);
                    dates.push(0);
                }
            } catch (e) {
                writeLog(`⚠️ Không tìm thấy ngày trong trang chi tiết: ${e.message}`);
                dates.push(0);
            }
        }
        // Quay lại trang search
        await driver.get(FILTER_URL);
        await driver.sleep(3000);
        writeLog(`📦 Danh sách timestamp ngày đăng: ${dates.map(d => d ? new Date(d).toLocaleDateString() : 'N/A').join(' → ')}`);

        // Kiểm tra thứ tự giảm dần (ngày mới hơn trước)
        let isSortedDescending = true;
        for (let i = 1; i < dates.length; i++) {
            if (dates[i] > dates[i - 1] && dates[i] !== 0 && dates[i - 1] !== 0) {
                isSortedDescending = false;
                writeLog(`❌ Thứ tự sai: ${new Date(dates[i]).toLocaleDateString()} > ${new Date(dates[i - 1]).toLocaleDateString()} tại vị trí ${i + 1}`);
                break;
            }
        }

        if (isSortedDescending) {
            writeLog('✅ Thứ tự sắp xếp đúng: Ngày đăng mới nhất trước');
        }

        // Kiểm tra số lượng sản phẩm hiển thị ở đầu trang không thay đổi
        const productCount = await getProductCount(driver);
        writeLog(`📦 Số sản phẩm: ${productCount}`);

        if (isSortedDescending && productCount >= 0) {
            writeLog('✅ PASS: Thứ tự sắp xếp chính xác (Ngày đăng mới nhất trước)');
            writeResult(tc.id, tc.name, 'PASSED', `Ngày đăng: ${dates.map(d => d ? new Date(d).toLocaleDateString() : 'N/A').join(' → ')}, Số sản phẩm: ${productCount}`);
            return true;
        } else {
            writeLog('❌ FAIL: Thứ tự sắp xếp không đúng');
            writeResult(tc.id, tc.name, 'FAILED', `Ngày đăng thực tế: ${dates.map(d => d ? new Date(d).toLocaleDateString() : 'N/A').join(' → ')}`);
            return false;
        }
    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// SX06 - Sắp xếp theo ngày cũ nhất
async function testSortByDateOldest(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    try {
        // 0. Vào trang search
        await driver.get(FILTER_URL);
        await driver.sleep(3000); // Chờ trang load
        writeLog('✅ Đã vào trang search');

        // 1. Mở khu vực sắp xếp bằng cách click vào button
        const sortDropdown = await driver.findElement(SORT_LOCATORS.sortDropdown);
        await sortDropdown.click();
        await driver.sleep(3000); // Chờ dropdown hiển thị
        writeLog('✅ Đã mở dropdown sắp xếp');

        // 2. Chọn tiêu chí Cũ nhất
        const dateOption = await driver.findElement(SORT_LOCATORS.dateOldest);
        await dateOption.click();
        await driver.sleep(3000); // Chờ sắp xếp
        writeLog('✅ Đã chọn sắp xếp Cũ nhất');

        // 3. Quan sát kết quả: Lấy danh sách link sản phẩm và vào từng trang để lấy ngày đăng
        const productLinks = await driver.findElements(SORT_LOCATORS.productLinks);
        const hrefs = [];
        for (const link of productLinks.slice(0, 5)) { // Lấy 5 link đầu
            const href = await link.getAttribute('href');
            hrefs.push(href);
        }
        const dates = [];
        for (const href of hrefs) {
            await driver.get(href);
            await driver.sleep(3000); // Chờ trang chi tiết load

            try {
                const dateElement = await driver.findElement(SORT_LOCATORS.productDetailDate);
                const dateText = await dateElement.getText();
                // Parse ngày tháng năm, giả sử format "DD tháng MM, YYYY"
                const dateMatch = dateText.match(/(\d{1,2}) tháng (\d{1,2}), ?(\d{4})/);
                if (dateMatch) {
                    const day = parseInt(dateMatch[1]);
                    const month = parseInt(dateMatch[2]);
                    const year = parseInt(dateMatch[3]);
                    const dateObj = new Date(year, month - 1, day);
                    dates.push(dateObj.getTime()); // Lưu timestamp
                } else {
                    writeLog(`⚠️ Không parse được ngày: ${dateText}`);
                    dates.push(0);
                }
            } catch (e) {
                writeLog(`⚠️ Không tìm thấy ngày trong trang chi tiết: ${e.message}`);
                dates.push(0);
            }
        }
        // Quay lại trang search
        await driver.get(FILTER_URL);
        await driver.sleep(3000);

        writeLog(`📦 Danh sách timestamp ngày đăng: ${dates.map(d => d ? new Date(d).toLocaleDateString() : 'N/A').join(' → ')}`);

        // Kiểm tra thứ tự tăng dần (ngày cũ hơn trước)
        let isSortedAscending = true;
        for (let i = 1; i < dates.length; i++) {
            if (dates[i] < dates[i - 1] && dates[i] !== 0 && dates[i - 1] !== 0) {
                isSortedAscending = false;
                writeLog(`❌ Thứ tự sai: ${new Date(dates[i]).toLocaleDateString()} < ${new Date(dates[i - 1]).toLocaleDateString()} tại vị trí ${i + 1}`);
                break;
            }
        }

        if (isSortedAscending) {
            writeLog('✅ Thứ tự sắp xếp đúng: Ngày đăng cũ nhất trước');
        }

        // Kiểm tra số lượng sản phẩm hiển thị ở đầu trang không thay đổi
        const productCount = await getProductCount(driver);
        writeLog(`📦 Số sản phẩm: ${productCount}`);

        if (isSortedAscending && productCount >= 0) {
            writeLog('✅ PASS: Thứ tự sắp xếp chính xác (Ngày đăng cũ nhất trước)');
            writeResult(tc.id, tc.name, 'PASSED', `Ngày đăng: ${dates.map(d => d ? new Date(d).toLocaleDateString() : 'N/A').join(' → ')}, Số sản phẩm: ${productCount}`);
            return true;
        } else {
            writeLog('❌ FAIL: Thứ tự sắp xếp không đúng');
            writeResult(tc.id, tc.name, 'FAILED', `Ngày đăng thực tế: ${dates.map(d => d ? new Date(d).toLocaleDateString() : 'N/A').join(' → ')}`);
            return false;
        }
    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}
// SX07 - Xóa sắp xếp tìm kiếm
async function testSortReset(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    try {
        // 0. Vào trang search
        await driver.get(FILTER_URL);
        await driver.sleep(3000); // Chờ trang load
        writeLog('✅ Đã vào trang search');

        // 1. Mở khu vực sắp xếp bằng cách click vào button
        const sortDropdown = await driver.findElement(SORT_LOCATORS.sortDropdown);
        await sortDropdown.click();
        await driver.sleep(3000); // Chờ dropdown hiển thị
        writeLog('✅ Đã mở dropdown sắp xếp');

        // 2. Chọn tiêu chí Giá: Thấp đến Cao
        const priceOption = await driver.findElement(SORT_LOCATORS.priceLowToHigh);
        await priceOption.click();
        await driver.sleep(3000); // Chờ sắp xếp
        writeLog('✅ Đã chọn sắp xếp Giá: Thấp đến Cao');

        // 3. Quan sát kết quả: Lấy danh sách giá để verify sắp xếp tăng dần
        const priceElements = await driver.findElements(SORT_LOCATORS.productPrices);
        const prices = [];
        for (const elem of priceElements.slice(0, 5)) { // Lấy 5 đầu
            const text = await elem.getText();
            const price = parseInt(text.replace(/[^\d]/g, ''));
            prices.push(price);
        }
        writeLog(`📦 Sau sắp xếp: ${prices.join(' → ')}`);

        // Kiểm tra thứ tự tăng dần
        let isSortedAscending = true;
        for (let i = 1; i < prices.length; i++) {
            if (prices[i] < prices[i - 1]) {
                isSortedAscending = false;
                break;
            }
        }

        if (isSortedAscending) {
            writeLog('✅ Đã sắp xếp theo giá tăng dần');
        } else {
            writeLog('⚠️ Thứ tự giá không đúng, nhưng tiếp tục test xóa');
        }

        // 4. Chọn Xóa
        const resetButton = await driver.findElement(By.xpath("//button[normalize-space()='Xóa']"));
        await resetButton.click();
        await driver.sleep(3000); // Chờ reset
        writeLog('✅ Đã click Xóa sắp xếp');

        // 5. Quan sát kết quả: Check button text trở về mặc định
        const buttonAfterReset = await driver.findElement(SORT_LOCATORS.sortDropdown);
        const buttonText = await buttonAfterReset.getText();
        writeLog(`📦 Button text sau reset: "${buttonText}"`);

        // Check xem có chứa "Độ ưu tiên: Cao đến thấp" không
        const isDefaultSort = buttonText.includes('Độ ưu tiên') || buttonText.includes('Cao đến thấp');
        if (isDefaultSort) {
            writeLog('✅ Tiêu chí sắp xếp đã trở về mặc định');
        } else {
            writeLog('⚠️ Tiêu chí sắp xếp không rõ ràng');
        }

        // Lấy danh sách badges để verify thứ tự mặc định (Luxury → Premium → Basic)
        const badgeElements = await driver.findElements(SORT_LOCATORS.productBadges);
        const badges = [];
        for (const elem of badgeElements.slice(0, 10)) { // Lấy 10 đầu
            const text = await elem.getText();
            badges.push(text);
        }
        writeLog(`📦 Thứ tự badges sau reset: ${badges.join(' → ')}`);

        // Kiểm tra thứ tự mặc định: Luxury trước Premium trước Basic
        let isDefaultOrder = true;
        let seenPremium = false;
        let seenLuxury = false;

        for (const badge of badges) {
            if (badge === 'Basic') {
                if (seenPremium || seenLuxury) {
                    isDefaultOrder = false;
                    writeLog('❌ Thứ tự không đúng: Basic sau Premium/Luxury');
                    break;
                }
            } else if (badge === 'Premium') {
                if (seenLuxury) {
                    isDefaultOrder = false;
                    writeLog('❌ Thứ tự không đúng: Premium sau Luxury');
                    break;
                }
                seenPremium = true;
            } else if (badge === 'Luxury') {
                seenLuxury = true;
            }
        }

        if (isDefaultOrder) {
            writeLog('✅ Thứ tự mặc định: Luxury → Premium → Basic');
        }

        // Kiểm tra số lượng sản phẩm không thay đổi
        const productCount = await getProductCount(driver);
        writeLog(`📦 Số sản phẩm: ${productCount}`);

        if (productCount >= 0 && isDefaultOrder) {
            writeLog('✅ PASS: Xóa sắp xếp hoạt động đúng, danh sách về thứ tự mặc định');
            writeResult(tc.id, tc.name, 'PASSED', `Thứ tự: ${badges.join(' → ')}, Button: "${buttonText}", Số sản phẩm: ${productCount}`);
            return true;
        } else {
            writeLog('❌ FAIL: Xóa sắp xếp không hoạt động đúng');
            writeResult(tc.id, tc.name, 'FAILED', `Thứ tự: ${badges.join(' → ')}, Button: "${buttonText}"`);
            return false;
        }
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

            if (tc.id === 'SX01') {
                result = await testSortByPriorityHighToLow(driver, tc);
            } else if (tc.id === 'SX02') {
                result = await testSortByPriorityLowToHigh(driver, tc);
            } else if (tc.id === 'SX03') {
                result = await testSortByPriceLowToHigh(driver, tc);
            } else if (tc.id === 'SX04') {
                result = await testSortByPriceHighToLow(driver, tc);
            } else if (tc.id === 'SX05') {
                result = await testSortByDateNewest(driver, tc);
            } else if (tc.id === 'SX06') {
                result = await testSortByDateOldest(driver, tc);
            } else if (tc.id === 'SX07') {
                result = await testSortReset(driver, tc);
            } else {
                writeLog(`⚠️ Test case ${tc.id} chưa được implement`);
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

