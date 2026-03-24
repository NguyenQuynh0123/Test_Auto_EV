const { Builder, By, until, Key } = require('selenium-webdriver');
const fs = require('fs');
const path = require('path');
const { login } = require('./login');

// ===== CẤU HÌNH =====
const TEST_DATA_FILE = './data/uc06-createPost-data.json';
const LOG_FILE = './logs/uc06-createPost.log';
const RESULT_FILE = './results/uc06-createPost.result.txt';
const CREATE_POST_URL = 'http://localhost:3000/create-post';

// ===== ĐỌC DATA =====
const TEST_DATA = JSON.parse(fs.readFileSync(TEST_DATA_FILE, 'utf8'));
const TEST_CASES = TEST_DATA.testCases;

// ===== LOCATORS =====
const TEST_LOCATORS = {
    // Nút Đăng tin
    createPostButton: By.xpath("//a[contains(text(),'Đăng tin')]"),

    // Credit ban đầu
    creditLink: By.xpath("//a[@href='/member/credits']"),
    creditAmount: By.xpath("//a[@href='/member/credits']//span[@class='font-medium']"),

    // Chọn loại sản phẩm
    productTypeElectricCar: By.xpath("//div[@class='p-6 text-center' and .//div[text()='Xe điện']]"),
    productTypeBattery: By.xpath("//div[@class='p-6 text-center' and .//div[text()='Pin']]"),

    // Bước 1 - Thông tin cơ bản
    titleInput: By.xpath("//input[@id='title']"),
    descriptionTextarea: By.xpath("//textarea[@id='description']"),
    priceInput: By.xpath("//input[@id='price']"),
    locationInput: By.xpath("//input[@id='location']"),
    nextButtonStep1: By.xpath("//button[contains(text(),'Tiếp theo')]"),

    // Bước 2 - Thông số kỹ thuật
    brandInput: By.xpath("//input[@id='brand']"),
    modelInput: By.xpath("//input[@id='model']"),
    batteryCapacityInput: By.xpath("//input[@id='batteryCapacity']"),
    sohInput: By.xpath("//input[@id='soh']"),
    chargeCountInput: By.xpath("//input[@id='chargeCount']"),
    yearOfManufactureInput: By.xpath("//input[@id='yearOfManufacture']"),
    conditionDropdown: By.xpath("//button[@role='combobox']"),
    conditionOption: (value) => By.xpath(`//span[text()='${value}']`),
    kilometersInput: By.xpath("//input[@id='kilometers']"),
    nextButtonStep2: By.xpath("//button[contains(text(),'Tiếp theo')]"),

    // Bước 3 - Upload ảnh
    productImageUpload: By.xpath("(//input[@type='file'])[1]"),
    sohImageUpload: By.xpath("(//input[@type='file'])[2]"),
    nextButtonStep3: By.xpath("//button[contains(text(),'Tiếp theo')]"),

    // Bước 4 - Chọn gói tin
    luxuryPackage: By.xpath("//div[normalize-space()='Gói Luxury']"),
    submitButton: By.xpath("//button[contains(text(),'Gửi để duyệt')]"),

    // Nút Lưu nháp
    saveDraftButton: By.xpath("//button[contains(text(),'Lưu nháp')]"),

    // Checkbox bật chế độ đấu giá
    auctionEnabled: By.xpath("//input[@id='auctionEnabled']"),

    // Input giá khởi điểm
    startingBid: By.xpath("//input[@id='startingBid']"),

    // Input giá mua ngay
    buyNowPrice: By.xpath("//input[@id='buyNowPrice']"),

    // Input thời gian kết thúc đấu giá
    auctionEndTime: By.xpath("//button[@id='datetime-picker-trigger']"),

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
    fs.writeFileSync(LOG_FILE, `===== TEST TẠO BÀI ĐĂNG =====\n🔐 Đăng nhập...\n\n`);
    fs.writeFileSync(RESULT_FILE, `===== KẾT QUẢ TEST TẠO BÀI ĐĂNG =====\n`);
}

// ===== HELPER FUNCTIONS =====

// Cuộn đến element và click (cho nút bấm)
async function scrollToElementAndClick(driver, locator, maxScroll = 10) {
    for (let i = 0; i < maxScroll; i++) {
        try {
            const el = await driver.findElement(locator);
            const isDisplayed = await el.isDisplayed().catch(() => false);
            if (isDisplayed) {
                await driver.executeScript("arguments[0].scrollIntoView({block:'center'});", el);
                await driver.sleep(300);
                await driver.executeScript("arguments[0].click();", el);
                return el;
            }
        } catch (e) {
            // chưa thấy thì scroll tiếp
        }
        await driver.executeScript("window.scrollBy(0, 300);");
        await driver.sleep(300);
    }
    throw new Error("❌ Không tìm thấy element để click");
}

// Cuộn đến element (cho input, textarea, dropdown...)
async function scrollToElement(driver, locator, maxScroll = 10) {
    for (let i = 0; i < maxScroll; i++) {
        try {
            const el = await driver.findElement(locator);
            const isDisplayed = await el.isDisplayed().catch(() => false);
            if (isDisplayed) {
                await driver.executeScript("arguments[0].scrollIntoView({block:'center'});", el);
                await driver.sleep(300);
                return el;
            }
        } catch (e) {
            // chưa thấy thì scroll tiếp
        }
        await driver.executeScript("window.scrollBy(0, 300);");
        await driver.sleep(300);
    }
    throw new Error("❌ Không tìm thấy element");
}

async function getCreditAmount(driver) {
    try {
        const creditElement = await driver.findElement(TEST_LOCATORS.creditAmount);
        const creditText = await creditElement.getText();
        const credit = parseInt(creditText.replace(/\D/g, ''));
        return credit;
    } catch (e) {
        writeLog('⚠️ Không tìm thấy số credit');
        return 0;
    }
}

async function clearInput(driver, locator) {
    const input = await scrollToElement(driver, locator);
    await input.click();
    await input.clear();
    // Xóa bằng Ctrl+A và Delete để đảm bảo
    await input.sendKeys('\uE009a'); // Ctrl+A
    await input.sendKeys('\uE017'); // Delete
}

async function uploadImage(driver, imagePath, uploadType = 'product') {
    let locator;
    
    if (uploadType === 'product') {
        locator = TEST_LOCATORS.productImageUpload;
    } else if (uploadType === 'soh') {
        locator = TEST_LOCATORS.sohImageUpload;
    } else {
        locator = TEST_LOCATORS.productImageUpload;
    }

    const fileInput = await scrollToElement(driver, locator);

    const absPath = path.isAbsolute(imagePath)
        ? imagePath
        : path.resolve(imagePath);

    // Upload
    await fileInput.sendKeys(absPath);
    writeLog(`✅ Upload ảnh ${uploadType}: ${absPath}`);
}

// ===== TEST CASE FUNCTIONS =====

// TB01 - Tạo bài đăng Xe điện hợp lệ
async function testCreateValidElectricCarPost(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Điều hướng đến trang chủ sau khi đăng nhập
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 1: Chọn chức năng Đăng tin và lưu số credit ban đầu
        const initialCredit = await getCreditAmount(driver);
        writeLog(`💰 Credit ban đầu: ${initialCredit}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
        writeLog('✅ Đã click Đăng tin');

        // Bước 2: Chọn loại sản phẩm "Xe điện"
        await scrollToElementAndClick(driver, TEST_LOCATORS.productTypeElectricCar);
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 3: Nhập đầy đủ thông tin hợp lệ
        // Tiêu đề
        await clearInput(driver, TEST_LOCATORS.titleInput);
        (await scrollToElement(driver, TEST_LOCATORS.titleInput)).sendKeys(data.title);
        await driver.sleep(3000);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        // Mô tả
        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).sendKeys(data.description);
        await driver.sleep(3000);
        writeLog('✅ Đã nhập mô tả');

        // Giá
        await clearInput(driver, TEST_LOCATORS.priceInput);
        (await scrollToElement(driver, TEST_LOCATORS.priceInput)).sendKeys(data.price);
        await driver.sleep(3000);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        // Địa điểm
        await clearInput(driver, TEST_LOCATORS.locationInput);
        (await scrollToElement(driver, TEST_LOCATORS.locationInput)).sendKeys(data.location);
        await driver.sleep(3000);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        // Ấn Tiếp theo
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep1);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // Cuộn lên 600px trước khi click
        await driver.sleep(3000);

        // Bước 4: Nhập thông số kỹ thuật
        // Thương hiệu
        await clearInput(driver, TEST_LOCATORS.brandInput);
        (await scrollToElement(driver, TEST_LOCATORS.brandInput)).sendKeys(data.brand);
        await driver.sleep(3000);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        // Model
        await clearInput(driver, TEST_LOCATORS.modelInput);
        (await scrollToElement(driver, TEST_LOCATORS.modelInput)).sendKeys(data.model);
        await driver.sleep(3000);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        // Dung lượng pin hiện tại
        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        (await scrollToElement(driver, TEST_LOCATORS.batteryCapacityInput)).sendKeys(data.batteryCapacity);
        await driver.sleep(3000);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

        // SOH
        await clearInput(driver, TEST_LOCATORS.sohInput);
        (await scrollToElement(driver, TEST_LOCATORS.sohInput)).sendKeys(data.soh);
        await driver.sleep(3000);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        // Số lần sạc
        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        (await scrollToElement(driver, TEST_LOCATORS.chargeCountInput)).sendKeys(data.chargeCount);
        await driver.sleep(3000);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        // Năm sản xuất
        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        (await scrollToElement(driver, TEST_LOCATORS.yearOfManufactureInput)).sendKeys(data.yearOfManufacture);
        await driver.sleep(3000);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        // Chọn tình trạng sản phẩm
        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionDropdown);
        await driver.sleep(3000); // Chờ dropdown xuất hiện
        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionOption(data.condition));
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        // Số km đã đi
        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        (await scrollToElement(driver, TEST_LOCATORS.kilometersInput)).sendKeys(data.kilometers);
        await driver.sleep(3000);
        writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

        // Ấn Tiếp theo
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep2);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        // Bước 5: Tải lên ảnh hợp lệ
        await driver.wait(until.elementLocated(By.css('input[type="file"]')), 10000);
        
        // Upload ảnh sản phẩm
        await uploadImage(driver, data.productImage, 'product');
        
        // Upload ảnh SOH/KM
        await uploadImage(driver, data.sohImage, 'soh');
        
        writeLog('✅ Đã upload ảnh sản phẩm và ảnh SOH/KM');

        // Ấn Tiếp theo
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep3);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 3)');

        // Bước 6: Chọn gói tin hợp lệ
        
        // Cuộn lên 600px trước khi click
        await driver.sleep(3000);
        
        await scrollToElementAndClick(driver, TEST_LOCATORS.luxuryPackage);
        writeLog('✅ Đã chọn gói Luxury');

        // Nhấn Gửi duyệt
        await scrollToElementAndClick(driver, TEST_LOCATORS.submitButton);
        writeLog('✅ Đã nhấn Gửi để duyệt');

         let toast = await driver.wait(
            until.elementLocated(By.xpath("//div[contains(@class,'opacity-90')]")),
            5000
        );

        let actual = (await toast.getText()).trim();
        let expected = "Bài đăng đã được gửi và đang chờ duyệt";

        //in ra log
        writeLog(`📌 Actual (thực tế): ${actual}`);
        writeLog(`📌 Expected (mong đợi): ${expected}`);

        //so sánh
        if (!actual.includes(expected)) {
            throw new Error(`Sai message. Actual: "${actual}"`);
        }

        // ===== PASS =====
        writeResult(tc.id, tc.name, "PASSED");
        return true;

    } catch (error) {
        writeLog(`❌ Lỗi: ${error.message}`);
        writeResult(tc.id, tc.name, "FAILED");
        return false;
    }
}

// TB02 - Tạo bài đăng Pin hợp lệ
async function testCreateValidBatteryPost(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Điều hướng đến trang chủ sau khi đăng nhập
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 1: Chọn chức năng Đăng tin và lưu số credit ban đầu
        const initialCredit = await getCreditAmount(driver);
        writeLog(`💰 Credit ban đầu: ${initialCredit}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
        writeLog('✅ Đã click Đăng tin');
        
        // Bước 2: Chọn loại sản phẩm "Pin"
        await scrollToElementAndClick(driver, TEST_LOCATORS.productTypeBattery);
        writeLog('✅ Đã chọn loại sản phẩm: Pin');

        // Bước 3: Nhập đầy đủ thông tin hợp lệ
        // Tiêu đề
        await clearInput(driver, TEST_LOCATORS.titleInput);
        (await scrollToElement(driver, TEST_LOCATORS.titleInput)).sendKeys(data.title);
        await driver.sleep(3000);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        // Mô tả
        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).sendKeys(data.description);
        await driver.sleep(3000);
        writeLog('✅ Đã nhập mô tả');

        // Giá
        await clearInput(driver, TEST_LOCATORS.priceInput);
        (await scrollToElement(driver, TEST_LOCATORS.priceInput)).sendKeys(data.price);
        await driver.sleep(3000);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        // Địa điểm
        await clearInput(driver, TEST_LOCATORS.locationInput);
        (await scrollToElement(driver, TEST_LOCATORS.locationInput)).sendKeys(data.location);
        await driver.sleep(3000);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        // Ấn Tiếp theo
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep1);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');
        await driver.sleep(3000);
        // Cuộn lên 600px trước khi click
        await driver.sleep(3000);
        
        // Bước 4: Nhập thông số kỹ thuật
        // Thương hiệu
        await clearInput(driver, TEST_LOCATORS.brandInput);
        (await scrollToElement(driver, TEST_LOCATORS.brandInput)).sendKeys(data.brand);
        await driver.sleep(3000);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        // Model
        await clearInput(driver, TEST_LOCATORS.modelInput);
        (await scrollToElement(driver, TEST_LOCATORS.modelInput)).sendKeys(data.model);
        await driver.sleep(3000);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        // Dung lượng pin hiện tại
        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        (await scrollToElement(driver, TEST_LOCATORS.batteryCapacityInput)).sendKeys(data.batteryCapacity);
        await driver.sleep(3000);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);
        // Số lần sạc
        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        (await scrollToElement(driver, TEST_LOCATORS.chargeCountInput)).sendKeys(data.chargeCount);
        await driver.sleep(3000);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);
        // Năm sản xuất
        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        (await scrollToElement(driver, TEST_LOCATORS.yearOfManufactureInput)).sendKeys(data.yearOfManufacture);
        await driver.sleep(3000);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        // Chọn tình trạng sản phẩm
        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionDropdown);
        await driver.sleep(3000); // Chờ dropdown xuất hiện
        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionOption(data.condition));
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        // Ấn Tiếp theo
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep2);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');
        await driver.sleep(3000);
        // Cuộn lên 600px trước khi click
        await driver.sleep(3000);
        
        // Bước 5: Tải lên ảnh hợp lệ
        await driver.wait(until.elementLocated(By.css('input[type="file"]')), 10000);
        await driver.sleep(3000);
        // Upload ảnh sản phẩm
        await uploadImage(driver, data.productImage, 'product');
        
        // Upload ảnh SOH/KM
        await uploadImage(driver, data.sohImage, 'soh');
        await driver.sleep(3000);
        writeLog('✅ Đã upload ảnh sản phẩm và ảnh SOH/KM');

        // Ấn Tiếp theo
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep3);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 3)');
        // Cuộn lên 600px trước khi click
        await driver.sleep(3000);
        

        // Bước 6: Chọn gói tin hợp lệ
        
        // Cuộn lên 600px trước khi click
        await driver.sleep(3000);
        
        await scrollToElementAndClick(driver, TEST_LOCATORS.luxuryPackage);
        writeLog('✅ Đã chọn gói Luxury');

        // Nhấn Gửi duyệt
        await scrollToElementAndClick(driver, TEST_LOCATORS.submitButton);
        writeLog('✅ Đã nhấn Gửi để duyệt');

         let toast = await driver.wait(
            until.elementLocated(By.xpath("//div[contains(@class,'opacity-90')]")),
            5000
        );

        let actual = (await toast.getText()).trim();
        let expected = "Bài đăng đã được gửi và đang chờ duyệt";

        //in ra log
        writeLog(`📌 Actual (thực tế): ${actual}`);
        writeLog(`📌 Expected (mong đợi): ${expected}`);

        //so sánh
        if (!actual.includes(expected)) {
            throw new Error(`Sai message. Actual: "${actual}"`);
        }

        // ===== PASS =====
        writeResult(tc.id, tc.name, "PASSED");
        return true;

    } catch (error) {
        writeLog(`❌ Lỗi: ${error.message}`);
        writeResult(tc.id, tc.name, "FAILED");
        return false;
    }
}

// TB03 - Tạo bài khi nhập các trường bắt buộc
async function testCreateWithOnlyRequiredFields(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Điều hướng đến trang chủ sau khi đăng nhập
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 1: Chọn chức năng Đăng tin và lưu số credit ban đầu
        const initialCredit = await getCreditAmount(driver);
        writeLog(`💰 Credit ban đầu: ${initialCredit}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
        writeLog('✅ Đã click Đăng tin');
        await driver.sleep(3000);

        // Bước 2: Chọn loại sản phẩm "Xe điện"
        await scrollToElementAndClick(driver, TEST_LOCATORS.productTypeElectricCar);
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 3: Nhập các trường bắt buộc
        // Tiêu đề
        await clearInput(driver, TEST_LOCATORS.titleInput);
        (await scrollToElement(driver, TEST_LOCATORS.titleInput)).sendKeys(data.title);
        await driver.sleep(3000);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        // Mô tả 
        if (data.description) {
            await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
            (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).sendKeys(data.description);
            await driver.sleep(3000);
            writeLog('✅ Đã nhập mô tả');
        }

        // Giá
        await clearInput(driver, TEST_LOCATORS.priceInput);
        (await scrollToElement(driver, TEST_LOCATORS.priceInput)).sendKeys(data.price);
        await driver.sleep(3000);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        // Địa điểm
        await clearInput(driver, TEST_LOCATORS.locationInput);
        (await scrollToElement(driver, TEST_LOCATORS.locationInput)).sendKeys(data.location);
        await driver.sleep(3000);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        // Ấn Tiếp theo
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep1);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');
        await driver.sleep(3000);

        // Cuộn lên 600px trước khi click
        await driver.sleep(3000);

        // Bước 4: Nhập các trường bắt buộc trong bước 2
        // Thương hiệu
        await clearInput(driver, TEST_LOCATORS.brandInput);
        (await scrollToElement(driver, TEST_LOCATORS.brandInput)).sendKeys(data.brand);
        await driver.sleep(3000);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        // Model
        await clearInput(driver, TEST_LOCATORS.modelInput);
        (await scrollToElement(driver, TEST_LOCATORS.modelInput)).sendKeys(data.model);
        await driver.sleep(3000);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        // Dung lượng pin hiện tại
        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        (await scrollToElement(driver, TEST_LOCATORS.batteryCapacityInput)).sendKeys(data.batteryCapacity);
        await driver.sleep(3000);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

        // Năm sản xuất
        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        (await scrollToElement(driver, TEST_LOCATORS.yearOfManufactureInput)).sendKeys(data.yearOfManufacture);
        await driver.sleep(3000);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        // Chọn tình trạng sản phẩm
        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionDropdown);
        await driver.sleep(3000);
        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionOption(data.condition));
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        // Số km đã đi
        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        (await scrollToElement(driver, TEST_LOCATORS.kilometersInput)).sendKeys(data.kilometers);
        await driver.sleep(3000);
        writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

        // Ấn Tiếp theo
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep2);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');
        await driver.sleep(3000);

        // Bước 5: Tải lên ảnh hợp lệ
        await driver.wait(until.elementLocated(By.css('input[type="file"]')), 10000);
        
        // Upload ảnh sản phẩm
        await uploadImage(driver, data.productImage, 'product');
        
        // Upload ảnh SOH/KM
        await uploadImage(driver, data.sohImage, 'soh');
        
        writeLog('✅ Đã upload ảnh sản phẩm và ảnh SOH/KM');

        // Ấn Tiếp theo
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep3);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 3)');
        await driver.sleep(3000);

        // Bước 6: Chọn gói tin
        await driver.sleep(3000);
        await scrollToElementAndClick(driver, TEST_LOCATORS.luxuryPackage);
        writeLog('✅ Đã chọn gói Luxury');
        await driver.sleep(3000); 
         // Nhấn Gửi duyệt
        await scrollToElementAndClick(driver, TEST_LOCATORS.submitButton);
        writeLog('✅ Đã nhấn Gửi để duyệt');

         let toast = await driver.wait(
            until.elementLocated(By.xpath("//div[contains(@class,'opacity-90')]")),
            5000
        );

        let actual = (await toast.getText()).trim();
        let expected = "Bài đăng đã được gửi và đang chờ duyệt";

        //in ra log
        writeLog(`📌 Actual (thực tế): ${actual}`);
        writeLog(`📌 Expected (mong đợi): ${expected}`);

        //so sánh
        if (!actual.includes(expected)) {
            throw new Error(`Sai message. Actual: "${actual}"`);
        }

        // ===== PASS =====
        writeResult(tc.id, tc.name, "PASSED");
        return true;

    } catch (error) {
        writeLog(`❌ Lỗi: ${error.message}`);
        writeResult(tc.id, tc.name, "FAILED");
        return false;
    }
}

// TB04 - Không chọn Loại sản phẩm
async function testCreateWithoutProductType(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Điều hướng đến trang chủ sau khi đăng nhập
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 1: Chọn chức năng Đăng tin
        await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
        writeLog('✅ Đã click Đăng tin');

        // Bước 2: Bỏ qua chọn loại sản phẩm
        writeLog('⏭️  Bỏ qua bước chọn loại sản phẩm');

        // Bước 3: Nhập thông tin cơ bản

        // Tiêu đề
        await clearInput(driver, TEST_LOCATORS.titleInput);
        (await scrollToElement(driver, TEST_LOCATORS.titleInput)).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        // Mô tả
        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        // Giá
        await clearInput(driver, TEST_LOCATORS.priceInput);
        (await scrollToElement(driver, TEST_LOCATORS.priceInput)).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        // Địa điểm
        await clearInput(driver, TEST_LOCATORS.locationInput);
        (await scrollToElement(driver, TEST_LOCATORS.locationInput)).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        // Bước 4: Click button Tiếp theo
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep1);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // ===== Bước 5: Kiểm tra toast =====
        const toast = await driver.wait(
            until.elementLocated(
                By.xpath("//div[contains(@class,'grid') and contains(@class,'gap-1')]")
            ),
            5000
        );

        // Đợi toast có text
        await driver.wait(async () => {
            const text = await toast.getText();
            return text && text.trim().length > 0;
        }, 5000);

        // =====normalize =====
        const normalizeText = (text) => text.replace(/\s+/g, ' ').trim();


        // ===== Lấy text =====
        const actual = await toast.getText();
        const actualNorm = normalizeText(actual);

        const expected = "Thiếu thông tin Vui lòng chọn loại sản phẩm";
        const expectedNorm = normalizeText(expected);

        // Log
        writeLog(`📌 Actual normalized: "${actualNorm}"`);
        writeLog(`📌 Expected: "${expectedNorm}"`);

        // So sánh
        if (!actualNorm.includes(expectedNorm)) {
            throw new Error(`Sai message. Actual: "${actual}"`);
        }

        // ===== PASS =====
        writeResult(tc.id, tc.name, "PASSED");
        return true;

    } catch (error) {
        writeLog(`❌ Lỗi: ${error.message}`);
        writeResult(tc.id, tc.name, "FAILED");
        return false;
    }
}
// TB05 - Để trống Tiêu đề
async function testCreateWithEmptyTitle(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Điều hướng đến trang chủ
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 1: Click Đăng tin
        await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
        writeLog('✅ Đã click Đăng tin');

        // Bước 2: Chọn loại sản phẩm
        await scrollToElementAndClick(driver, TEST_LOCATORS.productTypeElectricCar);
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 3: Nhập dữ liệu (tiêu đề để trống)

        // Tiêu đề (trống)
        await clearInput(driver, TEST_LOCATORS.titleInput);
        writeLog('✅ Tiêu đề để trống');

        // Mô tả
        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        // Giá
        await clearInput(driver, TEST_LOCATORS.priceInput);
        (await scrollToElement(driver, TEST_LOCATORS.priceInput)).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        // Địa điểm
        await clearInput(driver, TEST_LOCATORS.locationInput);
        (await scrollToElement(driver, TEST_LOCATORS.locationInput)).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        // Bước 4: Nhấn Tiếp theo
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep1);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // ===== Bước 5: Kiểm tra toast =====
        const toast = await driver.wait(
            until.elementLocated(
                By.xpath("//div[contains(@class,'grid') and contains(@class,'gap-1')]")
            ),
            5000
        );

        // Đợi có text
        await driver.wait(async () => {
            const text = await toast.getText();
            return text && text.trim().length > 0;
        }, 5000);

        // ===== Normalize =====
        const normalizeText = (text) => text.replace(/\s+/g, ' ').trim();

        // ===== Lấy text =====
        const actual = await toast.getText();
        const actualNorm = normalizeText(actual);

        const expected = "Thiếu thông tin Tiêu đề phải có ít nhất 10 ký tự";
        const expectedNorm = normalizeText(expected);

        // Log
        writeLog(`📌 Actual normalized: "${actualNorm}"`);
        writeLog(`📌 Expected: "${expectedNorm}"`);

        // So sánh
        if (!actualNorm.includes(expectedNorm)) {
            throw new Error(`Sai message. Actual: "${actual}"`);
        } 
         // ===== PASS =====
        writeResult(tc.id, tc.name, "PASSED");
        return true;

    } catch (error) {
        writeLog(`❌ Lỗi: ${error.message}`);
        writeResult(tc.id, tc.name, "FAILED");
        return false;
    }

}

// TB06 - Để trống Mô tả chi tiết
async function testCreateWithEmptyDescription(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Điều hướng đến trang chủ sau khi đăng nhập
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 1: Chọn chức năng Đăng tin
        await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
        writeLog('✅ Đã click Đăng tin');

        // Bước 2: Chọn loại sản phẩm "Xe điện"
        await scrollToElementAndClick(driver, TEST_LOCATORS.productTypeElectricCar);
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 3: Nhập tiêu đề, để trống mô tả, nhập các trường khác
        // Tiêu đề
        await clearInput(driver, TEST_LOCATORS.titleInput);
        (await scrollToElement(driver, TEST_LOCATORS.titleInput)).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        // Mô tả - ĐỂ TRỐNG
        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        writeLog('✅ Mô tả để trống');

        // Giá
        await clearInput(driver, TEST_LOCATORS.priceInput);
        (await scrollToElement(driver, TEST_LOCATORS.priceInput)).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        // Địa điểm
        await clearInput(driver, TEST_LOCATORS.locationInput);
        (await scrollToElement(driver, TEST_LOCATORS.locationInput)).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        // Bước 4: Click button Tiếp theo
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep1);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

    // ===== Bước 5: Kiểm tra toast =====
        const toast = await driver.wait(
            until.elementLocated(
                By.xpath("//div[contains(@class,'grid') and contains(@class,'gap-1')]")
            ),
            5000
        );

        // Đợi có text
        await driver.wait(async () => {
            const text = await toast.getText();
            return text && text.trim().length > 0;
        }, 5000);

        // ===== Normalize =====
        const normalizeText = (text) => text.replace(/\s+/g, ' ').trim();

        // ===== Lấy text =====
        const actual = await toast.getText();
        const actualNorm = normalizeText(actual);

        const expected = "Thiếu thông tin Mô tả phải có ít nhất 50 ký tự";
        const expectedNorm = normalizeText(expected);

        // Log
        writeLog(`📌 Actual normalized: "${actualNorm}"`);
        writeLog(`📌 Expected: "${expectedNorm}"`);

        // So sánh
        if (!actualNorm.includes(expectedNorm)) {
            throw new Error(`Sai message. Actual: "${actual}"`);
        } 
         // ===== PASS =====
        writeResult(tc.id, tc.name, "PASSED");
        return true;

    } catch (error) {
        writeLog(`❌ Lỗi: ${error.message}`);
        writeResult(tc.id, tc.name, "FAILED");
        return false;
    }
}

// TB07 - Mô tả chi tiết không hợp lệ
async function testCreateWithInvalidDescription(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Điều hướng đến trang chủ sau khi đăng nhập
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 1: Chọn chức năng Đăng tin
        await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
        writeLog('✅ Đã click Đăng tin');

        // Bước 2: Chọn loại sản phẩm "Xe điện"
        await scrollToElementAndClick(driver, TEST_LOCATORS.productTypeElectricCar);
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 3: Nhập tiêu đề, mô tả không hợp lệ (< 50 ký tự), nhập các trường khác
        // Tiêu đề
        await clearInput(driver, TEST_LOCATORS.titleInput);
        (await scrollToElement(driver, TEST_LOCATORS.titleInput)).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        // Mô tả - KHÔNG HỢP LỆ (< 50 ký tự)
        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).sendKeys(data.description);
        writeLog(`✅ Đã nhập mô tả không hợp lệ: ${data.description} (${data.description.length} ký tự)`);

        // Giá
        await clearInput(driver, TEST_LOCATORS.priceInput);
        (await scrollToElement(driver, TEST_LOCATORS.priceInput)).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        // Địa điểm
        await clearInput(driver, TEST_LOCATORS.locationInput);
        (await scrollToElement(driver, TEST_LOCATORS.locationInput)).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        // Bước 4: Click button Tiếp theo
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep1);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // ===== Bước 5: Kiểm tra toast =====
        const toast = await driver.wait(
            until.elementLocated(
                By.xpath("//div[contains(@class,'grid') and contains(@class,'gap-1')]")
            ),
            5000
        );

        // Đợi có text
        await driver.wait(async () => {
            const text = await toast.getText();
            return text && text.trim().length > 0;
        }, 5000);

        // ===== Normalize =====
        const normalizeText = (text) => text.replace(/\s+/g, ' ').trim();

        // ===== Lấy text =====
        const actual = await toast.getText();
        const actualNorm = normalizeText(actual);

        const expected = "Thiếu thông tin Mô tả phải có ít nhất 50 ký tự";
        const expectedNorm = normalizeText(expected);

        // Log
        writeLog(`📌 Actual normalized: "${actualNorm}"`);
        writeLog(`📌 Expected: "${expectedNorm}"`);

        // So sánh
        if (!actualNorm.includes(expectedNorm)) {
            throw new Error(`Sai message. Actual: "${actual}"`);
        }

        // ===== PASS =====
        writeResult(tc.id, tc.name, "PASSED");
        return true;

    } catch (error) {
        writeLog(`❌ Lỗi trong test case ${id}: ${error.message}`);
        writeResult(id, name, 'FAILED', error.message);
        return false;
    }
}

// TB08 - Để trống Giá bán
async function testCreateWithEmptyPrice(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Điều hướng đến trang chủ sau khi đăng nhập
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 1: Chọn chức năng Đăng tin
        await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
        writeLog('✅ Đã click Đăng tin');

        // Bước 2: Chọn loại sản phẩm "Xe điện"
        await scrollToElementAndClick(driver, TEST_LOCATORS.productTypeElectricCar);
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 3: Nhập tiêu đề, mô tả, để trống giá, nhập các trường khác
        // Tiêu đề
        await clearInput(driver, TEST_LOCATORS.titleInput);
        (await scrollToElement(driver, TEST_LOCATORS.titleInput)).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        // Mô tả
        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        // Giá - ĐỂ TRỐNG
        await clearInput(driver, TEST_LOCATORS.priceInput);
        writeLog('✅ Giá để trống');

        // Địa điểm
        await clearInput(driver, TEST_LOCATORS.locationInput);
        (await scrollToElement(driver, TEST_LOCATORS.locationInput)).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        // Bước 4: Click button Tiếp theo
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep1);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // ===== Bước 5: Kiểm tra toast =====
        const toast = await driver.wait(
            until.elementLocated(
                By.xpath("//div[contains(@class,'grid') and contains(@class,'gap-1')]")
            ),
            5000
        );

        // Đợi có text
        await driver.wait(async () => {
            const text = await toast.getText();
            return text && text.trim().length > 0;
        }, 5000);

        // ===== Normalize =====
        const normalizeText = (text) => text.replace(/\s+/g, ' ').trim();

        // ===== Lấy text =====
        const actual = await toast.getText();
        const actualNorm = normalizeText(actual);

        const expected = "Thiếu thông tin Vui lòng nhập giá hợp lệ (lớn hơn 0)";
        const expectedNorm = normalizeText(expected);

        // Log
        writeLog(`📌 Actual normalized: "${actualNorm}"`);
        writeLog(`📌 Expected: "${expectedNorm}"`);

        // So sánh
        if (!actualNorm.includes(expectedNorm)) {
            throw new Error(`Sai message. Actual: "${actual}"`);
        }

        // ===== PASS =====
        writeResult(tc.id, tc.name, "PASSED");
        return true;

    } catch (error) {
        writeLog(`❌ Lỗi trong test case ${id}: ${error.message}`);
        writeResult(id, name, 'FAILED', error.message);
        return false;
    }
}

// TB09 - Giá bán không hợp lệ
async function testCreateWithInvalidPrice(driver, tc) {
    const { id, name, data } = tc;
    
    // Nếu có variations, test từng variation
    if (tc.variations && tc.variations.length > 0) {
        writeLog(`\n🧪 Chạy test case: ${id} - ${name} (${tc.variations.length} variations)`);
        let allPassed = true;

        for (let i = 0; i < tc.variations.length; i++) {
            const variation = tc.variations[i];
            const varData = {
                ...data,
                ...variation
            };

            writeLog(`\n  --- Variation ${i + 1}: price="${varData.price}" ---`);

            try {
                // Điều hướng đến trang chủ sau khi đăng nhập
                await driver.get('http://localhost:3000/');
                writeLog('  ✅ Đã mở trang chủ');

                // Bước 1: Chọn chức năng Đăng tin
                await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
                writeLog('  ✅ Đã click Đăng tin');

                // Bước 2: Chọn loại sản phẩm "Xe điện"
                await scrollToElementAndClick(driver, TEST_LOCATORS.productTypeElectricCar);
                writeLog('  ✅ Đã chọn loại sản phẩm: Xe điện');

                // Bước 3: Nhập tiêu đề, mô tả, giá không hợp lệ, nhập các trường khác
                // Tiêu đề
                await clearInput(driver, TEST_LOCATORS.titleInput);
                (await scrollToElement(driver, TEST_LOCATORS.titleInput)).sendKeys(varData.title);
                writeLog(`  ✅ Đã nhập tiêu đề`);

                // Mô tả
                await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
                (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).sendKeys(varData.description);
                writeLog('  ✅ Đã nhập mô tả');

                // Giá - KHÔNG HỢP LỆ
                await clearInput(driver, TEST_LOCATORS.priceInput);
                (await scrollToElement(driver, TEST_LOCATORS.priceInput)).sendKeys(varData.price);
                writeLog(`  ✅ Đã nhập giá: ${varData.price}`);

                // Địa điểm
                await clearInput(driver, TEST_LOCATORS.locationInput);
                (await scrollToElement(driver, TEST_LOCATORS.locationInput)).sendKeys(varData.location);
                writeLog(`  ✅ Đã nhập địa điểm`);

                // Bước 4: Click button Tiếp theo
                await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep1);
                writeLog('  ✅ Đã nhấn Tiếp theo (Bước 1)');

                // Bước 5: Kiểm tra kết quả - mong đợi lỗi giá
                // Chờ toast xuất hiện
                const toast = await driver.wait(
                    until.elementLocated(
                        By.xpath("//div[contains(@class,'grid') and contains(@class,'gap-1')]")
                    ),
                    5000
                );

                // Đợi toast có text
                await driver.wait(async () => {
                    const text = await toast.getText();
                    return text && text.trim().length > 0;
                }, 5000);

                // =====normalize =====
                const normalizeText = (text) => text.replace(/\s+/g, ' ').trim();


                // ===== Lấy text =====
                const actual = await toast.getText();
                const actualNorm = normalizeText(actual);

                const expected = "Thiếu thông tin Vui lòng nhập giá hợp lệ (lớn hơn 0)";
                const expectedNorm = normalizeText(expected);

                // Log
                writeLog(`📌 Actual normalized: "${actualNorm}"`);
                writeLog(`📌 Expected: "${expectedNorm}"`);

                // So sánh
                if (!actualNorm.includes(expectedNorm)) {
                    throw new Error(`Sai message. Actual: "${actual}"`);
                }

                writeLog(`  ✅ Variation ${i + 1} PASSED - Lỗi: ${actualNorm}`);

                await driver.sleep(3000);

            } catch (error) {
                writeLog(`  ❌ Variation ${i + 1} FAILED - Lỗi: ${error.message}`);
                allPassed = false;
            }
        }

        if (allPassed) {
            writeLog(`✅ Test case ${id} PASSED (tất cả variations)`);
            writeResult(id, name, 'PASSED');
            return true;
        } else {
            writeLog(`❌ Test case ${id} FAILED (một số variations thất bại)`);
            writeResult(id, name, 'FAILED');
            return false;
        }
    } else {
        // Không có variations, test bình thường
        writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

        try {
            // Điều hướng đến trang chủ sau khi đăng nhập
            await driver.get('http://localhost:3000/');
            writeLog('✅ Đã mở trang chủ');

            // Bước 1: Chọn chức năng Đăng tin
            await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
            writeLog('✅ Đã click Đăng tin');

            // Bước 2: Chọn loại sản phẩm "Xe điện"
            await scrollToElementAndClick(driver, TEST_LOCATORS.productTypeElectricCar);
            writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

            // Bước 3: Nhập tiêu đề, mô tả, giá không hợp lệ, nhập các trường khác
            // Tiêu đề
            await clearInput(driver, TEST_LOCATORS.titleInput);
            (await scrollToElement(driver, TEST_LOCATORS.titleInput)).sendKeys(data.title);
            writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

            // Mô tả
            await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
            (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).sendKeys(data.description);
            writeLog('✅ Đã nhập mô tả');

            // Giá - KHÔNG HỢP LỆ (0, âm, hoặc text)
            await clearInput(driver, TEST_LOCATORS.priceInput);
            (await scrollToElement(driver, TEST_LOCATORS.priceInput)).sendKeys(data.price);
            writeLog(`✅ Đã nhập giá không hợp lệ: ${data.price}`);

            // Địa điểm
            await clearInput(driver, TEST_LOCATORS.locationInput);
            (await scrollToElement(driver, TEST_LOCATORS.locationInput)).sendKeys(data.location);
            writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

            // Bước 4: Click button Tiếp theo
            await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep1);
            writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

            // Bước 5: Kiểm tra kết quả - mong đợi lỗi giá
            try {
                // Chờ thông báo lỗi xuất hiện
                const errorText = await driver.findElement(TEST_LOCATORS.priceError).getText();
                writeLog(`✅ Thông báo lỗi xuất hiện: ${errorText}`);

                // PASS - Thông báo lỗi đã xuất hiện
                writeLog('✅ Test case PASSED');
                writeResult(id, name, 'PASSED');
                return true;

            } catch (error) {
                // FAIL - Không tìm thấy thông báo lỗi
                writeLog('❌ Test case FAILED - Không tìm thấy thông báo lỗi giá');
                writeResult(id, name, 'FAILED', 'No error message found');
                return false;
            }

        } catch (error) {
            writeLog(`❌ Lỗi trong test case ${id}: ${error.message}`);
            writeResult(id, name, 'FAILED', error.message);
            return false;
        }
    }
}

// TB10 - Để trống Địa điểm
async function testCreateWithEmptyLocation(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Điều hướng đến trang chủ sau khi đăng nhập
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 1: Chọn chức năng Đăng tin
        await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
        writeLog('✅ Đã click Đăng tin');

        // Bước 2: Chọn loại sản phẩm "Xe điện"
        await scrollToElementAndClick(driver, TEST_LOCATORS.productTypeElectricCar);
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 3: Nhập tiêu đề, mô tả, giá, để trống địa điểm
        // Tiêu đề
        await clearInput(driver, TEST_LOCATORS.titleInput);
        (await scrollToElement(driver, TEST_LOCATORS.titleInput)).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        // Mô tả
        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        // Giá
        await clearInput(driver, TEST_LOCATORS.priceInput);
        (await scrollToElement(driver, TEST_LOCATORS.priceInput)).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        // Địa điểm - ĐỂ TRỐNG
        await clearInput(driver, TEST_LOCATORS.locationInput);
        writeLog('✅ Địa điểm để trống');

        // Bước 4: Click button Tiếp theo
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep1);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // Bước 5: Kiểm tra kết quả - mong đợi lỗi địa điểm
        // Chờ toast xuất hiện
        const toast = await driver.wait(
            until.elementLocated(
                By.xpath("//div[contains(@class,'grid') and contains(@class,'gap-1')]")
            ),
            5000
        );

        // Đợi toast có text
        await driver.wait(async () => {
            const text = await toast.getText();
            return text && text.trim().length > 0;
        }, 5000);

        // =====normalize =====
        const normalizeText = (text) => text.replace(/\s+/g, ' ').trim();


        // ===== Lấy text =====
        const actual = await toast.getText();
        const actualNorm = normalizeText(actual);

        const expected = "Thiếu thông tin Vui lòng nhập địa điểm";
        const expectedNorm = normalizeText(expected);

        // Log
        writeLog(`📌 Actual normalized: "${actualNorm}"`);
        writeLog(`📌 Expected: "${expectedNorm}"`);

        // So sánh
        if (!actualNorm.includes(expectedNorm)) {
            throw new Error(`Sai message. Actual: "${actual}"`);
        }

        // ===== PASS =====
        writeLog('✅ Test case PASSED');
        writeResult(id, name, 'PASSED');
        return true;

    } catch (error) {
        writeLog(`❌ Lỗi: ${error.message}`);
        writeResult(id, name, 'FAILED');
        return false;
    }
}

// TB11 - Để trống Thương hiệu
async function testCreateWithEmptyBrand(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Điều hướng đến trang chủ sau khi đăng nhập
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 1: Chọn chức năng Đăng tin
        await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
        writeLog('✅ Đã click Đăng tin');

        // Bước 2: Chọn loại sản phẩm "Xe điện"
        await scrollToElementAndClick(driver, TEST_LOCATORS.productTypeElectricCar);
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 3A: Nhập thông tin cơ bản
        // Tiêu đề
        await clearInput(driver, TEST_LOCATORS.titleInput);
        (await scrollToElement(driver, TEST_LOCATORS.titleInput)).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        // Mô tả
        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        // Giá
        await clearInput(driver, TEST_LOCATORS.priceInput);
        (await scrollToElement(driver, TEST_LOCATORS.priceInput)).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        // Địa điểm
        await clearInput(driver, TEST_LOCATORS.locationInput);
        (await scrollToElement(driver, TEST_LOCATORS.locationInput)).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        // Ấn Tiếp theo
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep1);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');
        // Cuộn lên 600px trước khi click
        await driver.sleep(3000);

        // Bước 3B: Nhập thông số kỹ thuật
        // Thương hiệu - ĐỂ TRỐNG
        await clearInput(driver, TEST_LOCATORS.brandInput);
        writeLog('✅ Thương hiệu để trống');

        // Model
        await clearInput(driver, TEST_LOCATORS.modelInput);
        (await scrollToElement(driver, TEST_LOCATORS.modelInput)).sendKeys(data.model);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        // Dung lượng pin
        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        (await scrollToElement(driver, TEST_LOCATORS.batteryCapacityInput)).sendKeys(data.batteryCapacity);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

        // SOH
        await clearInput(driver, TEST_LOCATORS.sohInput);
        (await scrollToElement(driver, TEST_LOCATORS.sohInput)).sendKeys(data.soh);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        // Số lần sạc
        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        (await scrollToElement(driver, TEST_LOCATORS.chargeCountInput)).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        // Năm sản xuất
        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        (await scrollToElement(driver, TEST_LOCATORS.yearOfManufactureInput)).sendKeys(data.yearOfManufacture);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        // Chọn tình trạng sản phẩm
        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionDropdown);
        await driver.sleep(3000);
        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionOption(data.condition));
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        // Số km đã đi
        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        (await scrollToElement(driver, TEST_LOCATORS.kilometersInput)).sendKeys(data.kilometers);
        writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

        // Bước 4: Click button Tiếp theo
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep2);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        // Bước 5: Kiểm tra kết quả - mong đợi lỗi thương hiệu
        // Chờ toast xuất hiện
        const toast = await driver.wait(
            until.elementLocated(
                By.xpath("//div[contains(@class,'grid') and contains(@class,'gap-1')]")
            ),
            5000
        );

        // Đợi toast có text
        await driver.wait(async () => {
            const text = await toast.getText();
            return text && text.trim().length > 0;
        }, 5000);

        // =====normalize =====
        const normalizeText = (text) => text.replace(/\s+/g, ' ').trim();


        // ===== Lấy text =====
        const actual = await toast.getText();
        const actualNorm = normalizeText(actual);

        const expected = "Thiếu thông tin Vui lòng nhập thương hiệu";
        const expectedNorm = normalizeText(expected);

        // Log
        writeLog(`📌 Actual normalized: "${actualNorm}"`);
        writeLog(`📌 Expected: "${expectedNorm}"`);

        // So sánh
        if (!actualNorm.includes(expectedNorm)) {
            throw new Error(`Sai message. Actual: "${actual}"`);
        }

        // ===== PASS =====
        writeLog('✅ Test case PASSED');
        writeResult(id, name, 'PASSED');
        return true;

    } catch (error) {
        writeLog(`❌ Lỗi: ${error.message}`);
        writeResult(id, name, 'FAILED');
        return false;
    }
}

// TB12 - Để trống Model
async function testCreateWithEmptyModel(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Điều hướng đến trang chủ sau khi đăng nhập
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 1: Chọn chức năng Đăng tin
        await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
        writeLog('✅ Đã click Đăng tin');

        // Bước 2: Chọn loại sản phẩm "Xe điện"
        await scrollToElementAndClick(driver, TEST_LOCATORS.productTypeElectricCar);
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 3: Nhập thông tin cơ bản
        // Tiêu đề
        await clearInput(driver, TEST_LOCATORS.titleInput);
        (await scrollToElement(driver, TEST_LOCATORS.titleInput)).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);
        await driver.sleep(3000);
        // Mô tả
        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');
        await driver.sleep(3000);
        // Giá
        await clearInput(driver, TEST_LOCATORS.priceInput);
        (await scrollToElement(driver, TEST_LOCATORS.priceInput)).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);
        await driver.sleep(3000);
        // Địa điểm
        await clearInput(driver, TEST_LOCATORS.locationInput);
        (await scrollToElement(driver, TEST_LOCATORS.locationInput)).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        // Ấn Tiếp theo
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep1);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // Bước 4: Nhập thông số kỹ thuật
        // Cuộn lên 600px trước khi click
        await driver.sleep(3000);
        // Thương hiệu
        await clearInput(driver, TEST_LOCATORS.brandInput);
        (await scrollToElement(driver, TEST_LOCATORS.brandInput)).sendKeys(data.brand);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        // Model - ĐỂ TRỐNG
        await clearInput(driver, TEST_LOCATORS.modelInput);
        writeLog('✅ Model để trống');

        // Dung lượng pin
        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        (await scrollToElement(driver, TEST_LOCATORS.batteryCapacityInput)).sendKeys(data.batteryCapacity);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

        // SOH
        await clearInput(driver, TEST_LOCATORS.sohInput);
        (await scrollToElement(driver, TEST_LOCATORS.sohInput)).sendKeys(data.soh);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        // Số lần sạc
        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        (await scrollToElement(driver, TEST_LOCATORS.chargeCountInput)).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        // Năm sản xuất
        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        (await scrollToElement(driver, TEST_LOCATORS.yearOfManufactureInput)).sendKeys(data.yearOfManufacture);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        // Chọn tình trạng sản phẩm
        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionDropdown);
        await driver.sleep(3000);
        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionOption(data.condition));
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        // Số km đã đi
        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        (await scrollToElement(driver, TEST_LOCATORS.kilometersInput)).sendKeys(data.kilometers);
        writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

        await driver.sleep(3000);
        // Ấn Tiếp theo
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep2);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        // Bước 5: Kiểm tra kết quả - mong đợi lỗi model
        // Chờ toast xuất hiện
        const toast = await driver.wait(
            until.elementLocated(
                By.xpath("//div[contains(@class,'grid') and contains(@class,'gap-1')]")
            ),
            5000
        );

        // Đợi toast có text
        await driver.wait(async () => {
            const text = await toast.getText();
            return text && text.trim().length > 0;
        }, 5000);

        // =====normalize =====
        const normalizeText = (text) => text.replace(/\s+/g, ' ').trim();


        // ===== Lấy text =====
        const actual = await toast.getText();
        const actualNorm = normalizeText(actual);

        const expected = "Thiếu thông tin Vui lòng nhập model";
        const expectedNorm = normalizeText(expected);

        // Log
        writeLog(`📌 Actual normalized: "${actualNorm}"`);
        writeLog(`📌 Expected: "${expectedNorm}"`);

        // So sánh
        if (!actualNorm.includes(expectedNorm)) {
            throw new Error(`Sai message. Actual: "${actual}"`);
        }

        // ===== PASS =====
        writeLog('✅ Test case PASSED');
        writeResult(id, name, 'PASSED');
        return true;

    } catch (error) {
        writeLog(`❌ Lỗi: ${error.message}`);
        writeResult(id, name, 'FAILED');
        return false;
    }
}

// TB13 - Để trống Dung lượng pin
async function testCreateWithEmptyBatteryCapacity(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Điều hướng đến trang chủ sau khi đăng nhập
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 1: Chọn chức năng Đăng tin
        await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
        writeLog('✅ Đã click Đăng tin');

        // Bước 2: Chọn loại sản phẩm "Xe điện"
        await scrollToElementAndClick(driver, TEST_LOCATORS.productTypeElectricCar);
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 3: Nhập thông tin cơ bản
        // Tiêu đề
        await clearInput(driver, TEST_LOCATORS.titleInput);
        (await scrollToElement(driver, TEST_LOCATORS.titleInput)).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        // Mô tả
        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        // Giá
        await clearInput(driver, TEST_LOCATORS.priceInput);
        (await scrollToElement(driver, TEST_LOCATORS.priceInput)).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        // Địa điểm
        await clearInput(driver, TEST_LOCATORS.locationInput);
        (await scrollToElement(driver, TEST_LOCATORS.locationInput)).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        // Ấn Tiếp theo
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep1);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');
        // Cuộn lên 600px trước khi click
        await driver.sleep(3000);
        
        // Bước 4: Nhập thông số kỹ thuật
        // Thương hiệu
        await clearInput(driver, TEST_LOCATORS.brandInput);
        (await scrollToElement(driver, TEST_LOCATORS.brandInput)).sendKeys(data.brand);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        // Model
        await clearInput(driver, TEST_LOCATORS.modelInput);
        (await scrollToElement(driver, TEST_LOCATORS.modelInput)).sendKeys(data.model);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        // Dung lượng pin - ĐỂ TRỐNG
        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        writeLog('✅ Dung lượng pin để trống');

        // SOH
        await clearInput(driver, TEST_LOCATORS.sohInput);
        (await scrollToElement(driver, TEST_LOCATORS.sohInput)).sendKeys(data.soh);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        // Số lần sạc
        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        (await scrollToElement(driver, TEST_LOCATORS.chargeCountInput)).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        // Năm sản xuất
        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        (await scrollToElement(driver, TEST_LOCATORS.yearOfManufactureInput)).sendKeys(data.yearOfManufacture);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        // Chọn tình trạng sản phẩm
        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionDropdown);
        await driver.sleep(3000);
        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionOption(data.condition));
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        // Số km đã đi
        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        (await scrollToElement(driver, TEST_LOCATORS.kilometersInput)).sendKeys(data.kilometers);
        writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

        // Ấn Tiếp theo
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep2);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        // Bước 5: Kiểm tra kết quả - mong đợi lỗi dung lượng pin
        // Chờ toast xuất hiện
        const toast = await driver.wait(
            until.elementLocated(
                By.xpath("//div[contains(@class,'grid') and contains(@class,'gap-1')]")
            ),
            5000
        );

        // Đợi toast có text
        await driver.wait(async () => {
            const text = await toast.getText();
            return text && text.trim().length > 0;
        }, 5000);

        // =====normalize =====
        const normalizeText = (text) => text.replace(/\s+/g, ' ').trim();


        // ===== Lấy text =====
        const actual = await toast.getText();
        const actualNorm = normalizeText(actual);

        const expected = "Thiếu thông tin Vui lòng nhập dung lượng pin hợp lệ (lớn hơn 0)";
        const expectedNorm = normalizeText(expected);

        // Log
        writeLog(`📌 Actual normalized: "${actualNorm}"`);
        writeLog(`📌 Expected: "${expectedNorm}"`);

        // So sánh
        if (!actualNorm.includes(expectedNorm)) {
            throw new Error(`Sai message. Actual: "${actual}"`);
        }

        // ===== PASS =====
        writeLog('✅ Test case PASSED');
        writeResult(id, name, 'PASSED');
        return true;

    } catch (error) {
        writeLog(`❌ Lỗi: ${error.message}`);
        writeResult(id, name, 'FAILED');
        return false;
    }
}

// TB14 - Dung lượng pin không hợp lệ
async function testCreateWithInvalidBatteryCapacity(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Điều hướng đến trang chủ sau khi đăng nhập
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 1: Chọn chức năng Đăng tin
        await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
        writeLog('✅ Đã click Đăng tin');

        // Bước 2: Chọn loại sản phẩm "Xe điện"
        await scrollToElementAndClick(driver, TEST_LOCATORS.productTypeElectricCar);
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 3: Nhập thông tin cơ bản
        // Tiêu đề
        await clearInput(driver, TEST_LOCATORS.titleInput);
        (await scrollToElement(driver, TEST_LOCATORS.titleInput)).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        // Mô tả
        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        // Giá
        await clearInput(driver, TEST_LOCATORS.priceInput);
        (await scrollToElement(driver, TEST_LOCATORS.priceInput)).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        // Địa điểm
        await clearInput(driver, TEST_LOCATORS.locationInput);
        (await scrollToElement(driver, TEST_LOCATORS.locationInput)).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        // Ấn Tiếp theo
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep1);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');
        // Cuộn lên 600px trước khi click
        await driver.sleep(3000);
        
        // Bước 4: Nhập thông số kỹ thuật
        // Thương hiệu
        await clearInput(driver, TEST_LOCATORS.brandInput);
        (await scrollToElement(driver, TEST_LOCATORS.brandInput)).sendKeys(data.brand);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        // Model
        await clearInput(driver, TEST_LOCATORS.modelInput);
        (await scrollToElement(driver, TEST_LOCATORS.modelInput)).sendKeys(data.model);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        // Dung lượng pin - KHÔNG HỢP LỆ (text)
        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        (await scrollToElement(driver, TEST_LOCATORS.batteryCapacityInput)).sendKeys(data.batteryCapacity);
        writeLog(`✅ Đã nhập dung lượng pin không hợp lệ: ${data.batteryCapacity}`);

        // SOH
        await clearInput(driver, TEST_LOCATORS.sohInput);
        (await scrollToElement(driver, TEST_LOCATORS.sohInput)).sendKeys(data.soh);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        // Số lần sạc
        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        (await scrollToElement(driver, TEST_LOCATORS.chargeCountInput)).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        // Năm sản xuất
        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        (await scrollToElement(driver, TEST_LOCATORS.yearOfManufactureInput)).sendKeys(data.yearOfManufacture);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        // Chọn tình trạng sản phẩm
        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionDropdown);
        await driver.sleep(3000);
        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionOption(data.condition));
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        // Số km đã đi
        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        (await scrollToElement(driver, TEST_LOCATORS.kilometersInput)).sendKeys(data.kilometers);
        writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

        // Ấn Tiếp theo
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep2);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        // ===== Bước 5: Kiểm tra toast =====
        const toast = await driver.wait(
            until.elementLocated(
                By.xpath("//div[contains(@class,'grid') and contains(@class,'gap-1')]")
            ),
            5000
        );

        // Đợi toast có text
        await driver.wait(async () => {
            const text = await toast.getText();
            return text && text.trim().length > 0;
        }, 5000);

        // =====normalize =====
        const normalizeText = (text) => text.replace(/\s+/g, ' ').trim();


        // ===== Lấy text =====
        const actual = await toast.getText();
        const actualNorm = normalizeText(actual);

        const expected = "Thiếu thông tin Vui lòng nhập dung lượng pin hợp lệ (lớn hơn 0)";
        const expectedNorm = normalizeText(expected);

        // Log
        writeLog(`📌 Actual normalized: "${actualNorm}"`);
        writeLog(`📌 Expected: "${expectedNorm}"`);

        // So sánh
        if (!actualNorm.includes(expectedNorm)) {
            throw new Error(`Sai message. Actual: "${actual}"`);
        }

        // ===== PASS =====
        writeResult(tc.id, tc.name, "PASSED");
        return true;
            return false;
        

    } catch (error) {
        writeLog(`❌ Lỗi trong test case ${id}: ${error.message}`);
        writeResult(id, name, 'FAILED', error.message);
        return false;
    }
}

// TB15 - Để trống Năm sản xuất
async function testCreateWithEmptyYearOfManufacture(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Điều hướng đến trang chủ sau khi đăng nhập
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 1: Chọn chức năng Đăng tin
        await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
        writeLog('✅ Đã click Đăng tin');

        // Bước 2: Chọn loại sản phẩm "Xe điện"
        await scrollToElementAndClick(driver, TEST_LOCATORS.productTypeElectricCar);
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 3: Nhập thông tin cơ bản
        await clearInput(driver, TEST_LOCATORS.titleInput);
        (await scrollToElement(driver, TEST_LOCATORS.titleInput)).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        await clearInput(driver, TEST_LOCATORS.priceInput);
        (await scrollToElement(driver, TEST_LOCATORS.priceInput)).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        await clearInput(driver, TEST_LOCATORS.locationInput);
        (await scrollToElement(driver, TEST_LOCATORS.locationInput)).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep1);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // Bước 4: Nhập thông số kỹ thuật
        await clearInput(driver, TEST_LOCATORS.brandInput);
        (await scrollToElement(driver, TEST_LOCATORS.brandInput)).sendKeys(data.brand);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        await clearInput(driver, TEST_LOCATORS.modelInput);
        (await scrollToElement(driver, TEST_LOCATORS.modelInput)).sendKeys(data.model);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        (await scrollToElement(driver, TEST_LOCATORS.batteryCapacityInput)).sendKeys(data.batteryCapacity);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

        await clearInput(driver, TEST_LOCATORS.sohInput);
        (await scrollToElement(driver, TEST_LOCATORS.sohInput)).sendKeys(data.soh);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        (await scrollToElement(driver, TEST_LOCATORS.chargeCountInput)).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        // Năm sản xuất - ĐỂ TRỐNG
        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        writeLog('✅ Năm sản xuất để trống');

        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionDropdown);
        await driver.sleep(3000);
        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionOption(data.condition));
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        (await scrollToElement(driver, TEST_LOCATORS.kilometersInput)).sendKeys(data.kilometers);
        writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep2);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        // ===== Bước 5: Kiểm tra toast =====
        const toast = await driver.wait(
            until.elementLocated(
                By.xpath("//div[contains(@class,'grid') and contains(@class,'gap-1')]")
            ),
            5000
        );

        // Đợi toast có text
        await driver.wait(async () => {
            const text = await toast.getText();
            return text && text.trim().length > 0;
        }, 5000);

        // =====normalize =====
        const normalizeText = (text) => text.replace(/\s+/g, ' ').trim();


        // ===== Lấy text =====
        const actual = await toast.getText();
        const actualNorm = normalizeText(actual);

        const expected = "Thiếu thông tin Vui lòng nhập năm sản xuất hợp lệ";
        const expectedNorm = normalizeText(expected);

        // Log
        writeLog(`📌 Actual normalized: "${actualNorm}"`);
        writeLog(`📌 Expected: "${expectedNorm}"`);

        // So sánh
        if (!actualNorm.includes(expectedNorm)) {
            throw new Error(`Sai message. Actual: "${actual}"`);
        }

        // ===== PASS =====
        writeResult(tc.id, tc.name, "PASSED");
        return true;

    } catch (error) {
        writeLog(`❌ Lỗi trong test case ${id}: ${error.message}`);
        writeResult(id, name, 'FAILED', error.message);
        return false;
    }
}

// TB16 - Năm sản xuất ngoài phạm vi
async function testCreateWithInvalidYearOfManufacture(driver, tc) {
    const { id, name, data, variations } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    // Nếu có variations, test mỗi variation
    if (variations && variations.length > 0) {
        let allPassed = true;

        for (const variation of variations) {
            writeLog(`\n  🔄 Test variation: ${variation.description}`);

            try {
                // Điều hướng đến trang chủ sau khi đăng nhập
                await driver.get('http://localhost:3000/');
                writeLog('  ✅ Đã mở trang chủ');

                // Bước 1: Chọn chức năng Đăng tin
                await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
                writeLog('  ✅ Đã click Đăng tin');

                // Bước 2: Chọn loại sản phẩm "Xe điện"
                await scrollToElementAndClick(driver, TEST_LOCATORS.productTypeElectricCar);
                writeLog('  ✅ Đã chọn loại sản phẩm: Xe điện');

                // Bước 3: Nhập thông tin cơ bản
                await clearInput(driver, TEST_LOCATORS.titleInput);
                (await scrollToElement(driver, TEST_LOCATORS.titleInput)).sendKeys(data.title);
                writeLog(`  ✅ Đã nhập tiêu đề: ${data.title}`);

                await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
                (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).sendKeys(data.description);
                writeLog('  ✅ Đã nhập mô tả');

                await clearInput(driver, TEST_LOCATORS.priceInput);
                (await scrollToElement(driver, TEST_LOCATORS.priceInput)).sendKeys(data.price);
                writeLog(`  ✅ Đã nhập giá: ${data.price}`);

                await clearInput(driver, TEST_LOCATORS.locationInput);
                (await scrollToElement(driver, TEST_LOCATORS.locationInput)).sendKeys(data.location);
                writeLog(`  ✅ Đã nhập địa điểm: ${data.location}`);

                await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep1);
                writeLog('  ✅ Đã nhấn Tiếp theo (Bước 1)');
                // Cuộn lên 600px trước khi click
                await driver.sleep(3000);
        
                // Bước 4: Nhập thông số kỹ thuật
                await clearInput(driver, TEST_LOCATORS.brandInput);
                (await scrollToElement(driver, TEST_LOCATORS.brandInput)).sendKeys(data.brand);
                writeLog(`  ✅ Đã nhập thương hiệu: ${data.brand}`);

                await clearInput(driver, TEST_LOCATORS.modelInput);
                (await scrollToElement(driver, TEST_LOCATORS.modelInput)).sendKeys(data.model);
                writeLog(`  ✅ Đã nhập model: ${data.model}`);

                await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
                (await scrollToElement(driver, TEST_LOCATORS.batteryCapacityInput)).sendKeys(data.batteryCapacity);
                writeLog(`  ✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

                await clearInput(driver, TEST_LOCATORS.sohInput);
                (await scrollToElement(driver, TEST_LOCATORS.sohInput)).sendKeys(data.soh);
                writeLog(`  ✅ Đã nhập SOH: ${data.soh}`);

                await clearInput(driver, TEST_LOCATORS.chargeCountInput);
                (await scrollToElement(driver, TEST_LOCATORS.chargeCountInput)).sendKeys(data.chargeCount);
                writeLog(`  ✅ Đã nhập số lần sạc: ${data.chargeCount}`);

                // Năm sản xuất - KHÔNG HỢP LỆ (từ variation)
                await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
                (await scrollToElement(driver, TEST_LOCATORS.yearOfManufactureInput)).sendKeys(variation.yearOfManufacture);
                writeLog(`  ✅ Đã nhập năm sản xuất không hợp lệ: ${variation.yearOfManufacture}`);

                await scrollToElementAndClick(driver, TEST_LOCATORS.conditionDropdown);
                await driver.sleep(3000);
                await scrollToElementAndClick(driver, TEST_LOCATORS.conditionOption(data.condition));
                writeLog(`  ✅ Đã chọn tình trạng: ${data.condition}`);

                await clearInput(driver, TEST_LOCATORS.kilometersInput);
                (await scrollToElement(driver, TEST_LOCATORS.kilometersInput)).sendKeys(data.kilometers);
                writeLog(`  ✅ Đã nhập số km: ${data.kilometers}`);

                await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep2);
                writeLog('  ✅ Đã nhấn Tiếp theo (Bước 2)');

                // ===== Kiểm tra toast =====
                const toast = await driver.wait(
                    until.elementLocated(
                        By.xpath("//div[contains(@class,'grid') and contains(@class,'gap-1')]")
                    ),
                    5000
                );

                // Đợi toast có text
                await driver.wait(async () => {
                    const text = await toast.getText();
                    return text && text.trim().length > 0;
                }, 5000);

                // =====normalize =====
                const normalizeText = (text) => text.replace(/\s+/g, ' ').trim();

                // ===== Lấy text =====
                const actual = await toast.getText();
                const actualNorm = normalizeText(actual);

                const expected = "Năm sản xuất không hợp lệ Năm sản xuất phải từ 2000 đến 2026";
                const expectedNorm = normalizeText(expected);

                // Log
                writeLog(`  📌 Actual normalized: "${actualNorm}"`);
                writeLog(`  📌 Expected: "${expectedNorm}"`);

                // So sánh
                if (!actualNorm.includes(expectedNorm)) {
                    throw new Error(`Sai message. Actual: "${actual}"`);
                }

            } catch (error) {
                writeLog(`  ❌ Lỗi trong variation: ${error.message}`);
                allPassed = false;
            }
        }

        if (allPassed) {
            writeLog('✅ Test case PASSED (tất cả variations)');
            writeResult(id, name, 'PASSED');
            return true;
        } else {
            writeLog('❌ Test case FAILED (một số variations thất bại)');
            writeResult(id, name, 'FAILED', 'One or more variations failed');
            return false;
        }

    } else {
        // Fallback nếu không có variations (legacy)
        try {
            await driver.get('http://localhost:3000/');
            writeLog('✅ Đã mở trang chủ');

            await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
            writeLog('✅ Đã click Đăng tin');

            await scrollToElementAndClick(driver, TEST_LOCATORS.productTypeElectricCar);
            writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

            await clearInput(driver, TEST_LOCATORS.titleInput);
            (await scrollToElement(driver, TEST_LOCATORS.titleInput)).sendKeys(data.title);
            writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

            await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
            (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).sendKeys(data.description);
            writeLog('✅ Đã nhập mô tả');

            await clearInput(driver, TEST_LOCATORS.priceInput);
            (await scrollToElement(driver, TEST_LOCATORS.priceInput)).sendKeys(data.price);
            writeLog(`✅ Đã nhập giá: ${data.price}`);

            await clearInput(driver, TEST_LOCATORS.locationInput);
            (await scrollToElement(driver, TEST_LOCATORS.locationInput)).sendKeys(data.location);
            writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

            await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep1);
            writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

            // Cuộn lên 600px trước khi click
            await driver.sleep(3000);
        
            await clearInput(driver, TEST_LOCATORS.brandInput);
            (await scrollToElement(driver, TEST_LOCATORS.brandInput)).sendKeys(data.brand);
            writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

            await clearInput(driver, TEST_LOCATORS.modelInput);
            (await scrollToElement(driver, TEST_LOCATORS.modelInput)).sendKeys(data.model);
            writeLog(`✅ Đã nhập model: ${data.model}`);

            await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
            (await scrollToElement(driver, TEST_LOCATORS.batteryCapacityInput)).sendKeys(data.batteryCapacity);
            writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

            await clearInput(driver, TEST_LOCATORS.sohInput);
            (await scrollToElement(driver, TEST_LOCATORS.sohInput)).sendKeys(data.soh);
            writeLog(`✅ Đã nhập SOH: ${data.soh}`);

            await clearInput(driver, TEST_LOCATORS.chargeCountInput);
            (await scrollToElement(driver, TEST_LOCATORS.chargeCountInput)).sendKeys(data.chargeCount);
            writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

            await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
            (await scrollToElement(driver, TEST_LOCATORS.yearOfManufactureInput)).sendKeys(data.yearOfManufacture);
            writeLog(`✅ Đã nhập năm sản xuất không hợp lệ: ${data.yearOfManufacture}`);

            await scrollToElementAndClick(driver, TEST_LOCATORS.conditionDropdown);
            await driver.sleep(3000);
            await scrollToElementAndClick(driver, TEST_LOCATORS.conditionOption(data.condition));
            writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

            await clearInput(driver, TEST_LOCATORS.kilometersInput);
            (await scrollToElement(driver, TEST_LOCATORS.kilometersInput)).sendKeys(data.kilometers);
            writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

            await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep2);
            writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

            try {
                const errorText = await driver.findElement(TEST_LOCATORS.yearOfManufactureError).getText();
                writeLog(`✅ Thông báo lỗi xuất hiện: ${errorText}`);

                writeLog('✅ Test case PASSED');
                writeResult(id, name, 'PASSED');
                return true;

            } catch (error) {
                writeLog('❌ Test case FAILED - Không tìm thấy thông báo lỗi');
                writeResult(id, name, 'FAILED', 'No error message found');
                return false;
            }

        } catch (error) {
            writeLog(`❌ Lỗi trong test case ${id}: ${error.message}`);
            writeResult(id, name, 'FAILED', error.message);
            return false;
        }
    }
}

// TB17 - Để trống Số KM đã đi đối với xe điện
async function testCreateWithEmptyKilometers(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
        writeLog('✅ Đã click Đăng tin');

        await scrollToElementAndClick(driver, TEST_LOCATORS.productTypeElectricCar);
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        await clearInput(driver, TEST_LOCATORS.titleInput);
        (await scrollToElement(driver, TEST_LOCATORS.titleInput)).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        await clearInput(driver, TEST_LOCATORS.priceInput);
        (await scrollToElement(driver, TEST_LOCATORS.priceInput)).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        await clearInput(driver, TEST_LOCATORS.locationInput);
        (await scrollToElement(driver, TEST_LOCATORS.locationInput)).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep1);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');
        // Cuộn lên 600px trước khi click
        await driver.sleep(3000);
        
        await clearInput(driver, TEST_LOCATORS.brandInput);
        (await scrollToElement(driver, TEST_LOCATORS.brandInput)).sendKeys(data.brand);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        await clearInput(driver, TEST_LOCATORS.modelInput);
        (await scrollToElement(driver, TEST_LOCATORS.modelInput)).sendKeys(data.model);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        (await scrollToElement(driver, TEST_LOCATORS.batteryCapacityInput)).sendKeys(data.batteryCapacity);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

        await clearInput(driver, TEST_LOCATORS.sohInput);
        (await scrollToElement(driver, TEST_LOCATORS.sohInput)).sendKeys(data.soh);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        (await scrollToElement(driver, TEST_LOCATORS.chargeCountInput)).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        (await scrollToElement(driver, TEST_LOCATORS.yearOfManufactureInput)).sendKeys(data.yearOfManufacture);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionDropdown);
        await driver.sleep(3000);
        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionOption(data.condition));
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        writeLog('✅ Số km để trống');

        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep2);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        // ===== Bước 5: Kiểm tra toast =====
        const toast = await driver.wait(
            until.elementLocated(
                By.xpath("//div[contains(@class,'grid') and contains(@class,'gap-1')]")
            ),
            5000
        );

        // Đợi toast có text
        await driver.wait(async () => {
            const text = await toast.getText();
            return text && text.trim().length > 0;
        }, 5000);

        // =====normalize =====
        const normalizeText = (text) => text.replace(/\s+/g, ' ').trim();


        // ===== Lấy text =====
        const actual = await toast.getText();
        const actualNorm = normalizeText(actual);

        const expected = "Thiếu thông tin Xe điện phải nhập số KM đã đi";
        const expectedNorm = normalizeText(expected);

        // Log
        writeLog(`📌 Actual normalized: "${actualNorm}"`);
        writeLog(`📌 Expected: "${expectedNorm}"`);

        // So sánh
        if (!actualNorm.includes(expectedNorm)) {
            throw new Error(`Sai message. Actual: "${actual}"`);
        }

        // ===== PASS =====
        writeResult(tc.id, tc.name, "PASSED");
        return true;
    } catch (error) {
        writeLog(`❌ Lỗi trong test case ${id}: ${error.message}`);
        writeResult(id, name, 'FAILED', error.message);
        return false;
    }
}

// TB18 - Số KM đã đi không hợp lệ
async function testCreateWithInvalidKilometers(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
        writeLog('✅ Đã click Đăng tin');

        await scrollToElementAndClick(driver, TEST_LOCATORS.productTypeElectricCar);
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        await clearInput(driver, TEST_LOCATORS.titleInput);
        (await scrollToElement(driver, TEST_LOCATORS.titleInput)).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        await clearInput(driver, TEST_LOCATORS.priceInput);
        (await scrollToElement(driver, TEST_LOCATORS.priceInput)).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        await clearInput(driver, TEST_LOCATORS.locationInput);
        (await scrollToElement(driver, TEST_LOCATORS.locationInput)).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep1);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        await clearInput(driver, TEST_LOCATORS.brandInput);
        (await scrollToElement(driver, TEST_LOCATORS.brandInput)).sendKeys(data.brand);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        await clearInput(driver, TEST_LOCATORS.modelInput);
        (await scrollToElement(driver, TEST_LOCATORS.modelInput)).sendKeys(data.model);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        (await scrollToElement(driver, TEST_LOCATORS.batteryCapacityInput)).sendKeys(data.batteryCapacity);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

        await clearInput(driver, TEST_LOCATORS.sohInput);
        (await scrollToElement(driver, TEST_LOCATORS.sohInput)).sendKeys(data.soh);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        (await scrollToElement(driver, TEST_LOCATORS.chargeCountInput)).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        (await scrollToElement(driver, TEST_LOCATORS.yearOfManufactureInput)).sendKeys(data.yearOfManufacture);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionDropdown);
        await driver.sleep(3000);
        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionOption(data.condition));
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        (await scrollToElement(driver, TEST_LOCATORS.kilometersInput)).sendKeys(data.kilometers);
        writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep2);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        // ===== Bước 5: Kiểm tra toast =====
        const toast = await driver.wait(
            until.elementLocated(
                By.xpath("//div[contains(@class,'grid') and contains(@class,'gap-1')]")
            ),
            5000
        );

        // Đợi toast có text
        await driver.wait(async () => {
            const text = await toast.getText();
            return text && text.trim().length > 0;
        }, 5000);

        // =====normalize =====
        const normalizeText = (text) => text.replace(/\s+/g, ' ').trim();


        // ===== Lấy text =====
        const actual = await toast.getText();
        const actualNorm = normalizeText(actual);

        const expected = "Thiếu thông tin Xe điện phải nhập số KM đã đi";
        const expectedNorm = normalizeText(expected);

        // Log
        writeLog(`📌 Actual normalized: "${actualNorm}"`);
        writeLog(`📌 Expected: "${expectedNorm}"`);

        // So sánh
        if (!actualNorm.includes(expectedNorm)) {
            throw new Error(`Sai message. Actual: "${actual}"`);
        }

        // ===== PASS =====
        writeResult(tc.id, tc.name, "PASSED");
        return true;
    } catch (error) {
        writeLog(`❌ Lỗi trong test case ${id}: ${error.message}`);
        writeResult(id, name, 'FAILED', error.message);
        return false;
    }
}


// TB19 - Để trống ảnh sản phẩm
async function testCreateWithEmptyProductImage(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Bước 1: Mở trang chủ
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 2: Click chọn chức năng Đăng tin
        await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
        writeLog('✅ Đã click Đăng tin');

        // Bước 3: Chọn loại sản phẩm Xe điện
        await scrollToElementAndClick(driver, TEST_LOCATORS.productTypeElectricCar);
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 4: Nhập thông tin cơ bản
        await clearInput(driver, TEST_LOCATORS.titleInput);
        (await scrollToElement(driver, TEST_LOCATORS.titleInput)).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        await clearInput(driver, TEST_LOCATORS.priceInput);
        (await scrollToElement(driver, TEST_LOCATORS.priceInput)).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        await clearInput(driver, TEST_LOCATORS.locationInput);
        (await scrollToElement(driver, TEST_LOCATORS.locationInput)).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep1);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');
        // Cuộn lên 600px trước khi click
        await driver.sleep(3000);
        // Bước 5: Nhập thông số kỹ thuật
        await clearInput(driver, TEST_LOCATORS.brandInput);
        (await scrollToElement(driver, TEST_LOCATORS.brandInput)).sendKeys(data.brand);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        await clearInput(driver, TEST_LOCATORS.modelInput);
        (await scrollToElement(driver, TEST_LOCATORS.modelInput)).sendKeys(data.model);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        (await scrollToElement(driver, TEST_LOCATORS.batteryCapacityInput)).sendKeys(data.batteryCapacity);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

        await clearInput(driver, TEST_LOCATORS.sohInput);
        (await scrollToElement(driver, TEST_LOCATORS.sohInput)).sendKeys(data.soh);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        (await scrollToElement(driver, TEST_LOCATORS.chargeCountInput)).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        (await scrollToElement(driver, TEST_LOCATORS.yearOfManufactureInput)).sendKeys(data.yearOfManufacture);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionDropdown);
        await driver.sleep(3000);
        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionOption(data.condition));
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        (await scrollToElement(driver, TEST_LOCATORS.kilometersInput)).sendKeys(data.kilometers);
        writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep2);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        // Bước 6: Upload ảnh - ĐỂ TRỐNG ảnh sản phẩm
        await driver.wait(until.elementLocated(By.css('input[type="file"]')), 10000);
        
        // Không upload ảnh sản phẩm (để trống)
        writeLog('✅ Để trống ảnh sản phẩm');
        
        // Upload ảnh SOH
        await uploadImage(driver, data.sohImage, 'soh');
        writeLog('✅ Đã tải lên ảnh SOH');

        // Click Tiếp theo để kích hoạt lỗi
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep3);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 3)');

        // ===== Bước 7: Kiểm tra toast =====
        const toast = await driver.wait(
            until.elementLocated(
                By.xpath("//div[contains(@class,'grid') and contains(@class,'gap-1')]")
            ),
            5000
        );

        // Đợi toast có text
        await driver.wait(async () => {
            const text = await toast.getText();
            return text && text.trim().length > 0;
        }, 5000);

        // =====normalize =====
        const normalizeText = (text) => text.replace(/\s+/g, ' ').trim();


        // ===== Lấy text =====
        const actual = await toast.getText();
        const actualNorm = normalizeText(actual);

        const expected = "Thiếu thông tin Vui lòng tải lên ít nhất 1 hình ảnh sản phẩm";
        const expectedNorm = normalizeText(expected);

        // Log
        writeLog(`📌 Actual normalized: "${actualNorm}"`);
        writeLog(`📌 Expected: "${expectedNorm}"`);

        // So sánh
        if (!actualNorm.includes(expectedNorm)) {
            throw new Error(`Sai message. Actual: "${actual}"`);
        }

        // ===== PASS =====
        writeResult(tc.id, tc.name, "PASSED");
        return true;
    } catch (error) {
        writeLog(`❌ Lỗi trong test case ${id}: ${error.message}`);
        writeResult(id, name, 'FAILED', error.message);
        return false;
    }
}

// TB20 - Để trống ảnh bằng chứng SOH/KM
async function testCreateWithEmptySohImage(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Bước 1: Mở trang chủ
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 2: Click chọn chức năng Đăng tin
        await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
        writeLog('✅ Đã click Đăng tin');

        // Bước 3: Chọn loại sản phẩm Xe điện
        await scrollToElementAndClick(driver, TEST_LOCATORS.productTypeElectricCar);
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 4: Nhập thông tin cơ bản
        await clearInput(driver, TEST_LOCATORS.titleInput);
        (await scrollToElement(driver, TEST_LOCATORS.titleInput)).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        await clearInput(driver, TEST_LOCATORS.priceInput);
        (await scrollToElement(driver, TEST_LOCATORS.priceInput)).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        await clearInput(driver, TEST_LOCATORS.locationInput);
        (await scrollToElement(driver, TEST_LOCATORS.locationInput)).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep1);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');
        // Cuộn lên 600px trước khi click
        await driver.sleep(3000);
        // Bước 5: Nhập thông số kỹ thuật
        await clearInput(driver, TEST_LOCATORS.brandInput);
        (await scrollToElement(driver, TEST_LOCATORS.brandInput)).sendKeys(data.brand);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        await clearInput(driver, TEST_LOCATORS.modelInput);
        (await scrollToElement(driver, TEST_LOCATORS.modelInput)).sendKeys(data.model);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        (await scrollToElement(driver, TEST_LOCATORS.batteryCapacityInput)).sendKeys(data.batteryCapacity);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

        await clearInput(driver, TEST_LOCATORS.sohInput);
        (await scrollToElement(driver, TEST_LOCATORS.sohInput)).sendKeys(data.soh);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        (await scrollToElement(driver, TEST_LOCATORS.chargeCountInput)).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        (await scrollToElement(driver, TEST_LOCATORS.yearOfManufactureInput)).sendKeys(data.yearOfManufacture);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionDropdown);
        await driver.sleep(3000);
        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionOption(data.condition));
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        (await scrollToElement(driver, TEST_LOCATORS.kilometersInput)).sendKeys(data.kilometers);
        writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep2);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        // Bước 6: Upload ảnh - Upload ảnh sản phẩm, ĐỂ TRỐNG ảnh SOH
        await driver.wait(until.elementLocated(By.css('input[type="file"]')), 10000);
        
        // Upload ảnh sản phẩm
        await uploadImage(driver, data.productImage, 'product');
        writeLog('✅ Đã tải lên ảnh sản phẩm');
        
        // Không upload ảnh SOH (để trống)
        writeLog('✅ Để trống ảnh SOH/KM');

        // Click Tiếp theo để kích hoạt lỗi
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep3);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 3)');

        // ===== Bước 7: Kiểm tra toast =====
        const toast = await driver.wait(
            until.elementLocated(
                By.xpath("//div[contains(@class,'grid') and contains(@class,'gap-1')]")
            ),
            5000
        );

        // Đợi toast có text
        await driver.wait(async () => {
            const text = await toast.getText();
            return text && text.trim().length > 0;
        }, 5000);

        // =====normalize =====
        const normalizeText = (text) => text.replace(/\s+/g, ' ').trim();


        // ===== Lấy text =====
        const actual = await toast.getText();
        const actualNorm = normalizeText(actual);

        const expected = "Thiếu thông tin Vui lòng tải lên ít nhất 1 ảnh bằng chứng SOH/KM";
        const expectedNorm = normalizeText(expected);

        // Log
        writeLog(`📌 Actual normalized: "${actualNorm}"`);
        writeLog(`📌 Expected: "${expectedNorm}"`);

        // So sánh
        if (!actualNorm.includes(expectedNorm)) {
            throw new Error(`Sai message. Actual: "${actual}"`);
        }

        // ===== PASS =====
        writeResult(tc.id, tc.name, "PASSED");
        return true;
    } catch (error) {
        writeLog(`❌ Lỗi trong test case ${id}: ${error.message}`);
        writeResult(id, name, 'FAILED', error.message);
        return false;
    }
}

// TB21 - Ảnh sản phẩm và ảnh bằng chứng SOH/KM không hợp lệ
async function testCreateWithInvalidImages(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Bước 1: Mở trang chủ
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 2: Click chọn chức năng Đăng tin
        await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
        writeLog('✅ Đã click Đăng tin');

        // Bước 3: Chọn loại sản phẩm Xe điện
        await scrollToElementAndClick(driver, TEST_LOCATORS.productTypeElectricCar);
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 4: Nhập thông tin cơ bản
        await clearInput(driver, TEST_LOCATORS.titleInput);
        (await scrollToElement(driver, TEST_LOCATORS.titleInput)).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        await clearInput(driver, TEST_LOCATORS.priceInput);
        (await scrollToElement(driver, TEST_LOCATORS.priceInput)).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        await clearInput(driver, TEST_LOCATORS.locationInput);
        (await scrollToElement(driver, TEST_LOCATORS.locationInput)).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep1);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');
        // Cuộn lên 600px trước khi click
        await driver.sleep(3000);
        // Bước 5: Nhập thông số kỹ thuật
        await clearInput(driver, TEST_LOCATORS.brandInput);
        (await scrollToElement(driver, TEST_LOCATORS.brandInput)).sendKeys(data.brand);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        await clearInput(driver, TEST_LOCATORS.modelInput);
        (await scrollToElement(driver, TEST_LOCATORS.modelInput)).sendKeys(data.model);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        (await scrollToElement(driver, TEST_LOCATORS.batteryCapacityInput)).sendKeys(data.batteryCapacity);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

        await clearInput(driver, TEST_LOCATORS.sohInput);
        (await scrollToElement(driver, TEST_LOCATORS.sohInput)).sendKeys(data.soh);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        (await scrollToElement(driver, TEST_LOCATORS.chargeCountInput)).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        (await scrollToElement(driver, TEST_LOCATORS.yearOfManufactureInput)).sendKeys(data.yearOfManufacture);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionDropdown);
        await driver.sleep(3000);
        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionOption(data.condition));
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        (await scrollToElement(driver, TEST_LOCATORS.kilometersInput)).sendKeys(data.kilometers);
        writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep2);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        // Bước 6: Upload ảnh sản phẩm lớn hơn 5MB
        await driver.wait(until.elementLocated(By.css('input[type="file"]')), 10000);
        
        writeLog(`⚠️  Đang tải lên ảnh lớn hơn 5MB: ${data.productImage}`);
        await uploadImage(driver, data.productImage, 'product');
        
        // Upload ảnh SOH hợp lệ
        await uploadImage(driver, data.sohImage, 'soh');
        writeLog('✅ Đã upload ảnh SOH hợp lệ');

        // Ấn Tiếp theo để kiểm tra validation
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep3);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 3)');

        // Chờ và kiểm tra thông báo lỗi
        const toast = await driver.wait(
            until.elementLocated(
                By.xpath("//div[contains(@class,'grid') and contains(@class,'gap-1')]")
            ),
            5000
        );

        // Đợi toast có text
        await driver.wait(async () => {
            const text = await toast.getText();
            return text && text.trim().length > 0;
        }, 5000);

        // =====normalize =====
        const normalizeText = (text) => text.replace(/\s+/g, ' ').trim();

        // ===== Lấy text =====
        const actual = await toast.getText();
        const actualNorm = normalizeText(actual);

        const expected = "Ảnh tải lên không hợp lệ, vui lòng chọn ảnh <5MB";
        const expectedNorm = normalizeText(expected);

        // Log
        writeLog(`📌 Actual normalized: "${actualNorm}"`);
        writeLog(`📌 Expected: "${expectedNorm}"`);

        // So sánh
        if (!actualNorm.includes(expectedNorm)) {
            throw new Error(`Sai message. Actual: "${actual}"`);
        }

        // ===== PASS =====
        writeResult(id, name, 'PASSED');
        return true;
    } catch (error) {
        writeLog(`❌ Lỗi trong test case ${id}: ${error.message}`);
        writeResult(id, name, 'FAILED', error.message);
        return false;
    }
}


// TB22 - Gợi ý giá bằng AI
async function testCreateWithAIPriceRecommendation(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Điều hướng đến trang chủ sau khi đăng nhập
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 1: Chọn chức năng Đăng tin và lưu số credit ban đầu
        const initialCredit = await getCreditAmount(driver);
        writeLog(`💰 Credit ban đầu: ${initialCredit}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
        writeLog('✅ Đã click Đăng tin');

        // Bước 2: Chọn loại sản phẩm "Xe điện"
        await scrollToElementAndClick(driver, TEST_LOCATORS.productTypeElectricCar);
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 3: Nhập đầy đủ thông tin hợp lệ
        // Tiêu đề
        await clearInput(driver, TEST_LOCATORS.titleInput);
        (await scrollToElement(driver, TEST_LOCATORS.titleInput)).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        // Mô tả
        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        // Giá
        await clearInput(driver, TEST_LOCATORS.priceInput);
        (await scrollToElement(driver, TEST_LOCATORS.priceInput)).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        // Địa điểm
        await clearInput(driver, TEST_LOCATORS.locationInput);
        (await scrollToElement(driver, TEST_LOCATORS.locationInput)).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        // Ấn Tiếp theo
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep1);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');
        // Cuộn lên 600px trước khi click
        await driver.sleep(3000);
        // Bước 4: Nhập thông số kỹ thuật
        // Thương hiệu
        await clearInput(driver, TEST_LOCATORS.brandInput);
        (await scrollToElement(driver, TEST_LOCATORS.brandInput)).sendKeys(data.brand);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        // Model
        await clearInput(driver, TEST_LOCATORS.modelInput);
        (await scrollToElement(driver, TEST_LOCATORS.modelInput)).sendKeys(data.model);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        // Dung lượng pin hiện tại
        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        (await scrollToElement(driver, TEST_LOCATORS.batteryCapacityInput)).sendKeys(data.batteryCapacity);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

        // SOH
        await clearInput(driver, TEST_LOCATORS.sohInput);
        (await scrollToElement(driver, TEST_LOCATORS.sohInput)).sendKeys(data.soh);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        // Số lần sạc
        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        (await scrollToElement(driver, TEST_LOCATORS.chargeCountInput)).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        // Năm sản xuất
        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        (await scrollToElement(driver, TEST_LOCATORS.yearOfManufactureInput)).sendKeys(data.yearOfManufacture);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        // Chọn tình trạng sản phẩm
        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionDropdown);
        await driver.sleep(3000); // Chờ dropdown xuất hiện
        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionOption(data.condition));
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        // Số km đã đi
        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        (await scrollToElement(driver, TEST_LOCATORS.kilometersInput)).sendKeys(data.kilometers);
        writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

        // Ấn Tiếp theo
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep2);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        // Bước 5: Tải lên ảnh hợp lệ
        await driver.wait(until.elementLocated(By.css('input[type="file"]')), 10000);
        
        // Upload ảnh sản phẩm
        await uploadImage(driver, data.productImage, 'product');
        
        // Upload ảnh SOH/KM
        await uploadImage(driver, data.sohImage, 'soh');
        
        writeLog('✅ Đã upload ảnh sản phẩm và ảnh SOH/KM');

        // Bước 5.1: Lấy gợi ý giá từ AI
        await driver.sleep(3000);
        
        await scrollToElementAndClick(driver, By.xpath("//button[contains(text(),'Lấy gợi ý giá')]"));
        writeLog('✅ Đã click nút Lấy gợi ý giá');

        // Chờ AI tính toán giá
        await driver.sleep(4000);

        // Bước 5.2: Lấy giá được gợi ý từ thẻ <p> có class text-purple-600
        await driver.wait(until.elementLocated(By.xpath("//p[contains(@class,'text-purple-600')]")), 8000);
        const suggestedPriceElement = await scrollToElement(driver, By.xpath("//p[contains(@class,'text-purple-600')]"));
        const suggestedPrice = await suggestedPriceElement.getText();
        writeLog(`💡 Giá được AI gợi ý: ${suggestedPrice}`);

        // Bước 5.3: Click nút "Áp dụng giá này" để áp dụng giá gợi ý
        await driver.sleep(3000);
        await scrollToElementAndClick(driver, By.xpath("//button[contains(text(),'Áp dụng giá này')]"));
        writeLog(`✅ Đã áp dụng giá gợi ý: ${suggestedPrice}`);

        // Chờ một chút để giá được cập nhật
        await driver.sleep(3000);

        // Ấn Tiếp theo
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep3);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 3)');

        // Bước 6: Chọn gói tin hợp lệ
        
        // Cuộn lên 600px trước khi click
        await driver.sleep(3000);
        
        await scrollToElementAndClick(driver, TEST_LOCATORS.luxuryPackage);
        writeLog('✅ Đã chọn gói Luxury');

        // Nhấn Gửi duyệt
        await scrollToElementAndClick(driver, TEST_LOCATORS.submitButton);
        writeLog('✅ Đã nhấn Gửi để duyệt');

        // Bước 7: Kiểm tra kết quả
        let toast = await driver.wait(
            until.elementLocated(By.xpath("//div[contains(@class,'opacity-90')]")),
            5000
        );

        let actual = (await toast.getText()).trim();
        let expected = "Bài đăng đã được gửi và đang chờ duyệt";

        //in ra log
        writeLog(`📌 Actual (thực tế): ${actual}`);
        writeLog(`📌 Expected (mong đợi): ${expected}`);

        //so sánh
        if (!actual.includes(expected)) {
            throw new Error(`Sai message. Actual: "${actual}"`);
        }

        // ===== PASS =====
        writeResult(id, name, 'PASSED');
        return true;

    } catch (error) {
        writeLog(`❌ Lỗi trong test case ${id}: ${error.message}`);
        writeResult(id, name, 'FAILED', error.message);
        return false;
    }
}

// TB23 - Để trống gói tin
async function testCreateWithEmptyPackage(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Bước 1: Mở trang chủ
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 2: Click chọn chức năng Đăng tin
        await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
        writeLog('✅ Đã click Đăng tin');

        // Bước 3: Chọn loại sản phẩm Xe điện
        await scrollToElementAndClick(driver, TEST_LOCATORS.productTypeElectricCar);
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 4: Nhập thông tin cơ bản
        await clearInput(driver, TEST_LOCATORS.titleInput);
        (await scrollToElement(driver, TEST_LOCATORS.titleInput)).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        await clearInput(driver, TEST_LOCATORS.priceInput);
        (await scrollToElement(driver, TEST_LOCATORS.priceInput)).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        await clearInput(driver, TEST_LOCATORS.locationInput);
        (await scrollToElement(driver, TEST_LOCATORS.locationInput)).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep1);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');
        // Cuộn lên 600px trước khi click
        await driver.sleep(3000);
        // Bước 5: Nhập thông số kỹ thuật
        await clearInput(driver, TEST_LOCATORS.brandInput);
        (await scrollToElement(driver, TEST_LOCATORS.brandInput)).sendKeys(data.brand);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        await clearInput(driver, TEST_LOCATORS.modelInput);
        (await scrollToElement(driver, TEST_LOCATORS.modelInput)).sendKeys(data.model);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        (await scrollToElement(driver, TEST_LOCATORS.batteryCapacityInput)).sendKeys(data.batteryCapacity);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

        await clearInput(driver, TEST_LOCATORS.sohInput);
        (await scrollToElement(driver, TEST_LOCATORS.sohInput)).sendKeys(data.soh);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        (await scrollToElement(driver, TEST_LOCATORS.chargeCountInput)).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        (await scrollToElement(driver, TEST_LOCATORS.yearOfManufactureInput)).sendKeys(data.yearOfManufacture);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionDropdown);
        await driver.sleep(3000);
        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionOption(data.condition));
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        (await scrollToElement(driver, TEST_LOCATORS.kilometersInput)).sendKeys(data.kilometers);
        writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep2);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        // Bước 6: Upload ảnh hợp lệ
        await driver.wait(until.elementLocated(By.css('input[type="file"]')), 10000);
        
        await uploadImage(driver, data.productImage, 'product');
        await uploadImage(driver, data.sohImage, 'soh');
        
        writeLog('✅ Đã upload ảnh sản phẩm và ảnh SOH/KM');

        // Bước 7: Click Tiếp theo (Step 3)
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep3);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 3)');

        // Bước 8: ĐỂ TRỐNG GÓI TIN - không click vào package nào
        writeLog('✅ Không chọn gói tin (để trống)');

        // Bước 9: Nhấn Gửi duyệt mà không chọn gói tin
        await scrollToElementAndClick(driver, TEST_LOCATORS.submitButton);
        writeLog('✅ Đã nhấn Gửi để duyệt (không chọn gói tin)');
    
        // Bước 10: Kiểm tra hiển thị lỗi
        // ===== Bước 10: Kiểm tra toast =====
        const toast = await driver.wait(
            until.elementLocated(
                By.xpath("//div[contains(@class,'grid') and contains(@class,'gap-1')]")
            ),
            5000
        );

        // Đợi toast có text
        await driver.wait(async () => {
            const text = await toast.getText();
            return text && text.trim().length > 0;
        }, 5000);

        // =====normalize =====
        const normalizeText = (text) => text.replace(/\s+/g, ' ').trim();

        // ===== Lấy text =====
        const actual = await toast.getText();
        const actualNorm = normalizeText(actual);

        const expected = "Thiếu thông tin Vui lòng chọn gói tin";
        const expectedNorm = normalizeText(expected);

        // Log
        writeLog(`📌 Actual normalized: "${actualNorm}"`);
        writeLog(`📌 Expected: "${expectedNorm}"`);

        // So sánh
        if (!actualNorm.includes(expectedNorm)) {
            throw new Error(`Sai message. Actual: "${actual}"`);
        }

        // ===== PASS =====
        writeResult(id, name, 'PASSED');
        return true;
    } catch (error) {
        writeLog(`❌ Lỗi trong test case ${id}: ${error.message}`);
        writeResult(id, name, 'FAILED', error.message);
        return false;
    }
}


// TB24 - Lưu bài đăng ở trạng thái nháp
async function testCreateDraftPost(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Bước 1: Mở trang chủ
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 2: Click chọn chức năng Đăng tin
        await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
        writeLog('✅ Đã click Đăng tin');

        // Bước 3: Chọn loại sản phẩm Xe điện
        await scrollToElementAndClick(driver, TEST_LOCATORS.productTypeElectricCar);
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 4: Nhập thông tin cơ bản
        await clearInput(driver, TEST_LOCATORS.titleInput);
        (await scrollToElement(driver, TEST_LOCATORS.titleInput)).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        await clearInput(driver, TEST_LOCATORS.priceInput);
        (await scrollToElement(driver, TEST_LOCATORS.priceInput)).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        await clearInput(driver, TEST_LOCATORS.locationInput);
        (await scrollToElement(driver, TEST_LOCATORS.locationInput)).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        // Bước 5: Nhấn Lưu nháp
        await scrollToElementAndClick(driver, TEST_LOCATORS.saveDraftButton);
        writeLog('✅ Đã nhấn Lưu nháp');

        // Bước 6: Kiểm tra toast thông báo thành công
        const toast = await driver.wait(
            until.elementLocated(
                By.xpath("//div[contains(@class,'grid') and contains(@class,'gap-1')]")
            ),
            5000
        );

        // Đợi toast có text
        await driver.wait(async () => {
            const text = await toast.getText();
            return text && text.trim().length > 0;
        }, 5000);

        // =====normalize =====
        const normalizeText = (text) => text.replace(/\s+/g, ' ').trim();

        // ===== Lấy text =====
        const actual = await toast.getText();
        const actualNorm = normalizeText(actual);

        const expected = "Lưu nháp thành công Bài đăng đã được lưu dưới dạng nháp";
        const expectedNorm = normalizeText(expected);

        // Log
        writeLog(`📌 Actual normalized: "${actualNorm}"`);
        writeLog(`📌 Expected: "${expectedNorm}"`);

        // So sánh
        if (!actualNorm.includes(expectedNorm)) {
            throw new Error(`Sai message. Actual: "${actual}"`);
        }

        // ===== PASS =====
        writeResult(id, name, 'PASSED');
        return true;
    } catch (error) {
        writeLog(`❌ Lỗi trong test case ${id}: ${error.message}`);
        writeResult(id, name, 'FAILED', error.message);
        return false;
    }
}






// TB25 - Tạo bài đăng Xe điện hợp lệ và lưu nháp
async function testCreateValidAndDraft(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Điều hướng đến trang chủ sau khi đăng nhập
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 1: Chọn chức năng Đăng tin
        await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
        writeLog('✅ Đã click Đăng tin');

        // Bước 2: Chọn loại sản phẩm "Xe điện"
        await scrollToElementAndClick(driver, TEST_LOCATORS.productTypeElectricCar);
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 3: Nhập tiêu đề, mô tả, giá, địa điểm
        await clearInput(driver, TEST_LOCATORS.titleInput);
        (await scrollToElement(driver, TEST_LOCATORS.titleInput)).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        await clearInput(driver, TEST_LOCATORS.priceInput);
        (await scrollToElement(driver, TEST_LOCATORS.priceInput)).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        await clearInput(driver, TEST_LOCATORS.locationInput);
        (await scrollToElement(driver, TEST_LOCATORS.locationInput)).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        // Bước 4: Nhấn Tiếp theo (Bước 1)
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep1);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // Cuộn lên 600px trước khi click
        await driver.sleep(3000);

        // Bước 5: Nhập thông số kỹ thuật
        await clearInput(driver, TEST_LOCATORS.brandInput);
        (await scrollToElement(driver, TEST_LOCATORS.brandInput)).sendKeys(data.brand);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        await clearInput(driver, TEST_LOCATORS.modelInput);
        (await scrollToElement(driver, TEST_LOCATORS.modelInput)).sendKeys(data.model);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        (await scrollToElement(driver, TEST_LOCATORS.batteryCapacityInput)).sendKeys(data.batteryCapacity);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

        await clearInput(driver, TEST_LOCATORS.sohInput);
        (await scrollToElement(driver, TEST_LOCATORS.sohInput)).sendKeys(data.soh);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        (await scrollToElement(driver, TEST_LOCATORS.chargeCountInput)).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        (await scrollToElement(driver, TEST_LOCATORS.yearOfManufactureInput)).sendKeys(data.yearOfManufacture);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionDropdown);
        await driver.sleep(3000);
        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionOption(data.condition));
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        (await scrollToElement(driver, TEST_LOCATORS.kilometersInput)).sendKeys(data.kilometers);
        writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

        // Bước 6: Nhấn Tiếp theo (Bước 2)
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep2);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        // Bước 7: Upload ảnh sản phẩm và ảnh SOH/KM
        await driver.wait(until.elementLocated(By.css('input[type="file"]')), 10000);
        
        await uploadImage(driver, data.productImage, 'product');
        await uploadImage(driver, data.sohImage, 'soh');
        
        writeLog('✅ Đã upload ảnh sản phẩm và ảnh SOH/KM');

        // Bước 8: Nhấn Tiếp theo (Bước 3)
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep3);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 3)');

        // Bước 9: Chọn gói tin hợp lệ
        
        // Cuộn lên 600px trước khi click
        await driver.sleep(3000);
        
        await scrollToElementAndClick(driver, TEST_LOCATORS.luxuryPackage);
        writeLog('✅ Đã chọn gói Luxury');

        // Nhấn Lưu nháp
        await scrollToElementAndClick(driver, TEST_LOCATORS.saveDraftButton);
        writeLog('✅ Đã nhấn Lưu nháp');

        // Bước 10: Kiểm tra toast thông báo thành công
        const toast = await driver.wait(
            until.elementLocated(
                By.xpath("//div[contains(@class,'grid') and contains(@class,'gap-1')]")
            ),
            5000
        );

        // Đợi toast có text
        await driver.wait(async () => {
            const text = await toast.getText();
            return text && text.trim().length > 0;
        }, 5000);

        // =====normalize =====
        const normalizeText = (text) => text.replace(/\s+/g, ' ').trim();

        // ===== Lấy text =====
        const actual = await toast.getText();
        const actualNorm = normalizeText(actual);

        const expected = "Lưu nháp thành công Bài đăng đã được lưu dưới dạng nháp";
        const expectedNorm = normalizeText(expected);

        // Log
        writeLog(`📌 Actual normalized: "${actualNorm}"`);
        writeLog(`📌 Expected: "${expectedNorm}"`);

        // So sánh
        if (!actualNorm.includes(expectedNorm)) {
            throw new Error(`Sai message. Actual: "${actual}"`);
        }

        // ===== PASS =====
        writeResult(id, name, "PASSED");
        return true;

    } catch (error) {
        writeLog(`❌ Lỗi trong test case ${id}: ${error.message}`);
        writeResult(id, name, 'FAILED', error.message);
        return false;
    }
}


// TB27 - Mô tả nhiều hơn 5000 ký tự
async function testDescriptionTooLong(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Điều hướng đến trang chủ sau khi đăng nhập
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 1: Chọn chức năng Đăng tin
        await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
        writeLog('✅ Đã click Đăng tin');

        // Bước 2: Chọn loại sản phẩm "Xe điện"
        await scrollToElementAndClick(driver, TEST_LOCATORS.productTypeElectricCar);
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 3: Để trống tiêu đề, nhập mô tả dài > 5000 ký tự
        await clearInput(driver, TEST_LOCATORS.titleInput);
        writeLog('✅ Để trống trường Tiêu đề');

        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).sendKeys(data.description);
        writeLog(`✅ Đã nhập mô tả dài: ${data.description.length} ký tự`);

        // Nhập giá
        await clearInput(driver, TEST_LOCATORS.priceInput);
        (await scrollToElement(driver, TEST_LOCATORS.priceInput)).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        // Nhập địa điểm
        await clearInput(driver, TEST_LOCATORS.locationInput);
        (await scrollToElement(driver, TEST_LOCATORS.locationInput)).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        // Bước 4: Click button Tiếp theo
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep1);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // Kiểm tra mô tả chỉ còn 5000 ký tự
        const descriptionValue = await (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).getAttribute('value');
        writeLog(`📌 Giá trị mô tả sau khi nhấn Tiếp theo: ${descriptionValue.length} ký tự`);

        if (descriptionValue.length !== 5000) {
            throw new Error(`Mô tả không được cắt xuống 5000 ký tự. Độ dài hiện tại: ${descriptionValue.length}`);
        }

        writeLog('✅ Mô tả đã được cắt xuống đúng 5000 ký tự');

        // ===== PASS =====
        writeResult(id, name, "PASSED");
        return true;

    } catch (error) {
        writeLog(`❌ Lỗi trong test case ${id}: ${error.message}`);
        writeResult(id, name, 'FAILED', error.message);
        return false;
    }
}

// TB28 - Ảnh sản phẩm là file không hợp lệ
async function testUploadInvalidProductImage(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Bước 1: Mở trang chủ
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 2: Click chọn chức năng Đăng tin
        await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
        writeLog('✅ Đã click Đăng tin');

        // Bước 3: Chọn loại sản phẩm Xe điện
        await scrollToElementAndClick(driver, TEST_LOCATORS.productTypeElectricCar);
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 4: Nhập thông tin cơ bản
        await clearInput(driver, TEST_LOCATORS.titleInput);
        (await scrollToElement(driver, TEST_LOCATORS.titleInput)).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        await clearInput(driver, TEST_LOCATORS.priceInput);
        (await scrollToElement(driver, TEST_LOCATORS.priceInput)).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        await clearInput(driver, TEST_LOCATORS.locationInput);
        (await scrollToElement(driver, TEST_LOCATORS.locationInput)).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep1);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // Cuộn lên 600px trước khi click
        await driver.sleep(3000);

        // Bước 5: Nhập thông số kỹ thuật
        await clearInput(driver, TEST_LOCATORS.brandInput);
        (await scrollToElement(driver, TEST_LOCATORS.brandInput)).sendKeys(data.brand);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        await clearInput(driver, TEST_LOCATORS.modelInput);
        (await scrollToElement(driver, TEST_LOCATORS.modelInput)).sendKeys(data.model);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        (await scrollToElement(driver, TEST_LOCATORS.batteryCapacityInput)).sendKeys(data.batteryCapacity);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

        await clearInput(driver, TEST_LOCATORS.sohInput);
        (await scrollToElement(driver, TEST_LOCATORS.sohInput)).sendKeys(data.soh);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        (await scrollToElement(driver, TEST_LOCATORS.chargeCountInput)).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        (await scrollToElement(driver, TEST_LOCATORS.yearOfManufactureInput)).sendKeys(data.yearOfManufacture);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionDropdown);
        await driver.sleep(3000);
        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionOption(data.condition));
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        (await scrollToElement(driver, TEST_LOCATORS.kilometersInput)).sendKeys(data.kilometers);
        writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep2);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        // Bước 6: Upload ảnh - Upload ảnh sản phẩm file không hợp lệ (.txt), ảnh SOH hợp lệ
        await driver.wait(until.elementLocated(By.css('input[type="file"]')), 10000);
        
        // Upload ảnh sản phẩm file không hợp lệ (.txt)
        await uploadImage(driver, data.productImage, 'product');
        writeLog('✅ Đã tải lên ảnh sản phẩm file không hợp lệ');
        
        // Upload ảnh SOH hợp lệ
        await uploadImage(driver, data.sohImage, 'soh');
        writeLog('✅ Đã tải lên ảnh SOH hợp lệ');

        // Click Tiếp theo để kích hoạt lỗi
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep3);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 3)');

        // ===== Kiểm tra thông báo lỗi =====
        const toast = await driver.wait(
            until.elementLocated(By.xpath("//div[@data-title]")),
            5000
        );

        // Đợi toast có text
        await driver.wait(async () => {
            const text = await toast.getText();
            return text && text.trim().length > 0;
        }, 5000);

        // ===== Normalize =====
        const normalizeText = (text) => text.replace(/\s+/g, ' ').trim();

        // ===== Lấy text =====
        const actual = await toast.getText();
        const actualNorm = normalizeText(actual);

        const expected = "Ảnh tải lên không hợp lệ, vui lòng chọn ảnh <5MB";
        const expectedNorm = normalizeText(expected);

        // Log
        writeLog(`📌 Actual normalized: "${actualNorm}"`);
        writeLog(`📌 Expected: "${expectedNorm}"`);

        // So sánh
        if (!actualNorm.includes(expectedNorm)) {
            throw new Error(`Sai message. Actual: "${actual}"`);
        }

        // ===== PASS =====
        writeResult(id, name, "PASSED");
        return true;

    } catch (error) {
        writeLog(`❌ Lỗi trong test case ${id}: ${error.message}`);
        writeResult(id, name, 'FAILED', error.message);
        return false;
    }
}

// TB29 - Ảnh bằng chứng >5MB
async function testUploadImageOver5MB(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Bước 1: Mở trang chủ
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 2: Click chọn chức năng Đăng tin
        await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
        writeLog('✅ Đã click Đăng tin');

        // Bước 3: Chọn loại sản phẩm Xe điện
        await scrollToElementAndClick(driver, TEST_LOCATORS.productTypeElectricCar);
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 4: Nhập thông tin cơ bản
        await clearInput(driver, TEST_LOCATORS.titleInput);
        (await scrollToElement(driver, TEST_LOCATORS.titleInput)).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        await clearInput(driver, TEST_LOCATORS.priceInput);
        (await scrollToElement(driver, TEST_LOCATORS.priceInput)).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        await clearInput(driver, TEST_LOCATORS.locationInput);
        (await scrollToElement(driver, TEST_LOCATORS.locationInput)).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep1);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // Cuộn lên 600px trước khi click
        await driver.sleep(3000);

        // Bước 5: Nhập thông số kỹ thuật
        await clearInput(driver, TEST_LOCATORS.brandInput);
        (await scrollToElement(driver, TEST_LOCATORS.brandInput)).sendKeys(data.brand);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        await clearInput(driver, TEST_LOCATORS.modelInput);
        (await scrollToElement(driver, TEST_LOCATORS.modelInput)).sendKeys(data.model);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        (await scrollToElement(driver, TEST_LOCATORS.batteryCapacityInput)).sendKeys(data.batteryCapacity);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

        await clearInput(driver, TEST_LOCATORS.sohInput);
        (await scrollToElement(driver, TEST_LOCATORS.sohInput)).sendKeys(data.soh);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        (await scrollToElement(driver, TEST_LOCATORS.chargeCountInput)).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        (await scrollToElement(driver, TEST_LOCATORS.yearOfManufactureInput)).sendKeys(data.yearOfManufacture);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionDropdown);
        await driver.sleep(3000);
        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionOption(data.condition));
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        (await scrollToElement(driver, TEST_LOCATORS.kilometersInput)).sendKeys(data.kilometers);
        writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep2);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        // Bước 6: Upload ảnh - Upload ảnh sản phẩm hợp lệ, ảnh SOH > 5MB
        await driver.wait(until.elementLocated(By.css('input[type="file"]')), 10000);
        
        // Upload ảnh sản phẩm hợp lệ
        await uploadImage(driver, data.productImage, 'product');
        writeLog('✅ Đã tải lên ảnh sản phẩm hợp lệ');
        
        // Upload ảnh SOH > 5MB (không hợp lệ)
        await uploadImage(driver, data.sohImage, 'soh');
        writeLog('✅ Đã tải lên ảnh SOH > 5MB');

        // Click Tiếp theo để kích hoạt lỗi
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep3);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 3)');

        // ===== Kiểm tra thông báo lỗi =====
        const toast = await driver.wait(
            until.elementLocated(By.xpath("//div[@data-title]")),
            5000
        );

        // Đợi toast có text
        await driver.wait(async () => {
            const text = await toast.getText();
            return text && text.trim().length > 0;
        }, 5000);

        // ===== Normalize =====
        const normalizeText = (text) => text.replace(/\s+/g, ' ').trim();

        // ===== Lấy text =====
        const actual = await toast.getText();
        const actualNorm = normalizeText(actual);

        const expected = "Ảnh tải lên không hợp lệ, vui lòng chọn ảnh <5MB";
        const expectedNorm = normalizeText(expected);

        // Log
        writeLog(`📌 Actual normalized: "${actualNorm}"`);
        writeLog(`📌 Expected: "${expectedNorm}"`);

        // So sánh
        if (!actualNorm.includes(expectedNorm)) {
            throw new Error(`Sai message. Actual: "${actual}"`);
        }

        // ===== PASS =====
        writeResult(id, name, "PASSED");
        return true;

    } catch (error) {
        writeLog(`❌ Lỗi trong test case ${id}: ${error.message}`);
        writeResult(id, name, 'FAILED', error.message);
        return false;
    }
}

// TB30 - Ảnh bằng chứng là 1 file không hợp lệ
async function testUploadInvalidSohImage(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Bước 1: Mở trang chủ
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 2: Click chọn chức năng Đăng tin
        await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
        writeLog('✅ Đã click Đăng tin');

        // Bước 3: Chọn loại sản phẩm Xe điện
        await scrollToElementAndClick(driver, TEST_LOCATORS.productTypeElectricCar);
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 4: Nhập thông tin cơ bản
        await clearInput(driver, TEST_LOCATORS.titleInput);
        (await scrollToElement(driver, TEST_LOCATORS.titleInput)).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        await clearInput(driver, TEST_LOCATORS.priceInput);
        (await scrollToElement(driver, TEST_LOCATORS.priceInput)).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        await clearInput(driver, TEST_LOCATORS.locationInput);
        (await scrollToElement(driver, TEST_LOCATORS.locationInput)).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep1);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // Cuộn lên 600px trước khi click
        await driver.sleep(3000);

        // Bước 5: Nhập thông số kỹ thuật
        await clearInput(driver, TEST_LOCATORS.brandInput);
        (await scrollToElement(driver, TEST_LOCATORS.brandInput)).sendKeys(data.brand);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        await clearInput(driver, TEST_LOCATORS.modelInput);
        (await scrollToElement(driver, TEST_LOCATORS.modelInput)).sendKeys(data.model);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        (await scrollToElement(driver, TEST_LOCATORS.batteryCapacityInput)).sendKeys(data.batteryCapacity);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

        await clearInput(driver, TEST_LOCATORS.sohInput);
        (await scrollToElement(driver, TEST_LOCATORS.sohInput)).sendKeys(data.soh);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        (await scrollToElement(driver, TEST_LOCATORS.chargeCountInput)).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        (await scrollToElement(driver, TEST_LOCATORS.yearOfManufactureInput)).sendKeys(data.yearOfManufacture);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionDropdown);
        await driver.sleep(3000);
        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionOption(data.condition));
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        (await scrollToElement(driver, TEST_LOCATORS.kilometersInput)).sendKeys(data.kilometers);
        writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep2);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        // Bước 6: Upload ảnh - Upload ảnh sản phẩm hợp lệ, ảnh SOH file không hợp lệ (.txt)
        await driver.wait(until.elementLocated(By.css('input[type="file"]')), 10000);
        
        // Upload ảnh sản phẩm hợp lệ
        await uploadImage(driver, data.productImage, 'product');
        writeLog('✅ Đã tải lên ảnh sản phẩm hợp lệ');
        
        // Upload ảnh SOH file không hợp lệ (.txt)
        await uploadImage(driver, data.sohImage, 'soh');
        writeLog('✅ Đã tải lên ảnh SOH file không hợp lệ');

        // Click Tiếp theo để kích hoạt lỗi
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep3);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 3)');

        // ===== Kiểm tra thông báo lỗi =====
        const toast = await driver.wait(
            until.elementLocated(By.xpath("//div[@data-title]")),
            5000
        );

        // Đợi toast có text
        await driver.wait(async () => {
            const text = await toast.getText();
            return text && text.trim().length > 0;
        }, 5000);

        // ===== Normalize =====
        const normalizeText = (text) => text.replace(/\s+/g, ' ').trim();

        // ===== Lấy text =====
        const actual = await toast.getText();
        const actualNorm = normalizeText(actual);

        const expected = "Ảnh tải lên không hợp lệ, vui lòng chọn ảnh <5MB";
        const expectedNorm = normalizeText(expected);

        // Log
        writeLog(`📌 Actual normalized: "${actualNorm}"`);
        writeLog(`📌 Expected: "${expectedNorm}"`);

        // So sánh
        if (!actualNorm.includes(expectedNorm)) {
            throw new Error(`Sai message. Actual: "${actual}"`);
        }

        // ===== PASS =====
        writeResult(id, name, "PASSED");
        return true;

    } catch (error) {
        writeLog(`❌ Lỗi trong test case ${id}: ${error.message}`);
        writeResult(id, name, 'FAILED', error.message);
        return false;
    }
}
// TB32 - Tải tối đa 5 ảnh hợp lệ của Ảnh bằng chứng
async function testUploadMax5SohImages(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Bước 1: Mở trang chủ
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 2: Click chọn chức năng Đăng tin
        await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
        writeLog('✅ Đã click Đăng tin');

        // Bước 3: Chọn loại sản phẩm Xe điện
        await scrollToElementAndClick(driver, TEST_LOCATORS.productTypeElectricCar);
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 4: Nhập thông tin cơ bản
        await clearInput(driver, TEST_LOCATORS.titleInput);
        (await scrollToElement(driver, TEST_LOCATORS.titleInput)).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        await clearInput(driver, TEST_LOCATORS.priceInput);
        (await scrollToElement(driver, TEST_LOCATORS.priceInput)).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        await clearInput(driver, TEST_LOCATORS.locationInput);
        (await scrollToElement(driver, TEST_LOCATORS.locationInput)).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep1);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        await driver.sleep(3000);

        // Bước 5: Nhập thông số kỹ thuật
        await clearInput(driver, TEST_LOCATORS.brandInput);
        (await scrollToElement(driver, TEST_LOCATORS.brandInput)).sendKeys(data.brand);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        await clearInput(driver, TEST_LOCATORS.modelInput);
        (await scrollToElement(driver, TEST_LOCATORS.modelInput)).sendKeys(data.model);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        (await scrollToElement(driver, TEST_LOCATORS.batteryCapacityInput)).sendKeys(data.batteryCapacity);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

        await clearInput(driver, TEST_LOCATORS.sohInput);
        (await scrollToElement(driver, TEST_LOCATORS.sohInput)).sendKeys(data.soh);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        (await scrollToElement(driver, TEST_LOCATORS.chargeCountInput)).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        (await scrollToElement(driver, TEST_LOCATORS.yearOfManufactureInput)).sendKeys(data.yearOfManufacture);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionDropdown);
        await driver.sleep(3000);
        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionOption(data.condition));
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        (await scrollToElement(driver, TEST_LOCATORS.kilometersInput)).sendKeys(data.kilometers);
        writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep2);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        // Bước 6: Upload 5 ảnh SOH hợp lệ
        await driver.wait(until.elementLocated(By.css('input[type="file"]')), 10000);
        
        // Upload 1 ảnh sản phẩm
        await uploadImage(driver, data.productImage, 'product');
        await driver.sleep(2000);
        writeLog('✅ Đã tải lên 1 ảnh sản phẩm');
        
        // Upload 5 ảnh SOH (1 lần)
        let fileInput = await driver.findElement(By.css('input[type="file"]'));

        // nếu input bị ẩn thì mở ra
        await driver.executeScript(`
            arguments[0].style.display = 'block';
            arguments[0].style.visibility = 'visible';
        `, fileInput);

        // nối 5 ảnh thành 1 chuỗi
        let files = data.sohImages.join('\n');

        // upload
        await fileInput.sendKeys(files);

        await driver.sleep(2000);

        writeLog('✅ Đã tải lên 5 ảnh SOH');

        // Bước 7: Click Tiếp theo (Bước 3)
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep3);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 3)');

        await driver.sleep(3000);

        // Bước 8: Chọn gói tin
        await scrollToElementAndClick(driver, TEST_LOCATORS.luxuryPackage);
        writeLog('✅ Đã chọn gói Luxury');

        // Bước 9: Nhấn Gửi duyệt
        await scrollToElementAndClick(driver, TEST_LOCATORS.submitButton);
        writeLog('✅ Đã nhấn Gửi để duyệt');

        // Bước 10: Kiểm tra thông báo thành công
        let toast = await driver.wait(
            until.elementLocated(By.xpath("//div[contains(@class,'opacity-90')]")),
            5000
        );

        let actual = (await toast.getText()).trim();
        let expected = "Bài đăng đã được gửi và đang chờ duyệt";

        writeLog(`📌 Actual (thực tế): ${actual}`);
        writeLog(`📌 Expected (mong đợi): ${expected}`);

        if (!actual.includes(expected)) {
            throw new Error(`Sai message. Actual: "${actual}"`);
        }

        // ===== PASS =====
        writeResult(id, name, 'PASSED');
        return true;

    } catch (error) {
        writeLog(`❌ Lỗi trong test case ${id}: ${error.message}`);
        writeResult(id, name, 'FAILED', error.message);
        return false;
    }
}

// TB31 - Tải tối đa 5 ảnh hợp lệ của Hình ảnh sản phẩm
async function testUploadMax5ProductImages(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Bước 1: Mở trang chủ
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 2: Click chọn chức năng Đăng tin
        await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
        writeLog('✅ Đã click Đăng tin');

        // Bước 3: Chọn loại sản phẩm Xe điện
        await scrollToElementAndClick(driver, TEST_LOCATORS.productTypeElectricCar);
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 4: Nhập thông tin cơ bản
        await clearInput(driver, TEST_LOCATORS.titleInput);
        (await scrollToElement(driver, TEST_LOCATORS.titleInput)).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        await clearInput(driver, TEST_LOCATORS.priceInput);
        (await scrollToElement(driver, TEST_LOCATORS.priceInput)).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        await clearInput(driver, TEST_LOCATORS.locationInput);
        (await scrollToElement(driver, TEST_LOCATORS.locationInput)).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep1);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        await driver.sleep(3000);

        // Bước 5: Nhập thông số kỹ thuật
        await clearInput(driver, TEST_LOCATORS.brandInput);
        (await scrollToElement(driver, TEST_LOCATORS.brandInput)).sendKeys(data.brand);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        await clearInput(driver, TEST_LOCATORS.modelInput);
        (await scrollToElement(driver, TEST_LOCATORS.modelInput)).sendKeys(data.model);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        (await scrollToElement(driver, TEST_LOCATORS.batteryCapacityInput)).sendKeys(data.batteryCapacity);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

        await clearInput(driver, TEST_LOCATORS.sohInput);
        (await scrollToElement(driver, TEST_LOCATORS.sohInput)).sendKeys(data.soh);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        (await scrollToElement(driver, TEST_LOCATORS.chargeCountInput)).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        (await scrollToElement(driver, TEST_LOCATORS.yearOfManufactureInput)).sendKeys(data.yearOfManufacture);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionDropdown);
        await driver.sleep(3000);
        await scrollToElementAndClick(driver, TEST_LOCATORS.conditionOption(data.condition));
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        (await scrollToElement(driver, TEST_LOCATORS.kilometersInput)).sendKeys(data.kilometers);
        writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep2);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        // Bước 6: Upload 5 ảnh sản phẩm hợp lệ
        await driver.wait(until.elementLocated(By.css('input[type="file"]')), 10000);
        
        // Upload 5 ảnh sản phẩm
        for (let i = 0; i < data.productImages.length; i++) {
            await uploadImage(driver, data.productImages[i], 'product');
            await driver.sleep(2000);
            writeLog(`✅ Đã tải lên ảnh sản phẩm ${i + 1}/5`);
        }
        
        // Upload 1 ảnh SOH hợp lệ
        await uploadImage(driver, data.productImage, 'soh');
        await driver.sleep(2000);
        writeLog('✅ Đã tải lên 1 ảnh SOH');

        // Bước 7: Click Tiếp theo (Bước 3)
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep3);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 3)');

        await driver.sleep(3000);

        // Bước 8: Chọn gói tin
        await scrollToElementAndClick(driver, TEST_LOCATORS.luxuryPackage);
        writeLog('✅ Đã chọn gói Luxury');

        // Bước 9: Nhấn Gửi duyệt
        await scrollToElementAndClick(driver, TEST_LOCATORS.submitButton);
        writeLog('✅ Đã nhấn Gửi để duyệt');

        // Bước 10: Kiểm tra thông báo thành công
        let toast = await driver.wait(
            until.elementLocated(By.xpath("//div[contains(@class,'opacity-90')]")),
            5000
        );

        let actual = (await toast.getText()).trim();
        let expected = "Bài đăng đã được gửi và đang chờ duyệt";

        writeLog(`📌 Actual (thực tế): ${actual}`);
        writeLog(`📌 Expected (mong đợi): ${expected}`);

        if (!actual.includes(expected)) {
            throw new Error(`Sai message. Actual: "${actual}"`);
        }

        // ===== PASS =====
        writeResult(id, name, 'PASSED');
        return true;

    } catch (error) {
        writeLog(`❌ Lỗi trong test case ${id}: ${error.message}`);
        writeResult(id, name, 'FAILED', error.message);
        return false;
    }
}

//TB26 Tiêu đề >200
async function testTitleTooLong(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Điều hướng đến trang chủ sau khi đăng nhập
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 1: Chọn chức năng Đăng tin
        await scrollToElementAndClick(driver, TEST_LOCATORS.createPostButton);
        writeLog('✅ Đã click Đăng tin');

        // Bước 2: Chọn loại sản phẩm "Xe điện"
        await scrollToElementAndClick(driver, TEST_LOCATORS.productTypeElectricCar);
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 3: Nhập tiêu đề dài > 200 ký tự
        await clearInput(driver, TEST_LOCATORS.titleInput);
        (await scrollToElement(driver, TEST_LOCATORS.titleInput)).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề dài: ${data.title.length} ký tự`);

        // Nhập mô tả
        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        (await scrollToElement(driver, TEST_LOCATORS.descriptionTextarea)).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        // Nhập giá
        await clearInput(driver, TEST_LOCATORS.priceInput);
        (await scrollToElement(driver, TEST_LOCATORS.priceInput)).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        // Nhập địa điểm
        await clearInput(driver, TEST_LOCATORS.locationInput);
        (await scrollToElement(driver, TEST_LOCATORS.locationInput)).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        // Bước 4: Click button Tiếp theo
        await scrollToElementAndClick(driver, TEST_LOCATORS.nextButtonStep1);
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // Kiểm tra tiêu đề chỉ còn 200 ký tự
        const titleValue = await (await scrollToElement(driver, TEST_LOCATORS.titleInput)).getAttribute('value');
        writeLog(`📌 Giá trị tiêu đề sau khi nhấn Tiếp theo: ${titleValue.length} ký tự`);

        if (titleValue.length !== 200) {
            throw new Error(`Tiêu đề không được cắt xuống 200 ký tự. Độ dài hiện tại: ${titleValue.length}`);
        }

        writeLog('✅ Tiêu đề đã được cắt xuống đúng 200 ký tự');

        // ===== PASS =====
        writeResult(id, name, "PASSED");
        return true;

    } catch (error) {
        writeLog(`❌ Lỗi trong test case ${id}: ${error.message}`);
        writeResult(id, name, 'FAILED', error.message);
        return false;
    }
}


// Hàm chạy test case

async function runTestCase(driver, tc) {
    if (tc.id === 'TB01') {
        return await testCreateValidElectricCarPost(driver, tc);
    } else if (tc.id === 'TB02') {
        return await testCreateValidBatteryPost(driver, tc);
    } else if (tc.id === 'TB03') {
        return await testCreateWithOnlyRequiredFields(driver, tc);
    } else if (tc.id === 'TB04') {
        return await testCreateWithoutProductType(driver, tc);
    } else if (tc.id === 'TB05') {
        return await testCreateWithEmptyTitle(driver, tc);
    } else if (tc.id === 'TB06') {
        return await testCreateWithEmptyDescription(driver, tc);
    } else if (tc.id === 'TB07') {
        return await testCreateWithInvalidDescription(driver, tc);
    } else if (tc.id === 'TB08') {
        return await testCreateWithEmptyPrice(driver, tc);
    } else if (tc.id === 'TB09') {
        return await testCreateWithInvalidPrice(driver, tc);
    } else if (tc.id === 'TB10') {
        return await testCreateWithEmptyLocation(driver, tc);
    } else if (tc.id === 'TB11') {
        return await testCreateWithEmptyBrand(driver, tc);
    } else if (tc.id === 'TB12') {
        return await testCreateWithEmptyModel(driver, tc);
    } else if (tc.id === 'TB13') {
        return await testCreateWithEmptyBatteryCapacity(driver, tc);
    } else if (tc.id === 'TB14') {
        return await testCreateWithInvalidBatteryCapacity(driver, tc);
    } else if (tc.id === 'TB15') {
        return await testCreateWithEmptyYearOfManufacture(driver, tc);
    } else if (tc.id === 'TB16') {
        return await testCreateWithInvalidYearOfManufacture(driver, tc);
    } else if (tc.id === 'TB17') {
        return await testCreateWithEmptyKilometers(driver, tc);
    } else if (tc.id === 'TB18') {
        return await testCreateWithEmptyKilometers(driver, tc);
    } else if (tc.id === 'TB19') {
        return await testCreateWithInvalidKilometers(driver, tc);
    } else if (tc.id === 'TB20') {
        return await testCreateWithEmptyProductImage(driver, tc);
    } else if (tc.id === 'TB21') {
        return await testCreateWithEmptySohImage(driver, tc);
    } else if (tc.id === 'TB22' || tc.id === 'TB22a') {
        return await testCreateWithAIPriceRecommendation(driver, tc);
    } else if (tc.id === 'TB23') {
        return await testCreateWithEmptyPackage(driver, tc);
    } else if (tc.id === 'TB24') {
        return await testCreateDraftPost(driver, tc);
    } else if (tc.id === 'TB25') {
        return await testCreateValidAndDraft(driver, tc);
    } else if (tc.id === 'TB26') {
        return await testTitleTooLong(driver, tc);
    } else if (tc.id === 'TB27') {
        return await testDescriptionTooLong(driver, tc);
    } else if (tc.id === 'TB28') {
        return await testUploadInvalidProductImage(driver, tc);
    } else if (tc.id === 'TB29') {
        return await testUploadImageOver5MB(driver, tc);
    } else if (tc.id === 'TB30') {
        return await testUploadInvalidSohImage(driver, tc);
    } else if (tc.id === 'TB31') {
        return await testUploadMax5ProductImages(driver, tc);
    } else if (tc.id === 'TB32') {
        return await testUploadMax5SohImages(driver, tc);
    } 
  
    return 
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
        const loginResult = await login(driver);
        if (!loginResult) {
            writeLog('❌ Đăng nhập thất bại - dừng test');
            return;
        }

        // Chạy từng test case (chỉ tính những test đã triển khai)
        for (const tc of TEST_CASES) {
            let result = null;
            if (
                tc.id === 'TB01' ||
                tc.id === 'TB02' ||
                tc.id === 'TB03' ||
                tc.id === 'TB04' ||
                tc.id === 'TB05' ||
                tc.id === 'TB06' ||
                tc.id === 'TB07' ||
                tc.id === 'TB08' ||
                tc.id === 'TB09' ||
                tc.id === 'TB10' ||
                tc.id === 'TB11' ||
                tc.id === 'TB12' ||
                tc.id === 'TB13' ||
                tc.id === 'TB14' ||
                tc.id === 'TB15' ||
                tc.id === 'TB16' ||
                tc.id === 'TB17' ||
                tc.id === 'TB18' ||
                tc.id === 'TB19' ||
                tc.id === 'TB20' ||
                tc.id === 'TB21' ||
                tc.id === 'TB22' || 
                tc.id === 'TB23' ||
                tc.id === 'TB24' || 
                tc.id === 'TB25' ||
                tc.id === 'TB26' ||
                tc.id === 'TB27' ||
                tc.id === 'TB28' ||
                tc.id === 'TB29' ||
                tc.id === 'TB30' 
            ) {
                totalTests++;
                result = await runTestCase(driver, tc);
            } else {
                writeLog(`ℹ️ Bỏ qua test ${tc.id} (${tc.name})`);
            }

            if (result === true) passedCount++;
            else if (result === false) failedCount++;

            await driver.sleep(3000);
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
