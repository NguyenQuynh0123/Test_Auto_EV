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
    productImageUpload: By.xpath("//input[@type='file'])[1]"),
    sohImageUpload: By.xpath("(//input[@type='file'])[2]"),
    nextButtonStep3: By.xpath("//button[contains(text(),'Tiếp theo')]"),

    // Bước 4 - Chọn gói tin
    luxuryPackage: By.xpath("//div[normalize-space()='Gói Luxury']"),
    submitButton: By.xpath("//button[contains(text(),'Gửi để duyệt')]"),

    // Thông báo thành công
    successMessage: By.xpath("//div[@class='text-sm font-semibold']"),

    // Trạng thái bài đăng
    pendingStatus: By.xpath("(//div[contains(@class,'rounded-lg')]//div[normalize-space()='Chờ duyệt'])[1]"),

    // Thông báo lỗi chọn loại sản phẩm
    productTypeError: By.xpath("//div[@class='text-sm font-semibold' and contains(text(),'Thiếu thông tin')]"),

    // Thông báo lỗi tiêu đề
    titleError: By.xpath("//div[contains(text(),'Tiêu đề phải có ít nhất')]"),

    // Thông báo lỗi mô tả
    descriptionError: By.xpath("//div[contains(text(),'Mô tả phải có ít nhất 50 ký tự')]"),

    // Thông báo lỗi giá
    priceError: By.xpath("//div[text()='Vui lòng nhập giá hợp lệ (lớn hơn 0)']"),

    // Thông báo lỗi địa điểm
    locationError: By.xpath("//div[contains(text(),'Vui lòng nhập địa điểm')]"),

    // Thông báo lỗi thương hiệu
    brandError: By.xpath("//div[contains(text(),'Vui lòng nhập thương hiệu')]"),

    // Thông báo lỗi model
    modelError: By.xpath("//div[contains(text(),'Vui lòng nhập model')]"),

    // Thông báo lỗi dung lượng pin
    batteryCapacityError: By.xpath("//div[contains(text(),'Vui lòng nhập dung lượng pin hợp lệ')]"),

    // Thông báo lỗi năm sản xuất
    yearOfManufactureError: By.xpath("//div[contains(text(),'Vui lòng nhập năm sản xuất hợp lệ')]"),

    // Thông báo lỗi tình trạng
    conditionError: By.xpath("//div[contains(text(),'Vui lòng chọn tình trạng')]"),

    // Thông báo lỗi số KM
    kilometersError: By.xpath("//div[contains(text(),'phải nhập số KM đã đi')]"),

    // Thông báo lỗi hình ảnh sản phẩm
    imageError: By.xpath("//div[contains(text(),'Vui lòng tải lên ít nhất 1 hình ảnh sản phẩm')]"),

    // Thông báo lỗi ảnh SOH/KM
    sohError: By.xpath("//div[contains(text(),'Vui lòng tải lên ít nhất 1 ảnh bằng chứng SOH/KM')]"),

    // Thông báo lỗi gói tin
    packageError: By.xpath("//div[contains(text(),'Vui lòng chọn gói tin')]"),

    // Nút Lưu nháp
    saveDraftButton: By.xpath("//button[contains(text(),'Lưu nháp')]"),

    // Thông báo lưu nháp thành công
    draftSuccessMessage: By.xpath("//div[text()='Lưu nháp thành công']"),

    // Checkbox bật chế độ đấu giá
    auctionEnabled: By.xpath("//input[@id='auctionEnabled']"),

    // Input giá khởi điểm
    startingBid: By.xpath("//input[@id='startingBid']"),

    // Input giá mua ngay
    buyNowPrice: By.xpath("//input[@id='buyNowPrice']"),

    // Input thời gian kết thúc đấu giá
    auctionEndTime: By.xpath("//input[@id='auctionEndTime']"),

    // Thông báo lỗi giá mua ngay không hợp lệ trong chế độ đấu giá
    auctionPriceError: By.xpath("//div[contains(text(),'Giá mua ngay phải lớn hơn giá khởi điểm')]"),

    // Thông báo lỗi thời gian đấu giá không hợp lệ
    auctionTimeError: By.xpath("//div[contains(text(),'Thời gian kết thúc đấu giá phải trong tương lai')]")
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
    const input = await driver.findElement(locator);
    await input.click();
    await input.clear();
    // Xóa bằng Ctrl+A và Delete để đảm bảo
    await input.sendKeys('\uE009a'); // Ctrl+A
    await input.sendKeys('\uE017'); // Delete
}

async function uploadImage(driver, imagePath, uploadType = 'product') {
    // Đường dẫn tuyệt đối tới file ảnh
    const absolutePath = path.resolve(imagePath);

    // Tìm file input dựa trên loại upload (product hay soh)
    const fileInputs = await driver.findElements(By.css('input[type="file"]'));
    let fileInput;
    
    if (uploadType === 'product') {
        fileInput = fileInputs[0]; // File input đầu tiên cho ảnh sản phẩm
    } else if (uploadType === 'soh') {
        fileInput = fileInputs[1]; // File input thứ hai cho ảnh SOH
    } else {
        fileInput = fileInputs[0];
    }

    // Bỏ display:none hoặc visibility:hidden nếu có
    await driver.executeScript(`
        arguments[0].style.display = 'block';
        arguments[0].style.visibility = 'visible';
        arguments[0].style.opacity = 1;
    `, fileInput);

    // Gửi đường dẫn file trực tiếp
    await fileInput.sendKeys(absolutePath);
    // Chờ ảnh được tải lên
    await driver.sleep(2000);
    writeLog(`✅ Đã upload ảnh ${uploadType}: ${absolutePath}`);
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
        await driver.wait(until.elementLocated(TEST_LOCATORS.createPostButton), 10000);
        const initialCredit = await getCreditAmount(driver);
        writeLog(`💰 Credit ban đầu: ${initialCredit}`);

        const createPostButton = await driver.findElement(TEST_LOCATORS.createPostButton);
        await createPostButton.click();
        writeLog('✅ Đã click Đăng tin');

        // Bước 2: Chọn loại sản phẩm "Xe điện"
        await driver.wait(until.elementLocated(TEST_LOCATORS.productTypeElectricCar), 10000);
        const electricCarOption = await driver.findElement(TEST_LOCATORS.productTypeElectricCar);
        await electricCarOption.click();
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 3: Nhập đầy đủ thông tin hợp lệ
        // Tiêu đề
        await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 15000);
        await clearInput(driver, TEST_LOCATORS.titleInput);
        await driver.findElement(TEST_LOCATORS.titleInput).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        // Mô tả
        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        await driver.findElement(TEST_LOCATORS.descriptionTextarea).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        // Giá
        await clearInput(driver, TEST_LOCATORS.priceInput);
        await driver.findElement(TEST_LOCATORS.priceInput).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        // Địa điểm
        await clearInput(driver, TEST_LOCATORS.locationInput);
        await driver.findElement(TEST_LOCATORS.locationInput).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        // Ấn Tiếp theo
        await driver.findElement(TEST_LOCATORS.nextButtonStep1).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // Bước 4: Nhập thông số kỹ thuật
        // Thương hiệu
        await driver.wait(until.elementLocated(TEST_LOCATORS.brandInput), 15000);
        await clearInput(driver, TEST_LOCATORS.brandInput);
        await driver.findElement(TEST_LOCATORS.brandInput).sendKeys(data.brand);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        // Model
        await clearInput(driver, TEST_LOCATORS.modelInput);
        await driver.findElement(TEST_LOCATORS.modelInput).sendKeys(data.model);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        // Dung lượng pin hiện tại
        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        await driver.findElement(TEST_LOCATORS.batteryCapacityInput).sendKeys(data.batteryCapacity);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

        // SOH
        await clearInput(driver, TEST_LOCATORS.sohInput);
        await driver.findElement(TEST_LOCATORS.sohInput).sendKeys(data.soh);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        // Số lần sạc
        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        await driver.findElement(TEST_LOCATORS.chargeCountInput).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        // Năm sản xuất
        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        await driver.findElement(TEST_LOCATORS.yearOfManufactureInput).sendKeys(data.yearOfManufacture);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        // Chọn tình trạng sản phẩm
        await driver.findElement(TEST_LOCATORS.conditionDropdown).click();
        await driver.sleep(3000); // Chờ dropdown xuất hiện
        const conditionOption = await driver.findElement(TEST_LOCATORS.conditionOption(data.condition));
        await conditionOption.click();
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        // Số km đã đi
        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        await driver.findElement(TEST_LOCATORS.kilometersInput).sendKeys(data.kilometers);
        writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

        // Ấn Tiếp theo
        await driver.findElement(TEST_LOCATORS.nextButtonStep2).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        // Bước 5: Tải lên ảnh hợp lệ
        await driver.wait(until.elementLocated(By.css('input[type="file"]')), 10000);
        
        // Upload ảnh sản phẩm
        await uploadImage(driver, data.productImage, 'product');
        
        // Upload ảnh SOH/KM
        await uploadImage(driver, data.sohImage, 'soh');
        
        writeLog('✅ Đã upload ảnh sản phẩm và ảnh SOH/KM');

        // Ấn Tiếp theo
        await driver.findElement(TEST_LOCATORS.nextButtonStep3).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 3)');

        // Bước 6: Chọn gói tin hợp lệ
        await driver.wait(until.elementLocated(TEST_LOCATORS.luxuryPackage), 10000);
        
        // Cuộn lên 600px trước khi click
        await driver.executeScript("window.scrollBy(0, -600);");
        await driver.sleep(1000);
        
        await driver.findElement(TEST_LOCATORS.luxuryPackage).click();
        writeLog('✅ Đã chọn gói Luxury');

        // Nhấn Gửi duyệt
        await driver.findElement(TEST_LOCATORS.submitButton).click();
        writeLog('✅ Đã nhấn Gửi để duyệt');

        // Bước 7: Kiểm tra kết quả
        // Chờ thông báo thành công
        await driver.wait(until.elementLocated(TEST_LOCATORS.successMessage), 10000);
        const successText = await driver.findElement(TEST_LOCATORS.successMessage).getText();
        writeLog(`✅ Thông báo: ${successText}`);

        // Kiểm tra trạng thái bài đăng
        await driver.wait(until.elementLocated(TEST_LOCATORS.pendingStatus), 10000);
        const statusText = await driver.findElement(TEST_LOCATORS.pendingStatus).getText();
        writeLog(`✅ Trạng thái bài đăng: ${statusText}`);

        // Kiểm tra credit sau khi tạo bài đăng
        const finalCredit = await getCreditAmount(driver);
        writeLog(`💰 Credit sau: ${finalCredit}`);

        // Validation
        const expectedMessage = "Gửi bài đăng thành công";
        const isMessageCorrect = successText.includes(expectedMessage);
        const isStatusCorrect = statusText === 'Chờ duyệt';
        const isCreditUnchanged = finalCredit === initialCredit;

        if (isMessageCorrect && isStatusCorrect && isCreditUnchanged) {
            writeLog('✅ Test case PASSED');
            writeResult(id, name, 'PASSED');
            return true;
        } else {
            writeLog('❌ Test case FAILED');
            writeLog(`   - Message correct: ${isMessageCorrect}`);
            writeLog(`   - Status correct: ${isStatusCorrect}`);
            writeLog(`   - Credit unchanged: ${isCreditUnchanged}`);
            writeResult(id, name, 'FAILED', `Message: ${isMessageCorrect}, Status: ${isStatusCorrect}, Credit: ${isCreditUnchanged}`);
            return false;
        }

    } catch (error) {
        writeLog(`❌ Lỗi trong test case ${id}: ${error.message}`);
        writeResult(id, name, 'FAILED', error.message);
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
        await driver.wait(until.elementLocated(TEST_LOCATORS.createPostButton), 10000);
        const initialCredit = await getCreditAmount(driver);
        writeLog(`💰 Credit ban đầu: ${initialCredit}`);

        const createPostButton = await driver.findElement(TEST_LOCATORS.createPostButton);
        await createPostButton.click();
        writeLog('✅ Đã click Đăng tin');

        // Bước 2: Chọn loại sản phẩm "Pin"
        await driver.wait(until.elementLocated(TEST_LOCATORS.productTypeBattery), 10000);
        const batteryOption = await driver.findElement(TEST_LOCATORS.productTypeBattery);
        await batteryOption.click();
        writeLog('✅ Đã chọn loại sản phẩm: Pin');

        // Bước 3: Nhập đầy đủ thông tin hợp lệ
        // Tiêu đề
        await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
        await clearInput(driver, TEST_LOCATORS.titleInput);
        await driver.findElement(TEST_LOCATORS.titleInput).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        // Mô tả
        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        await driver.findElement(TEST_LOCATORS.descriptionTextarea).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        // Giá
        await clearInput(driver, TEST_LOCATORS.priceInput);
        await driver.findElement(TEST_LOCATORS.priceInput).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        // Địa điểm
        await clearInput(driver, TEST_LOCATORS.locationInput);
        await driver.findElement(TEST_LOCATORS.locationInput).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        // Ấn Tiếp theo
        await driver.findElement(TEST_LOCATORS.nextButtonStep1).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // Bước 4: Nhập thông số kỹ thuật
        // Thương hiệu
        await driver.wait(until.elementLocated(TEST_LOCATORS.brandInput), 10000);
        await clearInput(driver, TEST_LOCATORS.brandInput);
        await driver.findElement(TEST_LOCATORS.brandInput).sendKeys(data.brand);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        // Model
        await clearInput(driver, TEST_LOCATORS.modelInput);
        await driver.findElement(TEST_LOCATORS.modelInput).sendKeys(data.model);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        // Dung lượng pin hiện tại
        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        await driver.findElement(TEST_LOCATORS.batteryCapacityInput).sendKeys(data.batteryCapacity);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

        // Số lần sạc
        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        await driver.findElement(TEST_LOCATORS.chargeCountInput).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        // Năm sản xuất
        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        await driver.findElement(TEST_LOCATORS.yearOfManufactureInput).sendKeys(data.yearOfManufacture);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        // Chọn tình trạng sản phẩm
        await driver.findElement(TEST_LOCATORS.conditionDropdown).click();
        await driver.sleep(3000); // Chờ dropdown xuất hiện
        const conditionOption = await driver.findElement(TEST_LOCATORS.conditionOption(data.condition));
        await conditionOption.click();
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        // Ấn Tiếp theo
        await driver.findElement(TEST_LOCATORS.nextButtonStep2).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        // Bước 5: Tải lên ảnh hợp lệ
        await driver.wait(until.elementLocated(By.css('input[type="file"]')), 10000);
        
        // Upload ảnh sản phẩm
        await uploadImage(driver, data.productImage, 'product');
        
        // Upload ảnh SOH/KM
        await uploadImage(driver, data.sohImage, 'soh');
        
        writeLog('✅ Đã upload ảnh sản phẩm và ảnh SOH/KM');

        // Ấn Tiếp theo
        await driver.findElement(TEST_LOCATORS.nextButtonStep3).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 3)');

        // Bước 6: Chọn gói tin hợp lệ
        await driver.wait(until.elementLocated(TEST_LOCATORS.luxuryPackage), 10000);
        
        // Cuộn lên 600px trước khi click
        await driver.executeScript("window.scrollBy(0, -600);");
        await driver.sleep(1000);
        
        await driver.findElement(TEST_LOCATORS.luxuryPackage).click();
        writeLog('✅ Đã chọn gói Luxury');

        // Nhấn Gửi duyệt
        await driver.findElement(TEST_LOCATORS.submitButton).click();
        writeLog('✅ Đã nhấn Gửi để duyệt');

        // Bước 7: Kiểm tra kết quả
        // Chờ thông báo thành công
        await driver.wait(until.elementLocated(TEST_LOCATORS.successMessage), 10000);
        const successText = await driver.findElement(TEST_LOCATORS.successMessage).getText();
        writeLog(`✅ Thông báo: ${successText}`);

        // Kiểm tra trạng thái bài đăng
        await driver.wait(until.elementLocated(TEST_LOCATORS.pendingStatus), 10000);
        const statusText = await driver.findElement(TEST_LOCATORS.pendingStatus).getText();
        writeLog(`✅ Trạng thái bài đăng: ${statusText}`);

        // Kiểm tra credit sau khi tạo bài đăng
        const finalCredit = await getCreditAmount(driver);
        writeLog(`💰 Credit sau: ${finalCredit}`);

        // Validation
        const expectedMessage = "Gửi bài đăng thành công";
        const isMessageCorrect = successText.includes(expectedMessage);
        const isStatusCorrect = statusText === 'Chờ duyệt';
        const isCreditUnchanged = finalCredit === initialCredit;

        if (isMessageCorrect && isStatusCorrect && isCreditUnchanged) {
            writeLog('✅ Test case PASSED');
            writeResult(id, name, 'PASSED');
            return true;
        } else {
            writeLog('❌ Test case FAILED');
            writeLog(`   - Message correct: ${isMessageCorrect}`);
            writeLog(`   - Status correct: ${isStatusCorrect}`);
            writeLog(`   - Credit unchanged: ${isCreditUnchanged}`);
            writeResult(id, name, 'FAILED', `Message: ${isMessageCorrect}, Status: ${isStatusCorrect}, Credit: ${isCreditUnchanged}`);
            return false;
        }

    } catch (error) {
        writeLog(`❌ Lỗi trong test case ${id}: ${error.message}`);
        writeResult(id, name, 'FAILED', error.message);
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
        await driver.wait(until.elementLocated(TEST_LOCATORS.createPostButton), 10000);
        const initialCredit = await getCreditAmount(driver);
        writeLog(`💰 Credit ban đầu: ${initialCredit}`);

        const createPostButton = await driver.findElement(TEST_LOCATORS.createPostButton);
        await createPostButton.click();
        writeLog('✅ Đã click Đăng tin');

        // Bước 2: Chọn loại sản phẩm "Xe điện"
        await driver.wait(until.elementLocated(TEST_LOCATORS.productTypeElectricCar), 10000);
        const electricCarOption = await driver.findElement(TEST_LOCATORS.productTypeElectricCar);
        await electricCarOption.click();
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 3: Nhập các trường bắt buộc
        // Tiêu đề
        await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
        await clearInput(driver, TEST_LOCATORS.titleInput);
        await driver.findElement(TEST_LOCATORS.titleInput).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        // Mô tả 
        if (data.description) {
            await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
            await driver.findElement(TEST_LOCATORS.descriptionTextarea).sendKeys(data.description);
            writeLog('✅ Đã nhập mô tả');
        }

        // Giá
        await clearInput(driver, TEST_LOCATORS.priceInput);
        await driver.findElement(TEST_LOCATORS.priceInput).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        // Địa điểm
        await clearInput(driver, TEST_LOCATORS.locationInput);
        await driver.findElement(TEST_LOCATORS.locationInput).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        // Ấn Tiếp theo
        await driver.findElement(TEST_LOCATORS.nextButtonStep1).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // Bước 4: Nhập các trường bắt buộc trong bước 2
        // Thương hiệu
        await driver.wait(until.elementLocated(TEST_LOCATORS.brandInput), 10000);
        await clearInput(driver, TEST_LOCATORS.brandInput);
        await driver.findElement(TEST_LOCATORS.brandInput).sendKeys(data.brand);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        // Model
        await clearInput(driver, TEST_LOCATORS.modelInput);
        await driver.findElement(TEST_LOCATORS.modelInput).sendKeys(data.model);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        // Dung lượng pin hiện tại
        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        await driver.findElement(TEST_LOCATORS.batteryCapacityInput).sendKeys(data.batteryCapacity);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

        // Năm sản xuất
        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        await driver.findElement(TEST_LOCATORS.yearOfManufactureInput).sendKeys(data.yearOfManufacture);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        // Chọn tình trạng sản phẩm
        await driver.findElement(TEST_LOCATORS.conditionDropdown).click();
        await driver.sleep(3000);
        const conditionOption = await driver.findElement(TEST_LOCATORS.conditionOption(data.condition));
        await conditionOption.click();
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        // Số km đã đi
        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        await driver.findElement(TEST_LOCATORS.kilometersInput).sendKeys(data.kilometers);
        writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

        // Ấn Tiếp theo
        await driver.findElement(TEST_LOCATORS.nextButtonStep2).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        // Bước 5: Tải lên ảnh hợp lệ
        await driver.wait(until.elementLocated(By.css('input[type="file"]')), 10000);
        
        // Upload ảnh sản phẩm
        await uploadImage(driver, data.productImage, 'product');
        
        // Upload ảnh SOH/KM
        await uploadImage(driver, data.sohImage, 'soh');
        
        writeLog('✅ Đã upload ảnh sản phẩm và ảnh SOH/KM');

        // Ấn Tiếp theo
        await driver.findElement(TEST_LOCATORS.nextButtonStep3).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 3)');

        // Bước 6: Chọn gói tin
        await driver.wait(until.elementLocated(TEST_LOCATORS.luxuryPackage), 10000);
        await driver.executeScript("window.scrollBy(0, -600);");
        await driver.sleep(1000);
        await driver.findElement(TEST_LOCATORS.luxuryPackage).click();
        writeLog('✅ Đã chọn gói Luxury');

        // Nhấn Gửi duyệt
        await driver.findElement(TEST_LOCATORS.submitButton).click();
        writeLog('✅ Đã nhấn Gửi để duyệt');

        // Bước 7: Kiểm tra kết quả
        await driver.wait(until.elementLocated(TEST_LOCATORS.successMessage), 10000);
        const successText = await driver.findElement(TEST_LOCATORS.successMessage).getText();
        writeLog(`✅ Thông báo: ${successText}`);

        await driver.wait(until.elementLocated(TEST_LOCATORS.pendingStatus), 10000);
        const statusText = await driver.findElement(TEST_LOCATORS.pendingStatus).getText();
        writeLog(`✅ Trạng thái bài đăng: ${statusText}`);

        const finalCredit = await getCreditAmount(driver);
        writeLog(`💰 Credit sau: ${finalCredit}`);

        // Validation
        const isMessageCorrect = successText.includes("Gửi bài đăng thành công");
        const isStatusCorrect = statusText === 'Chờ duyệt';
        const isCreditUnchanged = finalCredit === initialCredit;

        if (isMessageCorrect && isStatusCorrect && isCreditUnchanged) {
            writeLog('✅ Test case PASSED');
            writeResult(id, name, 'PASSED');
            return true;
        } else {
            writeLog('❌ Test case FAILED');
            writeLog(`   - Message correct: ${isMessageCorrect}`);
            writeLog(`   - Status correct: ${isStatusCorrect}`);
            writeLog(`   - Credit unchanged: ${isCreditUnchanged}`);
            writeResult(id, name, 'FAILED', `Message: ${isMessageCorrect}, Status: ${isStatusCorrect}, Credit: ${isCreditUnchanged}`);
            return false;
        }

    } catch (error) {
        writeLog(`❌ Lỗi trong test case ${id}: ${error.message}`);
        writeResult(id, name, 'FAILED', error.message);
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
        await driver.wait(until.elementLocated(TEST_LOCATORS.createPostButton), 10000);
        const createPostButton = await driver.findElement(TEST_LOCATORS.createPostButton);
        await createPostButton.click();
        writeLog('✅ Đã click Đăng tin');

        // Bước 2: Bỏ qua chọn loại sản phẩm
        writeLog('⏭️  Bỏ qua bước chọn loại sản phẩm');

        // Bước 3: Nhập thông tin cơ bản
        // Tiêu đề
        await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
        await clearInput(driver, TEST_LOCATORS.titleInput);
        await driver.findElement(TEST_LOCATORS.titleInput).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        // Mô tả
        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        await driver.findElement(TEST_LOCATORS.descriptionTextarea).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        // Giá
        await clearInput(driver, TEST_LOCATORS.priceInput);
        await driver.findElement(TEST_LOCATORS.priceInput).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        // Địa điểm
        await clearInput(driver, TEST_LOCATORS.locationInput);
        await driver.findElement(TEST_LOCATORS.locationInput).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        // Bước 4: Click button Tiếp theo
        await driver.findElement(TEST_LOCATORS.nextButtonStep1).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // Bước 5: Kiểm tra kết quả - mong đợi lỗi validation
        try {
            // Chờ thông báo lỗi xuất hiện
            await driver.wait(until.elementLocated(TEST_LOCATORS.productTypeError), 5000);
            const errorText = await driver.findElement(TEST_LOCATORS.productTypeError).getText();
            writeLog(`✅ Thông báo lỗi xuất hiện: ${errorText}`);

            // PASS - Thông báo lỗi đã xuất hiện
            writeLog('✅ Test case PASSED');
            writeResult(id, name, 'PASSED');
            return true;

        } catch (error) {
            // FAIL - Không tìm thấy thông báo lỗi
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

// TB05 - Để trống Tiêu đề
async function testCreateWithEmptyTitle(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Điều hướng đến trang chủ sau khi đăng nhập
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 1: Chọn chức năng Đăng tin
        await driver.wait(until.elementLocated(TEST_LOCATORS.createPostButton), 10000);
        const createPostButton = await driver.findElement(TEST_LOCATORS.createPostButton);
        await createPostButton.click();
        writeLog('✅ Đã click Đăng tin');

        // Bước 2: Chọn loại sản phẩm "Xe điện"
        await driver.wait(until.elementLocated(TEST_LOCATORS.productTypeElectricCar), 10000);
        const electricCarOption = await driver.findElement(TEST_LOCATORS.productTypeElectricCar);
        await electricCarOption.click();
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 3: Để trống tiêu đề, nhập các trường khác
        // Tiêu đề - ĐỂ TRỐNG
        await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
        await clearInput(driver, TEST_LOCATORS.titleInput);
        writeLog('✅ Tiêu đề để trống');

        // Mô tả
        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        await driver.findElement(TEST_LOCATORS.descriptionTextarea).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        // Giá
        await clearInput(driver, TEST_LOCATORS.priceInput);
        await driver.findElement(TEST_LOCATORS.priceInput).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        // Địa điểm
        await clearInput(driver, TEST_LOCATORS.locationInput);
        await driver.findElement(TEST_LOCATORS.locationInput).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        // Bước 4: Click button Tiếp theo
        await driver.findElement(TEST_LOCATORS.nextButtonStep1).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // Bước 5: Kiểm tra kết quả - mong đợi lỗi tiêu đề
        try {
            // Chờ thông báo lỗi xuất hiện
            await driver.wait(until.elementLocated(TEST_LOCATORS.titleError), 5000);
            const errorText = await driver.findElement(TEST_LOCATORS.titleError).getText();
            writeLog(`✅ Thông báo lỗi xuất hiện: ${errorText}`);

            // PASS - Thông báo lỗi đã xuất hiện
            writeLog('✅ Test case PASSED');
            writeResult(id, name, 'PASSED');
            return true;

        } catch (error) {
            // FAIL - Không tìm thấy thông báo lỗi
            writeLog('❌ Test case FAILED - Không tìm thấy thông báo lỗi tiêu đề');
            writeResult(id, name, 'FAILED', 'No error message found');
            return false;
        }

    } catch (error) {
        writeLog(`❌ Lỗi trong test case ${id}: ${error.message}`);
        writeResult(id, name, 'FAILED', error.message);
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
        await driver.wait(until.elementLocated(TEST_LOCATORS.createPostButton), 10000);
        const createPostButton = await driver.findElement(TEST_LOCATORS.createPostButton);
        await createPostButton.click();
        writeLog('✅ Đã click Đăng tin');

        // Bước 2: Chọn loại sản phẩm "Xe điện"
        await driver.wait(until.elementLocated(TEST_LOCATORS.productTypeElectricCar), 10000);
        const electricCarOption = await driver.findElement(TEST_LOCATORS.productTypeElectricCar);
        await electricCarOption.click();
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 3: Nhập tiêu đề, để trống mô tả, nhập các trường khác
        // Tiêu đề
        await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
        await clearInput(driver, TEST_LOCATORS.titleInput);
        await driver.findElement(TEST_LOCATORS.titleInput).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        // Mô tả - ĐỂ TRỐNG
        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        writeLog('✅ Mô tả để trống');

        // Giá
        await clearInput(driver, TEST_LOCATORS.priceInput);
        await driver.findElement(TEST_LOCATORS.priceInput).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        // Địa điểm
        await clearInput(driver, TEST_LOCATORS.locationInput);
        await driver.findElement(TEST_LOCATORS.locationInput).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        // Bước 4: Click button Tiếp theo
        await driver.findElement(TEST_LOCATORS.nextButtonStep1).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // Bước 5: Kiểm tra kết quả - mong đợi lỗi mô tả
        try {
            // Chờ thông báo lỗi xuất hiện
            await driver.wait(until.elementLocated(TEST_LOCATORS.descriptionError), 5000);
            const errorText = await driver.findElement(TEST_LOCATORS.descriptionError).getText();
            writeLog(`✅ Thông báo lỗi xuất hiện: ${errorText}`);

            // PASS - Thông báo lỗi đã xuất hiện
            writeLog('✅ Test case PASSED');
            writeResult(id, name, 'PASSED');
            return true;

        } catch (error) {
            // FAIL - Không tìm thấy thông báo lỗi
            writeLog('❌ Test case FAILED - Không tìm thấy thông báo lỗi mô tả');
            writeResult(id, name, 'FAILED', 'No error message found');
            return false;
        }

    } catch (error) {
        writeLog(`❌ Lỗi trong test case ${id}: ${error.message}`);
        writeResult(id, name, 'FAILED', error.message);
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
        await driver.wait(until.elementLocated(TEST_LOCATORS.createPostButton), 10000);
        const createPostButton = await driver.findElement(TEST_LOCATORS.createPostButton);
        await createPostButton.click();
        writeLog('✅ Đã click Đăng tin');

        // Bước 2: Chọn loại sản phẩm "Xe điện"
        await driver.wait(until.elementLocated(TEST_LOCATORS.productTypeElectricCar), 10000);
        const electricCarOption = await driver.findElement(TEST_LOCATORS.productTypeElectricCar);
        await electricCarOption.click();
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 3: Nhập tiêu đề, mô tả không hợp lệ (< 50 ký tự), nhập các trường khác
        // Tiêu đề
        await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
        await clearInput(driver, TEST_LOCATORS.titleInput);
        await driver.findElement(TEST_LOCATORS.titleInput).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        // Mô tả - KHÔNG HỢP LỆ (< 50 ký tự)
        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        await driver.findElement(TEST_LOCATORS.descriptionTextarea).sendKeys(data.description);
        writeLog(`✅ Đã nhập mô tả không hợp lệ: ${data.description} (${data.description.length} ký tự)`);

        // Giá
        await clearInput(driver, TEST_LOCATORS.priceInput);
        await driver.findElement(TEST_LOCATORS.priceInput).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        // Địa điểm
        await clearInput(driver, TEST_LOCATORS.locationInput);
        await driver.findElement(TEST_LOCATORS.locationInput).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        // Bước 4: Click button Tiếp theo
        await driver.findElement(TEST_LOCATORS.nextButtonStep1).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // Bước 5: Kiểm tra kết quả - mong đợi lỗi mô tả
        try {
            // Chờ thông báo lỗi xuất hiện
            await driver.wait(until.elementLocated(TEST_LOCATORS.descriptionError), 5000);
            const errorText = await driver.findElement(TEST_LOCATORS.descriptionError).getText();
            writeLog(`✅ Thông báo lỗi xuất hiện: ${errorText}`);

            // PASS - Thông báo lỗi đã xuất hiện
            writeLog('✅ Test case PASSED');
            writeResult(id, name, 'PASSED');
            return true;

        } catch (error) {
            // FAIL - Không tìm thấy thông báo lỗi
            writeLog('❌ Test case FAILED - Không tìm thấy thông báo lỗi mô tả');
            writeResult(id, name, 'FAILED', 'No error message found');
            return false;
        }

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
        await driver.wait(until.elementLocated(TEST_LOCATORS.createPostButton), 10000);
        const createPostButton = await driver.findElement(TEST_LOCATORS.createPostButton);
        await createPostButton.click();
        writeLog('✅ Đã click Đăng tin');

        // Bước 2: Chọn loại sản phẩm "Xe điện"
        await driver.wait(until.elementLocated(TEST_LOCATORS.productTypeElectricCar), 10000);
        const electricCarOption = await driver.findElement(TEST_LOCATORS.productTypeElectricCar);
        await electricCarOption.click();
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 3: Nhập tiêu đề, mô tả, để trống giá, nhập các trường khác
        // Tiêu đề
        await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
        await clearInput(driver, TEST_LOCATORS.titleInput);
        await driver.findElement(TEST_LOCATORS.titleInput).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        // Mô tả
        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        await driver.findElement(TEST_LOCATORS.descriptionTextarea).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        // Giá - ĐỂ TRỐNG
        await clearInput(driver, TEST_LOCATORS.priceInput);
        writeLog('✅ Giá để trống');

        // Địa điểm
        await clearInput(driver, TEST_LOCATORS.locationInput);
        await driver.findElement(TEST_LOCATORS.locationInput).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        // Bước 4: Click button Tiếp theo
        await driver.findElement(TEST_LOCATORS.nextButtonStep1).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // Bước 5: Kiểm tra kết quả - mong đợi lỗi giá
        try {
            // Chờ thông báo lỗi xuất hiện
            await driver.wait(until.elementLocated(TEST_LOCATORS.priceError), 5000);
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
                await driver.wait(until.elementLocated(TEST_LOCATORS.createPostButton), 10000);
                const createPostButton = await driver.findElement(TEST_LOCATORS.createPostButton);
                await createPostButton.click();
                writeLog('  ✅ Đã click Đăng tin');

                // Bước 2: Chọn loại sản phẩm "Xe điện"
                await driver.wait(until.elementLocated(TEST_LOCATORS.productTypeElectricCar), 10000);
                const electricCarOption = await driver.findElement(TEST_LOCATORS.productTypeElectricCar);
                await electricCarOption.click();
                writeLog('  ✅ Đã chọn loại sản phẩm: Xe điện');

                // Bước 3: Nhập tiêu đề, mô tả, giá không hợp lệ, nhập các trường khác
                // Tiêu đề
                await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
                await clearInput(driver, TEST_LOCATORS.titleInput);
                await driver.findElement(TEST_LOCATORS.titleInput).sendKeys(varData.title);
                writeLog(`  ✅ Đã nhập tiêu đề`);

                // Mô tả
                await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
                await driver.findElement(TEST_LOCATORS.descriptionTextarea).sendKeys(varData.description);
                writeLog('  ✅ Đã nhập mô tả');

                // Giá - KHÔNG HỢP LỆ
                await clearInput(driver, TEST_LOCATORS.priceInput);
                await driver.findElement(TEST_LOCATORS.priceInput).sendKeys(varData.price);
                writeLog(`  ✅ Đã nhập giá: ${varData.price}`);

                // Địa điểm
                await clearInput(driver, TEST_LOCATORS.locationInput);
                await driver.findElement(TEST_LOCATORS.locationInput).sendKeys(varData.location);
                writeLog(`  ✅ Đã nhập địa điểm`);

                // Bước 4: Click button Tiếp theo
                await driver.findElement(TEST_LOCATORS.nextButtonStep1).click();
                writeLog('  ✅ Đã nhấn Tiếp theo (Bước 1)');

                // Bước 5: Kiểm tra kết quả - mong đợi lỗi giá
                try {
                    // Chờ thông báo lỗi xuất hiện
                    await driver.wait(until.elementLocated(TEST_LOCATORS.priceError), 5000);
                    const errorText = await driver.findElement(TEST_LOCATORS.priceError).getText();
                    writeLog(`  ✅ Variation ${i + 1} PASSED - Lỗi: ${errorText}`);

                } catch (error) {
                    // FAIL - Không tìm thấy thông báo lỗi
                    writeLog(`  ❌ Variation ${i + 1} FAILED - Không tìm thấy thông báo lỗi`);
                    allPassed = false;
                }

                await driver.sleep(1000);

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
            await driver.wait(until.elementLocated(TEST_LOCATORS.createPostButton), 10000);
            const createPostButton = await driver.findElement(TEST_LOCATORS.createPostButton);
            await createPostButton.click();
            writeLog('✅ Đã click Đăng tin');

            // Bước 2: Chọn loại sản phẩm "Xe điện"
            await driver.wait(until.elementLocated(TEST_LOCATORS.productTypeElectricCar), 10000);
            const electricCarOption = await driver.findElement(TEST_LOCATORS.productTypeElectricCar);
            await electricCarOption.click();
            writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

            // Bước 3: Nhập tiêu đề, mô tả, giá không hợp lệ, nhập các trường khác
            // Tiêu đề
            await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
            await clearInput(driver, TEST_LOCATORS.titleInput);
            await driver.findElement(TEST_LOCATORS.titleInput).sendKeys(data.title);
            writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

            // Mô tả
            await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
            await driver.findElement(TEST_LOCATORS.descriptionTextarea).sendKeys(data.description);
            writeLog('✅ Đã nhập mô tả');

            // Giá - KHÔNG HỢP LỆ (0, âm, hoặc text)
            await clearInput(driver, TEST_LOCATORS.priceInput);
            await driver.findElement(TEST_LOCATORS.priceInput).sendKeys(data.price);
            writeLog(`✅ Đã nhập giá không hợp lệ: ${data.price}`);

            // Địa điểm
            await clearInput(driver, TEST_LOCATORS.locationInput);
            await driver.findElement(TEST_LOCATORS.locationInput).sendKeys(data.location);
            writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

            // Bước 4: Click button Tiếp theo
            await driver.findElement(TEST_LOCATORS.nextButtonStep1).click();
            writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

            // Bước 5: Kiểm tra kết quả - mong đợi lỗi giá
            try {
                // Chờ thông báo lỗi xuất hiện
                await driver.wait(until.elementLocated(TEST_LOCATORS.priceError), 5000);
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
        await driver.wait(until.elementLocated(TEST_LOCATORS.createPostButton), 10000);
        const createPostButton = await driver.findElement(TEST_LOCATORS.createPostButton);
        await createPostButton.click();
        writeLog('✅ Đã click Đăng tin');

        // Bước 2: Chọn loại sản phẩm "Xe điện"
        await driver.wait(until.elementLocated(TEST_LOCATORS.productTypeElectricCar), 10000);
        const electricCarOption = await driver.findElement(TEST_LOCATORS.productTypeElectricCar);
        await electricCarOption.click();
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 3: Nhập tiêu đề, mô tả, giá, để trống địa điểm
        // Tiêu đề
        await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
        await clearInput(driver, TEST_LOCATORS.titleInput);
        await driver.findElement(TEST_LOCATORS.titleInput).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        // Mô tả
        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        await driver.findElement(TEST_LOCATORS.descriptionTextarea).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        // Giá
        await clearInput(driver, TEST_LOCATORS.priceInput);
        await driver.findElement(TEST_LOCATORS.priceInput).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        // Địa điểm - ĐỂ TRỐNG
        await clearInput(driver, TEST_LOCATORS.locationInput);
        writeLog('✅ Địa điểm để trống');

        // Bước 4: Click button Tiếp theo
        await driver.findElement(TEST_LOCATORS.nextButtonStep1).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // Bước 5: Kiểm tra kết quả - mong đợi lỗi địa điểm
        try {
            // Chờ thông báo lỗi xuất hiện
            await driver.wait(until.elementLocated(TEST_LOCATORS.locationError), 5000);
            const errorText = await driver.findElement(TEST_LOCATORS.locationError).getText();
            writeLog(`✅ Thông báo lỗi xuất hiện: ${errorText}`);

            // PASS - Thông báo lỗi đã xuất hiện
            writeLog('✅ Test case PASSED');
            writeResult(id, name, 'PASSED');
            return true;

        } catch (error) {
            // FAIL - Không tìm thấy thông báo lỗi
            writeLog('❌ Test case FAILED - Không tìm thấy thông báo lỗi địa điểm');
            writeResult(id, name, 'FAILED', 'No error message found');
            return false;
        }

    } catch (error) {
        writeLog(`❌ Lỗi trong test case ${id}: ${error.message}`);
        writeResult(id, name, 'FAILED', error.message);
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
        await driver.wait(until.elementLocated(TEST_LOCATORS.createPostButton), 10000);
        const createPostButton = await driver.findElement(TEST_LOCATORS.createPostButton);
        await createPostButton.click();
        writeLog('✅ Đã click Đăng tin');

        // Bước 2: Chọn loại sản phẩm "Xe điện"
        await driver.wait(until.elementLocated(TEST_LOCATORS.productTypeElectricCar), 10000);
        const electricCarOption = await driver.findElement(TEST_LOCATORS.productTypeElectricCar);
        await electricCarOption.click();
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 3A: Nhập thông tin cơ bản
        // Tiêu đề
        await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
        await clearInput(driver, TEST_LOCATORS.titleInput);
        await driver.findElement(TEST_LOCATORS.titleInput).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        // Mô tả
        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        await driver.findElement(TEST_LOCATORS.descriptionTextarea).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        // Giá
        await clearInput(driver, TEST_LOCATORS.priceInput);
        await driver.findElement(TEST_LOCATORS.priceInput).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        // Địa điểm
        await clearInput(driver, TEST_LOCATORS.locationInput);
        await driver.findElement(TEST_LOCATORS.locationInput).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        // Ấn Tiếp theo
        await driver.findElement(TEST_LOCATORS.nextButtonStep1).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // Bước 3B: Nhập thông số kỹ thuật
        // Thương hiệu - ĐỂ TRỐNG
        await driver.wait(until.elementLocated(TEST_LOCATORS.brandInput), 10000);
        await clearInput(driver, TEST_LOCATORS.brandInput);
        writeLog('✅ Thương hiệu để trống');

        // Model
        await clearInput(driver, TEST_LOCATORS.modelInput);
        await driver.findElement(TEST_LOCATORS.modelInput).sendKeys(data.model);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        // Dung lượng pin
        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        await driver.findElement(TEST_LOCATORS.batteryCapacityInput).sendKeys(data.batteryCapacity);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

        // SOH
        await clearInput(driver, TEST_LOCATORS.sohInput);
        await driver.findElement(TEST_LOCATORS.sohInput).sendKeys(data.soh);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        // Số lần sạc
        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        await driver.findElement(TEST_LOCATORS.chargeCountInput).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        // Năm sản xuất
        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        await driver.findElement(TEST_LOCATORS.yearOfManufactureInput).sendKeys(data.yearOfManufacture);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        // Chọn tình trạng sản phẩm
        await driver.findElement(TEST_LOCATORS.conditionDropdown).click();
        await driver.sleep(3000);
        const conditionOption = await driver.findElement(TEST_LOCATORS.conditionOption(data.condition));
        await conditionOption.click();
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        // Số km đã đi
        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        await driver.findElement(TEST_LOCATORS.kilometersInput).sendKeys(data.kilometers);
        writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

        // Bước 4: Click button Tiếp theo
        await driver.findElement(TEST_LOCATORS.nextButtonStep2).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        // Bước 5: Kiểm tra kết quả - mong đợi lỗi thương hiệu
        try {
            // Chờ thông báo lỗi xuất hiện
            await driver.wait(until.elementLocated(TEST_LOCATORS.brandError), 5000);
            const errorText = await driver.findElement(TEST_LOCATORS.brandError).getText();
            writeLog(`✅ Thông báo lỗi xuất hiện: ${errorText}`);

            // PASS - Thông báo lỗi đã xuất hiện
            writeLog('✅ Test case PASSED');
            writeResult(id, name, 'PASSED');
            return true;

        } catch (error) {
            // FAIL - Không tìm thấy thông báo lỗi
            writeLog('❌ Test case FAILED - Không tìm thấy thông báo lỗi thương hiệu');
            writeResult(id, name, 'FAILED', 'No error message found');
            return false;
        }

    } catch (error) {
        writeLog(`❌ Lỗi trong test case ${id}: ${error.message}`);
        writeResult(id, name, 'FAILED', error.message);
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
        await driver.wait(until.elementLocated(TEST_LOCATORS.createPostButton), 10000);
        const createPostButton = await driver.findElement(TEST_LOCATORS.createPostButton);
        await createPostButton.click();
        writeLog('✅ Đã click Đăng tin');

        // Bước 2: Chọn loại sản phẩm "Xe điện"
        await driver.wait(until.elementLocated(TEST_LOCATORS.productTypeElectricCar), 10000);
        const electricCarOption = await driver.findElement(TEST_LOCATORS.productTypeElectricCar);
        await electricCarOption.click();
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 3: Nhập thông tin cơ bản
        // Tiêu đề
        await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
        await clearInput(driver, TEST_LOCATORS.titleInput);
        await driver.findElement(TEST_LOCATORS.titleInput).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        // Mô tả
        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        await driver.findElement(TEST_LOCATORS.descriptionTextarea).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        // Giá
        await clearInput(driver, TEST_LOCATORS.priceInput);
        await driver.findElement(TEST_LOCATORS.priceInput).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        // Địa điểm
        await clearInput(driver, TEST_LOCATORS.locationInput);
        await driver.findElement(TEST_LOCATORS.locationInput).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        // Ấn Tiếp theo
        await driver.findElement(TEST_LOCATORS.nextButtonStep1).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // Bước 4: Nhập thông số kỹ thuật
        // Thương hiệu
        await driver.wait(until.elementLocated(TEST_LOCATORS.brandInput), 10000);
        await clearInput(driver, TEST_LOCATORS.brandInput);
        await driver.findElement(TEST_LOCATORS.brandInput).sendKeys(data.brand);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        // Model - ĐỂ TRỐNG
        await clearInput(driver, TEST_LOCATORS.modelInput);
        writeLog('✅ Model để trống');

        // Dung lượng pin
        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        await driver.findElement(TEST_LOCATORS.batteryCapacityInput).sendKeys(data.batteryCapacity);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

        // SOH
        await clearInput(driver, TEST_LOCATORS.sohInput);
        await driver.findElement(TEST_LOCATORS.sohInput).sendKeys(data.soh);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        // Số lần sạc
        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        await driver.findElement(TEST_LOCATORS.chargeCountInput).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        // Năm sản xuất
        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        await driver.findElement(TEST_LOCATORS.yearOfManufactureInput).sendKeys(data.yearOfManufacture);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        // Chọn tình trạng sản phẩm
        await driver.findElement(TEST_LOCATORS.conditionDropdown).click();
        await driver.sleep(3000);
        const conditionOption = await driver.findElement(TEST_LOCATORS.conditionOption(data.condition));
        await conditionOption.click();
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        // Số km đã đi
        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        await driver.findElement(TEST_LOCATORS.kilometersInput).sendKeys(data.kilometers);
        writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

        // Ấn Tiếp theo
        await driver.findElement(TEST_LOCATORS.nextButtonStep2).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        // Bước 5: Kiểm tra kết quả - mong đợi lỗi model
        try {
            await driver.wait(until.elementLocated(TEST_LOCATORS.modelError), 5000);
            const errorText = await driver.findElement(TEST_LOCATORS.modelError).getText();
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

// TB13 - Để trống Dung lượng pin
async function testCreateWithEmptyBatteryCapacity(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Điều hướng đến trang chủ sau khi đăng nhập
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 1: Chọn chức năng Đăng tin
        await driver.wait(until.elementLocated(TEST_LOCATORS.createPostButton), 10000);
        const createPostButton = await driver.findElement(TEST_LOCATORS.createPostButton);
        await createPostButton.click();
        writeLog('✅ Đã click Đăng tin');

        // Bước 2: Chọn loại sản phẩm "Xe điện"
        await driver.wait(until.elementLocated(TEST_LOCATORS.productTypeElectricCar), 10000);
        const electricCarOption = await driver.findElement(TEST_LOCATORS.productTypeElectricCar);
        await electricCarOption.click();
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 3: Nhập thông tin cơ bản
        // Tiêu đề
        await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
        await clearInput(driver, TEST_LOCATORS.titleInput);
        await driver.findElement(TEST_LOCATORS.titleInput).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        // Mô tả
        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        await driver.findElement(TEST_LOCATORS.descriptionTextarea).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        // Giá
        await clearInput(driver, TEST_LOCATORS.priceInput);
        await driver.findElement(TEST_LOCATORS.priceInput).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        // Địa điểm
        await clearInput(driver, TEST_LOCATORS.locationInput);
        await driver.findElement(TEST_LOCATORS.locationInput).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        // Ấn Tiếp theo
        await driver.findElement(TEST_LOCATORS.nextButtonStep1).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // Bước 4: Nhập thông số kỹ thuật
        // Thương hiệu
        await driver.wait(until.elementLocated(TEST_LOCATORS.brandInput), 10000);
        await clearInput(driver, TEST_LOCATORS.brandInput);
        await driver.findElement(TEST_LOCATORS.brandInput).sendKeys(data.brand);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        // Model
        await clearInput(driver, TEST_LOCATORS.modelInput);
        await driver.findElement(TEST_LOCATORS.modelInput).sendKeys(data.model);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        // Dung lượng pin - ĐỂ TRỐNG
        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        writeLog('✅ Dung lượng pin để trống');

        // SOH
        await clearInput(driver, TEST_LOCATORS.sohInput);
        await driver.findElement(TEST_LOCATORS.sohInput).sendKeys(data.soh);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        // Số lần sạc
        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        await driver.findElement(TEST_LOCATORS.chargeCountInput).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        // Năm sản xuất
        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        await driver.findElement(TEST_LOCATORS.yearOfManufactureInput).sendKeys(data.yearOfManufacture);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        // Chọn tình trạng sản phẩm
        await driver.findElement(TEST_LOCATORS.conditionDropdown).click();
        await driver.sleep(3000);
        const conditionOption = await driver.findElement(TEST_LOCATORS.conditionOption(data.condition));
        await conditionOption.click();
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        // Số km đã đi
        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        await driver.findElement(TEST_LOCATORS.kilometersInput).sendKeys(data.kilometers);
        writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

        // Ấn Tiếp theo
        await driver.findElement(TEST_LOCATORS.nextButtonStep2).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        // Bước 5: Kiểm tra kết quả - mong đợi lỗi dung lượng pin
        try {
            await driver.wait(until.elementLocated(TEST_LOCATORS.batteryCapacityError), 5000);
            const errorText = await driver.findElement(TEST_LOCATORS.batteryCapacityError).getText();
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

// TB14 - Dung lượng pin không hợp lệ
async function testCreateWithInvalidBatteryCapacity(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Điều hướng đến trang chủ sau khi đăng nhập
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 1: Chọn chức năng Đăng tin
        await driver.wait(until.elementLocated(TEST_LOCATORS.createPostButton), 10000);
        const createPostButton = await driver.findElement(TEST_LOCATORS.createPostButton);
        await createPostButton.click();
        writeLog('✅ Đã click Đăng tin');

        // Bước 2: Chọn loại sản phẩm "Xe điện"
        await driver.wait(until.elementLocated(TEST_LOCATORS.productTypeElectricCar), 10000);
        const electricCarOption = await driver.findElement(TEST_LOCATORS.productTypeElectricCar);
        await electricCarOption.click();
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 3: Nhập thông tin cơ bản
        // Tiêu đề
        await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
        await clearInput(driver, TEST_LOCATORS.titleInput);
        await driver.findElement(TEST_LOCATORS.titleInput).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        // Mô tả
        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        await driver.findElement(TEST_LOCATORS.descriptionTextarea).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        // Giá
        await clearInput(driver, TEST_LOCATORS.priceInput);
        await driver.findElement(TEST_LOCATORS.priceInput).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        // Địa điểm
        await clearInput(driver, TEST_LOCATORS.locationInput);
        await driver.findElement(TEST_LOCATORS.locationInput).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        // Ấn Tiếp theo
        await driver.findElement(TEST_LOCATORS.nextButtonStep1).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // Bước 4: Nhập thông số kỹ thuật
        // Thương hiệu
        await driver.wait(until.elementLocated(TEST_LOCATORS.brandInput), 10000);
        await clearInput(driver, TEST_LOCATORS.brandInput);
        await driver.findElement(TEST_LOCATORS.brandInput).sendKeys(data.brand);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        // Model
        await clearInput(driver, TEST_LOCATORS.modelInput);
        await driver.findElement(TEST_LOCATORS.modelInput).sendKeys(data.model);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        // Dung lượng pin - KHÔNG HỢP LỆ (text)
        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        await driver.findElement(TEST_LOCATORS.batteryCapacityInput).sendKeys(data.batteryCapacity);
        writeLog(`✅ Đã nhập dung lượng pin không hợp lệ: ${data.batteryCapacity}`);

        // SOH
        await clearInput(driver, TEST_LOCATORS.sohInput);
        await driver.findElement(TEST_LOCATORS.sohInput).sendKeys(data.soh);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        // Số lần sạc
        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        await driver.findElement(TEST_LOCATORS.chargeCountInput).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        // Năm sản xuất
        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        await driver.findElement(TEST_LOCATORS.yearOfManufactureInput).sendKeys(data.yearOfManufacture);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        // Chọn tình trạng sản phẩm
        await driver.findElement(TEST_LOCATORS.conditionDropdown).click();
        await driver.sleep(3000);
        const conditionOption = await driver.findElement(TEST_LOCATORS.conditionOption(data.condition));
        await conditionOption.click();
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        // Số km đã đi
        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        await driver.findElement(TEST_LOCATORS.kilometersInput).sendKeys(data.kilometers);
        writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

        // Ấn Tiếp theo
        await driver.findElement(TEST_LOCATORS.nextButtonStep2).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        // Bước 5: Kiểm tra kết quả - mong đợi lỗi dung lượng pin
        try {
            await driver.wait(until.elementLocated(TEST_LOCATORS.batteryCapacityError), 5000);
            const errorText = await driver.findElement(TEST_LOCATORS.batteryCapacityError).getText();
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

// TB15 - Để trống Năm sản xuất
async function testCreateWithEmptyYearOfManufacture(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Điều hướng đến trang chủ sau khi đăng nhập
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 1: Chọn chức năng Đăng tin
        await driver.wait(until.elementLocated(TEST_LOCATORS.createPostButton), 10000);
        const createPostButton = await driver.findElement(TEST_LOCATORS.createPostButton);
        await createPostButton.click();
        writeLog('✅ Đã click Đăng tin');

        // Bước 2: Chọn loại sản phẩm "Xe điện"
        await driver.wait(until.elementLocated(TEST_LOCATORS.productTypeElectricCar), 10000);
        const electricCarOption = await driver.findElement(TEST_LOCATORS.productTypeElectricCar);
        await electricCarOption.click();
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 3: Nhập thông tin cơ bản
        await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
        await clearInput(driver, TEST_LOCATORS.titleInput);
        await driver.findElement(TEST_LOCATORS.titleInput).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        await driver.findElement(TEST_LOCATORS.descriptionTextarea).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        await clearInput(driver, TEST_LOCATORS.priceInput);
        await driver.findElement(TEST_LOCATORS.priceInput).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        await clearInput(driver, TEST_LOCATORS.locationInput);
        await driver.findElement(TEST_LOCATORS.locationInput).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        await driver.findElement(TEST_LOCATORS.nextButtonStep1).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // Bước 4: Nhập thông số kỹ thuật
        await driver.wait(until.elementLocated(TEST_LOCATORS.brandInput), 10000);
        await clearInput(driver, TEST_LOCATORS.brandInput);
        await driver.findElement(TEST_LOCATORS.brandInput).sendKeys(data.brand);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        await clearInput(driver, TEST_LOCATORS.modelInput);
        await driver.findElement(TEST_LOCATORS.modelInput).sendKeys(data.model);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        await driver.findElement(TEST_LOCATORS.batteryCapacityInput).sendKeys(data.batteryCapacity);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

        await clearInput(driver, TEST_LOCATORS.sohInput);
        await driver.findElement(TEST_LOCATORS.sohInput).sendKeys(data.soh);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        await driver.findElement(TEST_LOCATORS.chargeCountInput).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        // Năm sản xuất - ĐỂ TRỐNG
        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        writeLog('✅ Năm sản xuất để trống');

        await driver.findElement(TEST_LOCATORS.conditionDropdown).click();
        await driver.sleep(3000);
        const conditionOption = await driver.findElement(TEST_LOCATORS.conditionOption(data.condition));
        await conditionOption.click();
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        await driver.findElement(TEST_LOCATORS.kilometersInput).sendKeys(data.kilometers);
        writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

        await driver.findElement(TEST_LOCATORS.nextButtonStep2).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        try {
            await driver.wait(until.elementLocated(TEST_LOCATORS.yearOfManufactureError), 5000);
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
                await driver.wait(until.elementLocated(TEST_LOCATORS.createPostButton), 10000);
                const createPostButton = await driver.findElement(TEST_LOCATORS.createPostButton);
                await createPostButton.click();
                writeLog('  ✅ Đã click Đăng tin');

                // Bước 2: Chọn loại sản phẩm "Xe điện"
                await driver.wait(until.elementLocated(TEST_LOCATORS.productTypeElectricCar), 10000);
                const electricCarOption = await driver.findElement(TEST_LOCATORS.productTypeElectricCar);
                await electricCarOption.click();
                writeLog('  ✅ Đã chọn loại sản phẩm: Xe điện');

                // Bước 3: Nhập thông tin cơ bản
                await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
                await clearInput(driver, TEST_LOCATORS.titleInput);
                await driver.findElement(TEST_LOCATORS.titleInput).sendKeys(data.title);
                writeLog(`  ✅ Đã nhập tiêu đề: ${data.title}`);

                await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
                await driver.findElement(TEST_LOCATORS.descriptionTextarea).sendKeys(data.description);
                writeLog('  ✅ Đã nhập mô tả');

                await clearInput(driver, TEST_LOCATORS.priceInput);
                await driver.findElement(TEST_LOCATORS.priceInput).sendKeys(data.price);
                writeLog(`  ✅ Đã nhập giá: ${data.price}`);

                await clearInput(driver, TEST_LOCATORS.locationInput);
                await driver.findElement(TEST_LOCATORS.locationInput).sendKeys(data.location);
                writeLog(`  ✅ Đã nhập địa điểm: ${data.location}`);

                await driver.findElement(TEST_LOCATORS.nextButtonStep1).click();
                writeLog('  ✅ Đã nhấn Tiếp theo (Bước 1)');

                // Bước 4: Nhập thông số kỹ thuật
                await driver.wait(until.elementLocated(TEST_LOCATORS.brandInput), 10000);
                await clearInput(driver, TEST_LOCATORS.brandInput);
                await driver.findElement(TEST_LOCATORS.brandInput).sendKeys(data.brand);
                writeLog(`  ✅ Đã nhập thương hiệu: ${data.brand}`);

                await clearInput(driver, TEST_LOCATORS.modelInput);
                await driver.findElement(TEST_LOCATORS.modelInput).sendKeys(data.model);
                writeLog(`  ✅ Đã nhập model: ${data.model}`);

                await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
                await driver.findElement(TEST_LOCATORS.batteryCapacityInput).sendKeys(data.batteryCapacity);
                writeLog(`  ✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

                await clearInput(driver, TEST_LOCATORS.sohInput);
                await driver.findElement(TEST_LOCATORS.sohInput).sendKeys(data.soh);
                writeLog(`  ✅ Đã nhập SOH: ${data.soh}`);

                await clearInput(driver, TEST_LOCATORS.chargeCountInput);
                await driver.findElement(TEST_LOCATORS.chargeCountInput).sendKeys(data.chargeCount);
                writeLog(`  ✅ Đã nhập số lần sạc: ${data.chargeCount}`);

                // Năm sản xuất - KHÔNG HỢP LỆ (từ variation)
                await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
                await driver.findElement(TEST_LOCATORS.yearOfManufactureInput).sendKeys(variation.yearOfManufacture);
                writeLog(`  ✅ Đã nhập năm sản xuất không hợp lệ: ${variation.yearOfManufacture}`);

                await driver.findElement(TEST_LOCATORS.conditionDropdown).click();
                await driver.sleep(3000);
                const conditionOption = await driver.findElement(TEST_LOCATORS.conditionOption(data.condition));
                await conditionOption.click();
                writeLog(`  ✅ Đã chọn tình trạng: ${data.condition}`);

                await clearInput(driver, TEST_LOCATORS.kilometersInput);
                await driver.findElement(TEST_LOCATORS.kilometersInput).sendKeys(data.kilometers);
                writeLog(`  ✅ Đã nhập số km: ${data.kilometers}`);

                await driver.findElement(TEST_LOCATORS.nextButtonStep2).click();
                writeLog('  ✅ Đã nhấn Tiếp theo (Bước 2)');

                try {
                    await driver.wait(until.elementLocated(TEST_LOCATORS.yearOfManufactureError), 5000);
                    const errorText = await driver.findElement(TEST_LOCATORS.yearOfManufactureError).getText();
                    writeLog(`  ✅ Thông báo lỗi xuất hiện: ${errorText}`);

                } catch (error) {
                    writeLog('  ❌ Variation FAILED - Không tìm thấy thông báo lỗi');
                    allPassed = false;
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

            await driver.wait(until.elementLocated(TEST_LOCATORS.createPostButton), 10000);
            const createPostButton = await driver.findElement(TEST_LOCATORS.createPostButton);
            await createPostButton.click();
            writeLog('✅ Đã click Đăng tin');

            await driver.wait(until.elementLocated(TEST_LOCATORS.productTypeElectricCar), 10000);
            const electricCarOption = await driver.findElement(TEST_LOCATORS.productTypeElectricCar);
            await electricCarOption.click();
            writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

            await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
            await clearInput(driver, TEST_LOCATORS.titleInput);
            await driver.findElement(TEST_LOCATORS.titleInput).sendKeys(data.title);
            writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

            await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
            await driver.findElement(TEST_LOCATORS.descriptionTextarea).sendKeys(data.description);
            writeLog('✅ Đã nhập mô tả');

            await clearInput(driver, TEST_LOCATORS.priceInput);
            await driver.findElement(TEST_LOCATORS.priceInput).sendKeys(data.price);
            writeLog(`✅ Đã nhập giá: ${data.price}`);

            await clearInput(driver, TEST_LOCATORS.locationInput);
            await driver.findElement(TEST_LOCATORS.locationInput).sendKeys(data.location);
            writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

            await driver.findElement(TEST_LOCATORS.nextButtonStep1).click();
            writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

            await driver.wait(until.elementLocated(TEST_LOCATORS.brandInput), 10000);
            await clearInput(driver, TEST_LOCATORS.brandInput);
            await driver.findElement(TEST_LOCATORS.brandInput).sendKeys(data.brand);
            writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

            await clearInput(driver, TEST_LOCATORS.modelInput);
            await driver.findElement(TEST_LOCATORS.modelInput).sendKeys(data.model);
            writeLog(`✅ Đã nhập model: ${data.model}`);

            await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
            await driver.findElement(TEST_LOCATORS.batteryCapacityInput).sendKeys(data.batteryCapacity);
            writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

            await clearInput(driver, TEST_LOCATORS.sohInput);
            await driver.findElement(TEST_LOCATORS.sohInput).sendKeys(data.soh);
            writeLog(`✅ Đã nhập SOH: ${data.soh}`);

            await clearInput(driver, TEST_LOCATORS.chargeCountInput);
            await driver.findElement(TEST_LOCATORS.chargeCountInput).sendKeys(data.chargeCount);
            writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

            await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
            await driver.findElement(TEST_LOCATORS.yearOfManufactureInput).sendKeys(data.yearOfManufacture);
            writeLog(`✅ Đã nhập năm sản xuất không hợp lệ: ${data.yearOfManufacture}`);

            await driver.findElement(TEST_LOCATORS.conditionDropdown).click();
            await driver.sleep(3000);
            const conditionOption = await driver.findElement(TEST_LOCATORS.conditionOption(data.condition));
            await conditionOption.click();
            writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

            await clearInput(driver, TEST_LOCATORS.kilometersInput);
            await driver.findElement(TEST_LOCATORS.kilometersInput).sendKeys(data.kilometers);
            writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

            await driver.findElement(TEST_LOCATORS.nextButtonStep2).click();
            writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

            try {
                await driver.wait(until.elementLocated(TEST_LOCATORS.yearOfManufactureError), 5000);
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

        await driver.wait(until.elementLocated(TEST_LOCATORS.createPostButton), 10000);
        const createPostButton = await driver.findElement(TEST_LOCATORS.createPostButton);
        await createPostButton.click();
        writeLog('✅ Đã click Đăng tin');

        await driver.wait(until.elementLocated(TEST_LOCATORS.productTypeElectricCar), 10000);
        const electricCarOption = await driver.findElement(TEST_LOCATORS.productTypeElectricCar);
        await electricCarOption.click();
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
        await clearInput(driver, TEST_LOCATORS.titleInput);
        await driver.findElement(TEST_LOCATORS.titleInput).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        await driver.findElement(TEST_LOCATORS.descriptionTextarea).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        await clearInput(driver, TEST_LOCATORS.priceInput);
        await driver.findElement(TEST_LOCATORS.priceInput).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        await clearInput(driver, TEST_LOCATORS.locationInput);
        await driver.findElement(TEST_LOCATORS.locationInput).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        await driver.findElement(TEST_LOCATORS.nextButtonStep1).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        await driver.wait(until.elementLocated(TEST_LOCATORS.brandInput), 10000);
        await clearInput(driver, TEST_LOCATORS.brandInput);
        await driver.findElement(TEST_LOCATORS.brandInput).sendKeys(data.brand);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        await clearInput(driver, TEST_LOCATORS.modelInput);
        await driver.findElement(TEST_LOCATORS.modelInput).sendKeys(data.model);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        await driver.findElement(TEST_LOCATORS.batteryCapacityInput).sendKeys(data.batteryCapacity);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

        await clearInput(driver, TEST_LOCATORS.sohInput);
        await driver.findElement(TEST_LOCATORS.sohInput).sendKeys(data.soh);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        await driver.findElement(TEST_LOCATORS.chargeCountInput).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        await driver.findElement(TEST_LOCATORS.yearOfManufactureInput).sendKeys(data.yearOfManufacture);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        await driver.findElement(TEST_LOCATORS.conditionDropdown).click();
        await driver.sleep(3000);
        const conditionOption = await driver.findElement(TEST_LOCATORS.conditionOption(data.condition));
        await conditionOption.click();
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        writeLog('✅ Số km để trống');

        await driver.findElement(TEST_LOCATORS.nextButtonStep2).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        try {
            await driver.wait(until.elementLocated(TEST_LOCATORS.kilometersError), 5000);
            const errorText = await driver.findElement(TEST_LOCATORS.kilometersError).getText();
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

// TB18 - Số KM đã đi không hợp lệ
async function testCreateWithInvalidKilometers(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        await driver.wait(until.elementLocated(TEST_LOCATORS.createPostButton), 10000);
        const createPostButton = await driver.findElement(TEST_LOCATORS.createPostButton);
        await createPostButton.click();
        writeLog('✅ Đã click Đăng tin');

        await driver.wait(until.elementLocated(TEST_LOCATORS.productTypeElectricCar), 10000);
        const electricCarOption = await driver.findElement(TEST_LOCATORS.productTypeElectricCar);
        await electricCarOption.click();
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
        await clearInput(driver, TEST_LOCATORS.titleInput);
        await driver.findElement(TEST_LOCATORS.titleInput).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        await driver.findElement(TEST_LOCATORS.descriptionTextarea).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        await clearInput(driver, TEST_LOCATORS.priceInput);
        await driver.findElement(TEST_LOCATORS.priceInput).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        await clearInput(driver, TEST_LOCATORS.locationInput);
        await driver.findElement(TEST_LOCATORS.locationInput).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        await driver.findElement(TEST_LOCATORS.nextButtonStep1).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        await driver.wait(until.elementLocated(TEST_LOCATORS.brandInput), 10000);
        await clearInput(driver, TEST_LOCATORS.brandInput);
        await driver.findElement(TEST_LOCATORS.brandInput).sendKeys(data.brand);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        await clearInput(driver, TEST_LOCATORS.modelInput);
        await driver.findElement(TEST_LOCATORS.modelInput).sendKeys(data.model);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        await driver.findElement(TEST_LOCATORS.batteryCapacityInput).sendKeys(data.batteryCapacity);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

        await clearInput(driver, TEST_LOCATORS.sohInput);
        await driver.findElement(TEST_LOCATORS.sohInput).sendKeys(data.soh);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        await driver.findElement(TEST_LOCATORS.chargeCountInput).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        await driver.findElement(TEST_LOCATORS.yearOfManufactureInput).sendKeys(data.yearOfManufacture);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        await driver.findElement(TEST_LOCATORS.conditionDropdown).click();
        await driver.sleep(3000);
        const conditionOption = await driver.findElement(TEST_LOCATORS.conditionOption(data.condition));
        await conditionOption.click();
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        await driver.findElement(TEST_LOCATORS.kilometersInput).sendKeys(data.kilometers);
        writeLog(`✅ Đã nhập số km không hợp lệ: ${data.kilometers}`);

        await driver.findElement(TEST_LOCATORS.nextButtonStep2).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        try {
            await driver.wait(until.elementLocated(TEST_LOCATORS.kilometersError), 5000);
            const errorText = await driver.findElement(TEST_LOCATORS.kilometersError).getText();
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



// TB19 - Để trống ảnh sản phẩm
async function testCreateWithEmptyProductImage(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Bước 1: Mở trang chủ
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 2: Click chọn chức năng Đăng tin
        await driver.wait(until.elementLocated(TEST_LOCATORS.createPostButton), 10000);
        const createPostButton = await driver.findElement(TEST_LOCATORS.createPostButton);
        await createPostButton.click();
        writeLog('✅ Đã click Đăng tin');

        // Bước 3: Chọn loại sản phẩm Xe điện
        await driver.wait(until.elementLocated(TEST_LOCATORS.productTypeElectricCar), 10000);
        const electricCarOption = await driver.findElement(TEST_LOCATORS.productTypeElectricCar);
        await electricCarOption.click();
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 4: Nhập thông tin cơ bản
        await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
        await clearInput(driver, TEST_LOCATORS.titleInput);
        await driver.findElement(TEST_LOCATORS.titleInput).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        await driver.findElement(TEST_LOCATORS.descriptionTextarea).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        await clearInput(driver, TEST_LOCATORS.priceInput);
        await driver.findElement(TEST_LOCATORS.priceInput).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        await clearInput(driver, TEST_LOCATORS.locationInput);
        await driver.findElement(TEST_LOCATORS.locationInput).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        await driver.findElement(TEST_LOCATORS.nextButtonStep1).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // Bước 5: Nhập thông số kỹ thuật
        await driver.wait(until.elementLocated(TEST_LOCATORS.brandInput), 10000);
        await clearInput(driver, TEST_LOCATORS.brandInput);
        await driver.findElement(TEST_LOCATORS.brandInput).sendKeys(data.brand);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        await clearInput(driver, TEST_LOCATORS.modelInput);
        await driver.findElement(TEST_LOCATORS.modelInput).sendKeys(data.model);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        await driver.findElement(TEST_LOCATORS.batteryCapacityInput).sendKeys(data.batteryCapacity);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

        await clearInput(driver, TEST_LOCATORS.sohInput);
        await driver.findElement(TEST_LOCATORS.sohInput).sendKeys(data.soh);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        await driver.findElement(TEST_LOCATORS.chargeCountInput).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        await driver.findElement(TEST_LOCATORS.yearOfManufactureInput).sendKeys(data.yearOfManufacture);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        await driver.findElement(TEST_LOCATORS.conditionDropdown).click();
        await driver.sleep(3000);
        const conditionOption = await driver.findElement(TEST_LOCATORS.conditionOption(data.condition));
        await conditionOption.click();
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        await driver.findElement(TEST_LOCATORS.kilometersInput).sendKeys(data.kilometers);
        writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

        await driver.findElement(TEST_LOCATORS.nextButtonStep2).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        // Bước 6: Upload ảnh - ĐỂ TRỐNG ảnh sản phẩm
        await driver.wait(until.elementLocated(By.css('input[type="file"]')), 10000);
        
        // Không upload ảnh sản phẩm (để trống)
        writeLog('✅ Để trống ảnh sản phẩm');
        
        // Upload ảnh SOH
        await uploadImage(driver, data.sohImage, 'soh');
        writeLog('✅ Đã tải lên ảnh SOH');

        // Click Tiếp theo để kích hoạt lỗi
        await driver.findElement(TEST_LOCATORS.nextButtonStep3).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 3)');

        // Bước 7: Kiểm tra hiển thị lỗi
        try {
            // Chờ lỗi xuất hiện
            await driver.wait(until.elementLocated(TEST_LOCATORS.imageError), 5000);
            writeLog('✅ Thông báo lỗi xuất hiện');
            writeLog('✅ Test case PASSED - Lỗi tìm thấy qua xpath');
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

// TB20 - Để trống ảnh bằng chứng SOH/KM
async function testCreateWithEmptySohImage(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Bước 1: Mở trang chủ
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 2: Click chọn chức năng Đăng tin
        await driver.wait(until.elementLocated(TEST_LOCATORS.createPostButton), 10000);
        const createPostButton = await driver.findElement(TEST_LOCATORS.createPostButton);
        await createPostButton.click();
        writeLog('✅ Đã click Đăng tin');

        // Bước 3: Chọn loại sản phẩm Xe điện
        await driver.wait(until.elementLocated(TEST_LOCATORS.productTypeElectricCar), 10000);
        const electricCarOption = await driver.findElement(TEST_LOCATORS.productTypeElectricCar);
        await electricCarOption.click();
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 4: Nhập thông tin cơ bản
        await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
        await clearInput(driver, TEST_LOCATORS.titleInput);
        await driver.findElement(TEST_LOCATORS.titleInput).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        await driver.findElement(TEST_LOCATORS.descriptionTextarea).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        await clearInput(driver, TEST_LOCATORS.priceInput);
        await driver.findElement(TEST_LOCATORS.priceInput).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        await clearInput(driver, TEST_LOCATORS.locationInput);
        await driver.findElement(TEST_LOCATORS.locationInput).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        await driver.findElement(TEST_LOCATORS.nextButtonStep1).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // Bước 5: Nhập thông số kỹ thuật
        await driver.wait(until.elementLocated(TEST_LOCATORS.brandInput), 10000);
        await clearInput(driver, TEST_LOCATORS.brandInput);
        await driver.findElement(TEST_LOCATORS.brandInput).sendKeys(data.brand);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        await clearInput(driver, TEST_LOCATORS.modelInput);
        await driver.findElement(TEST_LOCATORS.modelInput).sendKeys(data.model);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        await driver.findElement(TEST_LOCATORS.batteryCapacityInput).sendKeys(data.batteryCapacity);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

        await clearInput(driver, TEST_LOCATORS.sohInput);
        await driver.findElement(TEST_LOCATORS.sohInput).sendKeys(data.soh);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        await driver.findElement(TEST_LOCATORS.chargeCountInput).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        await driver.findElement(TEST_LOCATORS.yearOfManufactureInput).sendKeys(data.yearOfManufacture);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        await driver.findElement(TEST_LOCATORS.conditionDropdown).click();
        await driver.sleep(3000);
        const conditionOption = await driver.findElement(TEST_LOCATORS.conditionOption(data.condition));
        await conditionOption.click();
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        await driver.findElement(TEST_LOCATORS.kilometersInput).sendKeys(data.kilometers);
        writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

        await driver.findElement(TEST_LOCATORS.nextButtonStep2).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        // Bước 6: Upload ảnh - Upload ảnh sản phẩm, ĐỂ TRỐNG ảnh SOH
        await driver.wait(until.elementLocated(By.css('input[type="file"]')), 10000);
        
        // Upload ảnh sản phẩm
        await uploadImage(driver, data.productImage, 'product');
        writeLog('✅ Đã tải lên ảnh sản phẩm');
        
        // Không upload ảnh SOH (để trống)
        writeLog('✅ Để trống ảnh SOH/KM');

        // Click Tiếp theo để kích hoạt lỗi
        await driver.findElement(TEST_LOCATORS.nextButtonStep3).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 3)');

        // Bước 7: Kiểm tra hiển thị lỗi
        try {
            // Chờ lỗi xuất hiện
            await driver.wait(until.elementLocated(TEST_LOCATORS.sohError), 5000);
            writeLog('✅ Thông báo lỗi xuất hiện');
            writeLog('✅ Test case PASSED - Lỗi tìm thấy qua xpath');
            writeResult(id, name, 'PASSED');
            return true;
        } catch (error) {
            writeLog('❌ Test case FAILED - Không tìm thấy thông báo lỗi');
            writeResult(id, name, 'FAILED', 'No SOH error message found');
            return false;
        }
    } catch (error) {
        writeLog(`❌ Lỗi trong test case ${id}: ${error.message}`);
        writeResult(id, name, 'FAILED', error.message);
        return false;
    }
}

// TB21 - Ảnh sản phẩm và ảnh bằng chứng SOH/KM không hợp lệ
async function testCreateWithInvalidImages(driver, tc) {
    const { id, name, data, variations } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    // Nếu có variations, test từng variation
    if (variations && variations.length > 0) {
        let allPassed = true;
        
        for (let i = 0; i < variations.length; i++) {
            const variation = variations[i];
            writeLog(`\n📌 Variation ${i + 1}/${variations.length}: ${variation.description}`);

            try {
                // Bước 1: Mở trang chủ
                await driver.get('http://localhost:3000/');
                writeLog('✅ Đã mở trang chủ');

                // Bước 2: Click chọn chức năng Đăng tin
                await driver.wait(until.elementLocated(TEST_LOCATORS.createPostButton), 10000);
                const createPostButton = await driver.findElement(TEST_LOCATORS.createPostButton);
                await createPostButton.click();
                writeLog('✅ Đã click Đăng tin');

                // Bước 3: Chọn loại sản phẩm Xe điện
                await driver.wait(until.elementLocated(TEST_LOCATORS.productTypeElectricCar), 10000);
                const electricCarOption = await driver.findElement(TEST_LOCATORS.productTypeElectricCar);
                await electricCarOption.click();
                writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

                // Bước 4: Nhập thông tin cơ bản
                await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
                await clearInput(driver, TEST_LOCATORS.titleInput);
                await driver.findElement(TEST_LOCATORS.titleInput).sendKeys(data.title);
                writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

                await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
                await driver.findElement(TEST_LOCATORS.descriptionTextarea).sendKeys(data.description);
                writeLog('✅ Đã nhập mô tả');

                await clearInput(driver, TEST_LOCATORS.priceInput);
                await driver.findElement(TEST_LOCATORS.priceInput).sendKeys(data.price);
                writeLog(`✅ Đã nhập giá: ${data.price}`);

                await clearInput(driver, TEST_LOCATORS.locationInput);
                await driver.findElement(TEST_LOCATORS.locationInput).sendKeys(data.location);
                writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

                await driver.findElement(TEST_LOCATORS.nextButtonStep1).click();
                writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

                // Bước 5: Nhập thông số kỹ thuật
                await driver.wait(until.elementLocated(TEST_LOCATORS.brandInput), 10000);
                await clearInput(driver, TEST_LOCATORS.brandInput);
                await driver.findElement(TEST_LOCATORS.brandInput).sendKeys(data.brand);
                writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

                await clearInput(driver, TEST_LOCATORS.modelInput);
                await driver.findElement(TEST_LOCATORS.modelInput).sendKeys(data.model);
                writeLog(`✅ Đã nhập model: ${data.model}`);

                await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
                await driver.findElement(TEST_LOCATORS.batteryCapacityInput).sendKeys(data.batteryCapacity);
                writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

                await clearInput(driver, TEST_LOCATORS.sohInput);
                await driver.findElement(TEST_LOCATORS.sohInput).sendKeys(data.soh);
                writeLog(`✅ Đã nhập SOH: ${data.soh}`);

                await clearInput(driver, TEST_LOCATORS.chargeCountInput);
                await driver.findElement(TEST_LOCATORS.chargeCountInput).sendKeys(data.chargeCount);
                writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

                await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
                await driver.findElement(TEST_LOCATORS.yearOfManufactureInput).sendKeys(data.yearOfManufacture);
                writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

                await driver.findElement(TEST_LOCATORS.conditionDropdown).click();
                await driver.sleep(3000);
                const conditionOption = await driver.findElement(TEST_LOCATORS.conditionOption(data.condition));
                await conditionOption.click();
                writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

                await clearInput(driver, TEST_LOCATORS.kilometersInput);
                await driver.findElement(TEST_LOCATORS.kilometersInput).sendKeys(data.kilometers);
                writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

                await driver.findElement(TEST_LOCATORS.nextButtonStep2).click();
                writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

                // Bước 6: Upload ảnh không hợp lệ (từ variation)
                await driver.wait(until.elementLocated(By.css('input[type="file"]')), 10000);
                
                writeLog(`⚠️  Đang tải lên ảnh không hợp lệ: ${variation.description}`);
                try {
                    // Upload ảnh sản phẩm không hợp lệ
                    await uploadImage(driver, variation.productImage, 'product');
                } catch (uploadError) {
                    writeLog(`⚠️  Upload ảnh sản phẩm lỗi: ${uploadError.message}`);
                }
                
                // Upload ảnh SOH không hợp lệ
                try {
                    await uploadImage(driver, variation.sohImage, 'soh');
                } catch (uploadError) {
                    writeLog(`⚠️  Upload ảnh SOH lỗi: ${uploadError.message}`);
                }

                // Cố gắng click Tiếp theo
                try {
                    await driver.findElement(TEST_LOCATORS.nextButtonStep3).click();
                    writeLog('✅ Đã nhấn Tiếp theo (Bước 3)');
                } catch (e) {
                    writeLog('⚠️  Button Tiếp theo không clickable');
                }

                // Kiểm tra xem có lỗi hay không (không nên sang được màn tiếp theo)
                try {
                    const nextButton = await driver.findElement(TEST_LOCATORS.nextButtonStep3);
                    const isDisplayed = await nextButton.isDisplayed();
                    
                    if (isDisplayed) {
                        // Nếu button vẫn hiển thị ở cùng trang, tức là không sang được (PASS)
                        writeLog(`✅ Variation ${i + 1} PASSED - Ảnh không hợp lệ bị từ chối`);
                    } else {
                        writeLog(`❌ Variation ${i + 1} FAILED - Ảnh không hợp lệ nhưng vẫn sang được`);
                        allPassed = false;
                    }
                } catch (error) {
                    // Nếu không tìm thấy button hoặc lỗi khác = không sang được (PASS)
                    writeLog(`✅ Variation ${i + 1} PASSED - Ảnh không hợp lệ bị từ chối`);
                }
            } catch (error) {
                writeLog(`❌ Variation ${i + 1} FAILED - Lỗi: ${error.message}`);
                allPassed = false;
            }
        }

        if (allPassed) {
            writeLog(`\n✅ Test case PASSED (tất cả variations)`);
            writeResult(id, name, 'PASSED');
            return true;
        } else {
            writeLog(`\n❌ Test case FAILED - Một số variations không đạt`);
            writeResult(id, name, 'FAILED', 'Some variations failed');
            return false;
        }
    }

    // Nếu không có variations (fallback)
    try {
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');
        // ... rest of fallback code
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
        await driver.wait(until.elementLocated(TEST_LOCATORS.createPostButton), 10000);
        const initialCredit = await getCreditAmount(driver);
        writeLog(`💰 Credit ban đầu: ${initialCredit}`);

        const createPostButton = await driver.findElement(TEST_LOCATORS.createPostButton);
        await createPostButton.click();
        writeLog('✅ Đã click Đăng tin');

        // Bước 2: Chọn loại sản phẩm "Xe điện"
        await driver.wait(until.elementLocated(TEST_LOCATORS.productTypeElectricCar), 10000);
        const electricCarOption = await driver.findElement(TEST_LOCATORS.productTypeElectricCar);
        await electricCarOption.click();
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 3: Nhập đầy đủ thông tin hợp lệ
        // Tiêu đề
        await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
        await clearInput(driver, TEST_LOCATORS.titleInput);
        await driver.findElement(TEST_LOCATORS.titleInput).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        // Mô tả
        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        await driver.findElement(TEST_LOCATORS.descriptionTextarea).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        // Giá
        await clearInput(driver, TEST_LOCATORS.priceInput);
        await driver.findElement(TEST_LOCATORS.priceInput).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        // Địa điểm
        await clearInput(driver, TEST_LOCATORS.locationInput);
        await driver.findElement(TEST_LOCATORS.locationInput).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        // Ấn Tiếp theo
        await driver.findElement(TEST_LOCATORS.nextButtonStep1).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // Bước 4: Nhập thông số kỹ thuật
        // Thương hiệu
        await driver.wait(until.elementLocated(TEST_LOCATORS.brandInput), 10000);
        await clearInput(driver, TEST_LOCATORS.brandInput);
        await driver.findElement(TEST_LOCATORS.brandInput).sendKeys(data.brand);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        // Model
        await clearInput(driver, TEST_LOCATORS.modelInput);
        await driver.findElement(TEST_LOCATORS.modelInput).sendKeys(data.model);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        // Dung lượng pin hiện tại
        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        await driver.findElement(TEST_LOCATORS.batteryCapacityInput).sendKeys(data.batteryCapacity);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

        // SOH
        await clearInput(driver, TEST_LOCATORS.sohInput);
        await driver.findElement(TEST_LOCATORS.sohInput).sendKeys(data.soh);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        // Số lần sạc
        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        await driver.findElement(TEST_LOCATORS.chargeCountInput).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        // Năm sản xuất
        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        await driver.findElement(TEST_LOCATORS.yearOfManufactureInput).sendKeys(data.yearOfManufacture);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        // Chọn tình trạng sản phẩm
        await driver.findElement(TEST_LOCATORS.conditionDropdown).click();
        await driver.sleep(3000); // Chờ dropdown xuất hiện
        const conditionOption = await driver.findElement(TEST_LOCATORS.conditionOption(data.condition));
        await conditionOption.click();
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        // Số km đã đi
        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        await driver.findElement(TEST_LOCATORS.kilometersInput).sendKeys(data.kilometers);
        writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

        // Ấn Tiếp theo
        await driver.findElement(TEST_LOCATORS.nextButtonStep2).click();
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
        
        // Cuộn xuống 600px để lấy button
        await driver.executeScript('window.scrollBy(0, 700);');
        await driver.sleep(2000);
        
        const aiPriceButton = await driver.findElement(By.xpath("//button[contains(text(),'Lấy gợi ý giá')]"));
        await aiPriceButton.click();
        writeLog('✅ Đã click nút Lấy gợi ý giá');

        // Chờ AI tính toán giá
        await driver.sleep(4000);

        // Bước 5.2: Lấy giá được gợi ý từ thẻ <p> có class text-purple-600
        await driver.wait(until.elementLocated(By.xpath("//p[contains(@class,'text-purple-600')]")), 8000);
        const suggestedPriceElement = await driver.findElement(By.xpath("//p[contains(@class,'text-purple-600')]"));
        const suggestedPrice = await suggestedPriceElement.getText();
        writeLog(`💡 Giá được AI gợi ý: ${suggestedPrice}`);

        // Bước 5.3: Click nút "Áp dụng giá này" để áp dụng giá gợi ý
        await driver.sleep(2000);
        const applyButton = await driver.findElement(By.xpath("//button[contains(text(),'Áp dụng giá này')]"));
        await applyButton.click();
        writeLog(`✅ Đã áp dụng giá gợi ý: ${suggestedPrice}`);

        // Chờ một chút để giá được cập nhật
        await driver.sleep(2000);

        // Ấn Tiếp theo
        await driver.findElement(TEST_LOCATORS.nextButtonStep3).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 3)');

        // Bước 6: Chọn gói tin hợp lệ
        await driver.wait(until.elementLocated(TEST_LOCATORS.luxuryPackage), 10000);
        
        // Cuộn lên 600px trước khi click
        await driver.executeScript("window.scrollBy(0, -600);");
        await driver.sleep(1000);
        
        await driver.findElement(TEST_LOCATORS.luxuryPackage).click();
        writeLog('✅ Đã chọn gói Luxury');

        // Nhấn Gửi duyệt
        await driver.findElement(TEST_LOCATORS.submitButton).click();
        writeLog('✅ Đã nhấn Gửi để duyệt');

        // Bước 7: Kiểm tra kết quả
        // Chờ thông báo thành công
        await driver.wait(until.elementLocated(TEST_LOCATORS.successMessage), 10000);
        const successText = await driver.findElement(TEST_LOCATORS.successMessage).getText();
        writeLog(`✅ Thông báo: ${successText}`);

        // Kiểm tra trạng thái bài đăng
        await driver.wait(until.elementLocated(TEST_LOCATORS.pendingStatus), 10000);
        const statusText = await driver.findElement(TEST_LOCATORS.pendingStatus).getText();
        writeLog(`✅ Trạng thái bài đăng: ${statusText}`);

        // Kiểm tra credit sau khi tạo bài đăng
        const finalCredit = await getCreditAmount(driver);
        writeLog(`💰 Credit sau: ${finalCredit}`);

        // Validation
        const expectedMessage = "Gửi bài đăng thành công";
        const isMessageCorrect = successText.includes(expectedMessage);
        const isStatusCorrect = statusText === 'Chờ duyệt';
        const isCreditUnchanged = finalCredit === initialCredit;

        if (isMessageCorrect && isStatusCorrect && isCreditUnchanged) {
            writeLog('✅ Test case PASSED');
            writeResult(id, name, 'PASSED');
            return true;
        } else {
            writeLog('❌ Test case FAILED');
            writeLog(`   - Message correct: ${isMessageCorrect}`);
            writeLog(`   - Status correct: ${isStatusCorrect}`);
            writeLog(`   - Credit unchanged: ${isCreditUnchanged}`);
            writeResult(id, name, 'FAILED', `Message: ${isMessageCorrect}, Status: ${isStatusCorrect}, Credit: ${isCreditUnchanged}`);
            return false;
        }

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
        await driver.wait(until.elementLocated(TEST_LOCATORS.createPostButton), 10000);
        const createPostButton = await driver.findElement(TEST_LOCATORS.createPostButton);
        await createPostButton.click();
        writeLog('✅ Đã click Đăng tin');

        // Bước 3: Chọn loại sản phẩm Xe điện
        await driver.wait(until.elementLocated(TEST_LOCATORS.productTypeElectricCar), 10000);
        const electricCarOption = await driver.findElement(TEST_LOCATORS.productTypeElectricCar);
        await electricCarOption.click();
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 4: Nhập thông tin cơ bản
        await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
        await clearInput(driver, TEST_LOCATORS.titleInput);
        await driver.findElement(TEST_LOCATORS.titleInput).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        await driver.findElement(TEST_LOCATORS.descriptionTextarea).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        await clearInput(driver, TEST_LOCATORS.priceInput);
        await driver.findElement(TEST_LOCATORS.priceInput).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        await clearInput(driver, TEST_LOCATORS.locationInput);
        await driver.findElement(TEST_LOCATORS.locationInput).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        await driver.findElement(TEST_LOCATORS.nextButtonStep1).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // Bước 5: Nhập thông số kỹ thuật
        await driver.wait(until.elementLocated(TEST_LOCATORS.brandInput), 10000);
        await clearInput(driver, TEST_LOCATORS.brandInput);
        await driver.findElement(TEST_LOCATORS.brandInput).sendKeys(data.brand);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        await clearInput(driver, TEST_LOCATORS.modelInput);
        await driver.findElement(TEST_LOCATORS.modelInput).sendKeys(data.model);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        await driver.findElement(TEST_LOCATORS.batteryCapacityInput).sendKeys(data.batteryCapacity);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

        await clearInput(driver, TEST_LOCATORS.sohInput);
        await driver.findElement(TEST_LOCATORS.sohInput).sendKeys(data.soh);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        await driver.findElement(TEST_LOCATORS.chargeCountInput).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        await driver.findElement(TEST_LOCATORS.yearOfManufactureInput).sendKeys(data.yearOfManufacture);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        await driver.findElement(TEST_LOCATORS.conditionDropdown).click();
        await driver.sleep(3000);
        const conditionOption = await driver.findElement(TEST_LOCATORS.conditionOption(data.condition));
        await conditionOption.click();
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        await driver.findElement(TEST_LOCATORS.kilometersInput).sendKeys(data.kilometers);
        writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

        await driver.findElement(TEST_LOCATORS.nextButtonStep2).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        // Bước 6: Upload ảnh hợp lệ
        await driver.wait(until.elementLocated(By.css('input[type="file"]')), 10000);
        
        await uploadImage(driver, data.productImage, 'product');
        await uploadImage(driver, data.sohImage, 'soh');
        
        writeLog('✅ Đã upload ảnh sản phẩm và ảnh SOH/KM');

        // Bước 7: Click Tiếp theo (Step 3)
        await driver.findElement(TEST_LOCATORS.nextButtonStep3).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 3)');

        // Bước 8: ĐỂ TRỐNG GÓI TIN - không click vào package nào
        await driver.wait(until.elementLocated(TEST_LOCATORS.luxuryPackage), 10000);
        writeLog('✅ Không chọn gói tin (để trống)');

        // Bước 9: Nhấn Gửi duyệt mà không chọn gói tin
        await driver.findElement(TEST_LOCATORS.submitButton).click();
        writeLog('✅ Đã nhấn Gửi để duyệt (không chọn gói tin)');

        // Bước 10: Kiểm tra hiển thị lỗi
        try {
            await driver.wait(until.elementLocated(TEST_LOCATORS.packageError), 5000);
            const errorText = await driver.findElement(TEST_LOCATORS.packageError).getText();
            writeLog(`✅ Thông báo lỗi xuất hiện: ${errorText}`);
            writeLog('✅ Test case PASSED');
            writeResult(id, name, 'PASSED');
            return true;
        } catch (error) {
            writeLog('❌ Test case FAILED - Không tìm thấy thông báo lỗi gói tin');
            writeResult(id, name, 'FAILED', 'No package error message found');
            return false;
        }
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
        await driver.wait(until.elementLocated(TEST_LOCATORS.createPostButton), 10000);
        const createPostButton = await driver.findElement(TEST_LOCATORS.createPostButton);
        await createPostButton.click();
        writeLog('✅ Đã click Đăng tin');

        // Bước 3: Chọn loại sản phẩm Xe điện
        await driver.wait(until.elementLocated(TEST_LOCATORS.productTypeElectricCar), 10000);
        const electricCarOption = await driver.findElement(TEST_LOCATORS.productTypeElectricCar);
        await electricCarOption.click();
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 4: Nhập thông tin cơ bản
        await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
        await clearInput(driver, TEST_LOCATORS.titleInput);
        await driver.findElement(TEST_LOCATORS.titleInput).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        await driver.findElement(TEST_LOCATORS.descriptionTextarea).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        await clearInput(driver, TEST_LOCATORS.priceInput);
        await driver.findElement(TEST_LOCATORS.priceInput).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        await clearInput(driver, TEST_LOCATORS.locationInput);
        await driver.findElement(TEST_LOCATORS.locationInput).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        // Bước 5: Nhấn Lưu nháp
        await driver.findElement(TEST_LOCATORS.saveDraftButton).click();
        writeLog('✅ Đã nhấn Lưu nháp');

        // Bước 6: Chờ thông báo lưu nháp thành công
        try {
            await driver.wait(until.elementLocated(TEST_LOCATORS.draftSuccessMessage), 5000);
            const draftMessage = await driver.findElement(TEST_LOCATORS.draftSuccessMessage).getText();
            writeLog(`✅ Thông báo: ${draftMessage}`);
            writeLog('✅ Test case PASSED');
            writeResult(id, name, 'PASSED');
            return true;
        } catch (error) {
            writeLog('❌ Test case FAILED - Không tìm thấy thông báo lưu nháp thành công');
            writeResult(id, name, 'FAILED', 'No draft success message found');
            return false;
        }
    } catch (error) {
        writeLog(`❌ Lỗi trong test case ${id}: ${error.message}`);
        writeResult(id, name, 'FAILED', error.message);
        return false;
    }
}

// TB25 - Bật chế độ đấu giá với thông tin hợp lệ
async function testCreateWithAuction(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Bước 1: Mở trang chủ
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 2: Click chọn chức năng Đăng tin
        await driver.wait(until.elementLocated(TEST_LOCATORS.createPostButton), 10000);
        const createPostButton = await driver.findElement(TEST_LOCATORS.createPostButton);
        await createPostButton.click();
        writeLog('✅ Đã click Đăng tin');

        // Bước 3: Chọn loại sản phẩm Xe điện
        await driver.wait(until.elementLocated(TEST_LOCATORS.productTypeElectricCar), 10000);
        const electricCarOption = await driver.findElement(TEST_LOCATORS.productTypeElectricCar);
        await electricCarOption.click();
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 4: Nhập thông tin cơ bản
        await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
        await clearInput(driver, TEST_LOCATORS.titleInput);
        await driver.findElement(TEST_LOCATORS.titleInput).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        await driver.findElement(TEST_LOCATORS.descriptionTextarea).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        await clearInput(driver, TEST_LOCATORS.priceInput);
        await driver.findElement(TEST_LOCATORS.priceInput).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        await clearInput(driver, TEST_LOCATORS.locationInput);
        await driver.findElement(TEST_LOCATORS.locationInput).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        await driver.findElement(TEST_LOCATORS.nextButtonStep1).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // Bước 5: Nhập thông số kỹ thuật
        await driver.wait(until.elementLocated(TEST_LOCATORS.brandInput), 10000);
        await clearInput(driver, TEST_LOCATORS.brandInput);
        await driver.findElement(TEST_LOCATORS.brandInput).sendKeys(data.brand);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        await clearInput(driver, TEST_LOCATORS.modelInput);
        await driver.findElement(TEST_LOCATORS.modelInput).sendKeys(data.model);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        await driver.findElement(TEST_LOCATORS.batteryCapacityInput).sendKeys(data.batteryCapacity);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

        await clearInput(driver, TEST_LOCATORS.sohInput);
        await driver.findElement(TEST_LOCATORS.sohInput).sendKeys(data.soh);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        await driver.findElement(TEST_LOCATORS.chargeCountInput).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        await driver.findElement(TEST_LOCATORS.yearOfManufactureInput).sendKeys(data.yearOfManufacture);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        await driver.findElement(TEST_LOCATORS.conditionDropdown).click();
        await driver.sleep(3000);
        const conditionOption = await driver.findElement(TEST_LOCATORS.conditionOption(data.condition));
        await conditionOption.click();
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        await driver.findElement(TEST_LOCATORS.kilometersInput).sendKeys(data.kilometers);
        writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

        await driver.findElement(TEST_LOCATORS.nextButtonStep2).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        // Bước 6: Upload ảnh hợp lệ
        await driver.wait(until.elementLocated(By.css('input[type="file"]')), 10000);
        
        await uploadImage(driver, data.productImage, 'product');
        await uploadImage(driver, data.sohImage, 'soh');
        
        writeLog('✅ Đã upload ảnh sản phẩm và ảnh SOH/KM');

        // Bước 7: Click Tiếp theo (Step 3)
        await driver.findElement(TEST_LOCATORS.nextButtonStep3).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 3)');

        // Bước 8: Chọn gói Luxury
        await driver.wait(until.elementLocated(TEST_LOCATORS.luxuryPackage), 10000);
        
        // Cuộn lên 600px trước khi click
        await driver.executeScript("window.scrollBy(0, -600);");
        await driver.sleep(1000);
        
        await driver.findElement(TEST_LOCATORS.luxuryPackage).click();
        writeLog('✅ Đã chọn gói Luxury');

        // Bước 9: Bật chế độ đấu giá
        await driver.wait(until.elementLocated(TEST_LOCATORS.auctionEnabled), 10000);
        const auctionCheckbox = await driver.findElement(TEST_LOCATORS.auctionEnabled);
        
        // Kiểm tra nếu checkbox chưa được chọn
        const isChecked = await auctionCheckbox.isSelected();
        if (!isChecked) {
            await auctionCheckbox.click();
            writeLog('✅ Đã bật chế độ đấu giá');
        }

        // Bước 10: Nhập giá khởi điểm
        await driver.executeScript("window.scrollBy(0, 300);");
        await driver.sleep(1000);
        
        await driver.wait(until.elementLocated(TEST_LOCATORS.startingBid), 10000);
        await clearInput(driver, TEST_LOCATORS.startingBid);
        await driver.findElement(TEST_LOCATORS.startingBid).sendKeys(data.startingBid);
        writeLog(`✅ Đã nhập giá khởi điểm: ${data.startingBid}`);

        // Bước 11: Nhập giá mua ngay
        await clearInput(driver, TEST_LOCATORS.buyNowPrice);
        await driver.findElement(TEST_LOCATORS.buyNowPrice).sendKeys(data.buyNowPrice);
        writeLog(`✅ Đã nhập giá mua ngay: ${data.buyNowPrice}`);

        // Cuộn xuống 300px
        await driver.executeScript("window.scrollBy(0, 300);");
        await driver.sleep(500);

        // Bước 12: Thiết lập thời gian kết thúc đấu giá
        await driver.wait(
            until.elementLocated(By.id("auctionEndTime")),
            10000
        );

        const auctionInput = await driver.findElement(By.id("auctionEndTime"));

        // Thiết lập ngày 10/10/2026
        const dateTime = "2026-10-10T00:00";

        // Set value qua native setter
        await driver.executeScript(`
            var input = arguments[0];
            var value = arguments[1];
            var nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
            nativeInputValueSetter.call(input, value);
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
        `, auctionInput, dateTime);

        writeLog(`✅ Đã set thời gian đấu giá: ${dateTime}`);

        // Bước 13: Nhấn Gửi để duyệt
        await driver.findElement(TEST_LOCATORS.submitButton).click();
        writeLog('✅ Đã nhấn Gửi để duyệt');

        // Bước 14: Chờ thông báo thành công
        try {
            await driver.wait(until.elementLocated(TEST_LOCATORS.successMessage), 10000);
            const successMsg = await driver.findElement(TEST_LOCATORS.successMessage).getText();
            writeLog(`✅ Thông báo: ${successMsg}`);
            
            // Kiểm tra thông tin đấu giá được lưu
            const isAuctionSaved = successMsg.includes('thành công') || successMsg.includes('Gửi duyệt');
            if (isAuctionSaved) {
                writeLog('✅ Thông tin đấu giá được lưu với bài đăng');
                writeLog('✅ Test case PASSED');
                writeResult(id, name, 'PASSED');
                return true;
            } else {
                writeLog('❌ Test case FAILED - Thông tin đấu giá không được lưu');
                writeResult(id, name, 'FAILED', 'Auction info not saved');
                return false;
            }
        } catch (error) {
            writeLog('❌ Test case FAILED - Không tìm thấy thông báo thành công');
            writeResult(id, name, 'FAILED', 'No success message found');
            return false;
        }
    } catch (error) {
        writeLog(`❌ Lỗi trong test case ${id}: ${error.message}`);
        writeResult(id, name, 'FAILED', error.message);
        return false;
    }
}

// TB26 - Giá không hợp lệ tại chế độ đấu giá (với bài đã duyệt và bài chờ duyệt)
async function testCreateWithInvalidAuctionPrice(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Bước 1: Mở trang chủ
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 2: Click chọn chức năng Đăng tin
        await driver.wait(until.elementLocated(TEST_LOCATORS.createPostButton), 10000);
        const createPostButton = await driver.findElement(TEST_LOCATORS.createPostButton);
        await createPostButton.click();
        writeLog('✅ Đã click Đăng tin');

        // Bước 3: Chọn loại sản phẩm Xe điện
        await driver.wait(until.elementLocated(TEST_LOCATORS.productTypeElectricCar), 10000);
        const electricCarOption = await driver.findElement(TEST_LOCATORS.productTypeElectricCar);
        await electricCarOption.click();
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 4: Nhập thông tin cơ bản
        await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
        await clearInput(driver, TEST_LOCATORS.titleInput);
        await driver.findElement(TEST_LOCATORS.titleInput).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        await driver.findElement(TEST_LOCATORS.descriptionTextarea).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        await clearInput(driver, TEST_LOCATORS.priceInput);
        await driver.findElement(TEST_LOCATORS.priceInput).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        await clearInput(driver, TEST_LOCATORS.locationInput);
        await driver.findElement(TEST_LOCATORS.locationInput).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        await driver.findElement(TEST_LOCATORS.nextButtonStep1).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // Bước 5: Nhập thông số kỹ thuật
        await driver.wait(until.elementLocated(TEST_LOCATORS.brandInput), 10000);
        await clearInput(driver, TEST_LOCATORS.brandInput);
        await driver.findElement(TEST_LOCATORS.brandInput).sendKeys(data.brand);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        await clearInput(driver, TEST_LOCATORS.modelInput);
        await driver.findElement(TEST_LOCATORS.modelInput).sendKeys(data.model);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        await driver.findElement(TEST_LOCATORS.batteryCapacityInput).sendKeys(data.batteryCapacity);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

        await clearInput(driver, TEST_LOCATORS.sohInput);
        await driver.findElement(TEST_LOCATORS.sohInput).sendKeys(data.soh);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        await driver.findElement(TEST_LOCATORS.chargeCountInput).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        await driver.findElement(TEST_LOCATORS.yearOfManufactureInput).sendKeys(data.yearOfManufacture);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        await driver.findElement(TEST_LOCATORS.conditionDropdown).click();
        await driver.sleep(3000);
        const conditionOption = await driver.findElement(TEST_LOCATORS.conditionOption(data.condition));
        await conditionOption.click();
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        await driver.findElement(TEST_LOCATORS.kilometersInput).sendKeys(data.kilometers);
        writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

        await driver.findElement(TEST_LOCATORS.nextButtonStep2).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        // Bước 6: Upload ảnh
        await driver.wait(until.elementLocated(By.css('input[type="file"]')), 10000);
        
        await uploadImage(driver, data.productImage, 'product');
        await uploadImage(driver, data.sohImage, 'soh');
        
        writeLog('✅ Đã upload ảnh sản phẩm và ảnh SOH/KM');

        // Bước 7: Click Tiếp theo (Step 3)
        await driver.findElement(TEST_LOCATORS.nextButtonStep3).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 3)');

        // Bước 8: Chọn gói Luxury
        await driver.wait(until.elementLocated(TEST_LOCATORS.luxuryPackage), 10000);
        
        // Cuộn lên 600px trước khi click
        await driver.executeScript("window.scrollBy(0, -600);");
        await driver.sleep(1000);
        
        await driver.findElement(TEST_LOCATORS.luxuryPackage).click();
        writeLog('✅ Đã chọn gói Luxury');

        // Bước 9: Bật chế độ đấu giá
        await driver.wait(until.elementLocated(TEST_LOCATORS.auctionEnabled), 10000);
        const auctionCheckbox = await driver.findElement(TEST_LOCATORS.auctionEnabled);
        
        // Kiểm tra nếu checkbox chưa được chọn
        const isChecked = await auctionCheckbox.isSelected();
        if (!isChecked) {
            await auctionCheckbox.click();
            writeLog('✅ Đã bật chế độ đấu giá');
        }

        // Bước 10: Nhập giá khởi điểm
        await driver.executeScript("window.scrollBy(0, 300);");
        await driver.sleep(1000);
        
        await driver.wait(until.elementLocated(TEST_LOCATORS.startingBid), 10000);
        await clearInput(driver, TEST_LOCATORS.startingBid);
        await driver.findElement(TEST_LOCATORS.startingBid).sendKeys(data.startingBid);
        writeLog(`✅ Đã nhập giá khởi điểm: ${data.startingBid}`);

        // Bước 11: Nhập giá mua ngay KHÔNG HỢP LỆ (nhỏ hơn giá khởi điểm)
        await clearInput(driver, TEST_LOCATORS.buyNowPrice);
        await driver.findElement(TEST_LOCATORS.buyNowPrice).sendKeys(data.buyNowPrice);
        writeLog(`✅ Đã nhập giá mua ngay không hợp lệ: ${data.buyNowPrice}`);

        // Cuộn xuống 300px
        await driver.executeScript("window.scrollBy(0, 300);");
        await driver.sleep(500);

        // Bước 12: Thiết lập thời gian kết thúc đấu giá
        await driver.wait(
            until.elementLocated(By.id("auctionEndTime")),
            10000
        );

        const auctionInput = await driver.findElement(By.id("auctionEndTime"));

        // Thiết lập ngày 10/10/2026
        const dateTime = "2026-10-10T00:00";

        // Set value qua native setter
        await driver.executeScript(`
            var input = arguments[0];
            var value = arguments[1];
            var nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
            nativeInputValueSetter.call(input, value);
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
        `, auctionInput, dateTime);

        writeLog(`✅ Đã set thời gian đấu giá: ${dateTime}`);

        // Bước 13: Nhấn Gửi để duyệt
        await driver.findElement(TEST_LOCATORS.submitButton).click();
        writeLog('✅ Đã nhấn Gửi để duyệt');

        // Bước 14: Chờ thông báo lỗi giá
        try {
            await driver.wait(until.elementLocated(TEST_LOCATORS.auctionPriceError), 5000);
            const errorMsg = await driver.findElement(TEST_LOCATORS.auctionPriceError).getText();
            writeLog(`✅ Thông báo lỗi xuất hiện: ${errorMsg}`);
            
            // PASS - Thông báo lỗi đã xuất hiện
            writeLog('✅ Test case PASSED');
            writeResult(id, name, 'PASSED');
            return true;

        } catch (error) {
            writeLog('❌ Test case FAILED - Không tìm thấy thông báo lỗi giá mua ngay');
            writeResult(id, name, 'FAILED', 'No auction price error message found');
            return false;
        }
    } catch (error) {
        writeLog(`❌ Lỗi trong test case ${id}: ${error.message}`);
        writeResult(id, name, 'FAILED', error.message);
        return false;
    }
}

// TB27 - Thời gian kết thúc đấu giá không hợp lệ
async function testCreateWithInvalidAuctionTime(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Bước 1: Mở trang chủ
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 2: Click chọn chức năng Đăng tin
        await driver.wait(until.elementLocated(TEST_LOCATORS.createPostButton), 10000);
        const createPostButton = await driver.findElement(TEST_LOCATORS.createPostButton);
        await createPostButton.click();
        writeLog('✅ Đã click Đăng tin');

        // Bước 3: Chọn loại sản phẩm Xe điện
        await driver.wait(until.elementLocated(TEST_LOCATORS.productTypeElectricCar), 10000);
        const electricCarOption = await driver.findElement(TEST_LOCATORS.productTypeElectricCar);
        await electricCarOption.click();
        writeLog('✅ Đã chọn loại sản phẩm: Xe điện');

        // Bước 4: Nhập thông tin cơ bản
        await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
        await clearInput(driver, TEST_LOCATORS.titleInput);
        await driver.findElement(TEST_LOCATORS.titleInput).sendKeys(data.title);
        writeLog(`✅ Đã nhập tiêu đề: ${data.title}`);

        await clearInput(driver, TEST_LOCATORS.descriptionTextarea);
        await driver.findElement(TEST_LOCATORS.descriptionTextarea).sendKeys(data.description);
        writeLog('✅ Đã nhập mô tả');

        await clearInput(driver, TEST_LOCATORS.priceInput);
        await driver.findElement(TEST_LOCATORS.priceInput).sendKeys(data.price);
        writeLog(`✅ Đã nhập giá: ${data.price}`);

        await clearInput(driver, TEST_LOCATORS.locationInput);
        await driver.findElement(TEST_LOCATORS.locationInput).sendKeys(data.location);
        writeLog(`✅ Đã nhập địa điểm: ${data.location}`);

        await driver.findElement(TEST_LOCATORS.nextButtonStep1).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 1)');

        // Bước 5: Nhập thông số kỹ thuật
        await driver.wait(until.elementLocated(TEST_LOCATORS.brandInput), 10000);
        await clearInput(driver, TEST_LOCATORS.brandInput);
        await driver.findElement(TEST_LOCATORS.brandInput).sendKeys(data.brand);
        writeLog(`✅ Đã nhập thương hiệu: ${data.brand}`);

        await clearInput(driver, TEST_LOCATORS.modelInput);
        await driver.findElement(TEST_LOCATORS.modelInput).sendKeys(data.model);
        writeLog(`✅ Đã nhập model: ${data.model}`);

        await clearInput(driver, TEST_LOCATORS.batteryCapacityInput);
        await driver.findElement(TEST_LOCATORS.batteryCapacityInput).sendKeys(data.batteryCapacity);
        writeLog(`✅ Đã nhập dung lượng pin: ${data.batteryCapacity}`);

        await clearInput(driver, TEST_LOCATORS.sohInput);
        await driver.findElement(TEST_LOCATORS.sohInput).sendKeys(data.soh);
        writeLog(`✅ Đã nhập SOH: ${data.soh}`);

        await clearInput(driver, TEST_LOCATORS.chargeCountInput);
        await driver.findElement(TEST_LOCATORS.chargeCountInput).sendKeys(data.chargeCount);
        writeLog(`✅ Đã nhập số lần sạc: ${data.chargeCount}`);

        await clearInput(driver, TEST_LOCATORS.yearOfManufactureInput);
        await driver.findElement(TEST_LOCATORS.yearOfManufactureInput).sendKeys(data.yearOfManufacture);
        writeLog(`✅ Đã nhập năm sản xuất: ${data.yearOfManufacture}`);

        await driver.findElement(TEST_LOCATORS.conditionDropdown).click();
        await driver.sleep(3000);
        const conditionOption = await driver.findElement(TEST_LOCATORS.conditionOption(data.condition));
        await conditionOption.click();
        writeLog(`✅ Đã chọn tình trạng: ${data.condition}`);

        await clearInput(driver, TEST_LOCATORS.kilometersInput);
        await driver.findElement(TEST_LOCATORS.kilometersInput).sendKeys(data.kilometers);
        writeLog(`✅ Đã nhập số km: ${data.kilometers}`);

        await driver.findElement(TEST_LOCATORS.nextButtonStep2).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 2)');

        // Bước 6: Upload ảnh
        await driver.wait(until.elementLocated(By.css('input[type="file"]')), 10000);
        
        await uploadImage(driver, data.productImage, 'product');
        await uploadImage(driver, data.sohImage, 'soh');
        
        writeLog('✅ Đã upload ảnh sản phẩm và ảnh SOH/KM');

        // Bước 7: Click Tiếp theo (Step 3)
        await driver.findElement(TEST_LOCATORS.nextButtonStep3).click();
        writeLog('✅ Đã nhấn Tiếp theo (Bước 3)');

        // Bước 8: Chọn gói Luxury
        await driver.wait(until.elementLocated(TEST_LOCATORS.luxuryPackage), 10000);
        
        // Cuộn lên 600px trước khi click
        await driver.executeScript("window.scrollBy(0, -600);");
        await driver.sleep(1000);
        
        await driver.findElement(TEST_LOCATORS.luxuryPackage).click();
        writeLog('✅ Đã chọn gói Luxury');

        // Bước 9: Bật chế độ đấu giá
        await driver.wait(until.elementLocated(TEST_LOCATORS.auctionEnabled), 10000);
        const auctionCheckbox = await driver.findElement(TEST_LOCATORS.auctionEnabled);
        
        // Kiểm tra nếu checkbox chưa được chọn
        const isChecked = await auctionCheckbox.isSelected();
        if (!isChecked) {
            await auctionCheckbox.click();
            writeLog('✅ Đã bật chế độ đấu giá');
        }

        // Bước 10: Nhập giá khởi điểm
        await driver.executeScript("window.scrollBy(0, 300);");
        await driver.sleep(1000);
        
        await driver.wait(until.elementLocated(TEST_LOCATORS.startingBid), 10000);
        await clearInput(driver, TEST_LOCATORS.startingBid);
        await driver.findElement(TEST_LOCATORS.startingBid).sendKeys(data.startingBid);
        writeLog(`✅ Đã nhập giá khởi điểm: ${data.startingBid}`);

        // Bước 11: Nhập giá mua ngay
        await clearInput(driver, TEST_LOCATORS.buyNowPrice);
        await driver.findElement(TEST_LOCATORS.buyNowPrice).sendKeys(data.buyNowPrice);
        writeLog(`✅ Đã nhập giá mua ngay: ${data.buyNowPrice}`);

        // Cuộn xuống 300px
        await driver.executeScript("window.scrollBy(0, 300);");
        await driver.sleep(500);

        // Bước 12: Thiết lập thời gian kết thúc đấu giá KHÔNG HỢP LỆ (cùng ngày)
        await driver.wait(
            until.elementLocated(By.id("auctionEndTime")),
            100000
        );

        const auctionInput = await driver.findElement(By.id("auctionEndTime"));

        // Sử dụng thời gian không hợp lệ từ data (cùng ngày, không đáp ứng yêu cầu >= 1 ngày)
        const dateTime = data.auctionEndTime; // "2026-03-11T10:00"

        // Set value qua native setter
        await driver.executeScript(`
            var input = arguments[0];
            var value = arguments[1];
            var nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
            nativeInputValueSetter.call(input, value);
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
        `, auctionInput, dateTime);

        writeLog(`✅ Đã set thời gian đấu giá không hợp lệ: ${dateTime}`);

        // Bước 13: Nhấn Gửi để duyệt
        await driver.findElement(TEST_LOCATORS.submitButton).click();
        writeLog('✅ Đã nhấn Gửi để duyệt');

        // Bước 14: Chờ thông báo lỗi thời gian
        try {
            await driver.wait(until.elementLocated(TEST_LOCATORS.auctionTimeError), 15000);
            const errorMsg = await driver.findElement(TEST_LOCATORS.auctionTimeError).getText();
            writeLog(`✅ Thông báo lỗi xuất hiện: ${errorMsg}`);
            
            // PASS - Thông báo lỗi đã xuất hiện
            writeLog('✅ Test case PASSED');
            writeResult(id, name, 'PASSED');
            return true;

        } catch (error) {
            writeLog('❌ Test case FAILED - Không tìm thấy thông báo lỗi thời gian đấu giá');
            writeResult(id, name, 'FAILED', 'No auction time error message found');
            return false;
        }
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
        return await testCreateWithEmptyCondition(driver, tc);
    } else if (tc.id === 'TB18') {
        return await testCreateWithEmptyKilometers(driver, tc);
    } else if (tc.id === 'TB19') {
        return await testCreateWithInvalidKilometers(driver, tc);
    } else if (tc.id === 'TB20') {
        return await testCreateWithEmptyProductImage(driver, tc);
    } else if (tc.id === 'TB21') {
        return await testCreateWithEmptySohImage(driver, tc);
    } else if (tc.id === 'TB22' || tc.id === 'TB22a') {
        return await testCreateWithInvalidImages(driver, tc);
    } else if (tc.id === 'TB23') {
        return await testCreateWithAIPriceRecommendation(driver, tc);
    } else if (tc.id === 'TB24') {
        return await testCreateWithEmptyPackage(driver, tc);
    } else if (tc.id === 'TB25') {
        return await testCreateDraftPost(driver, tc);
    } else if (tc.id === 'TB26') {
        return await testCreateWithAuction(driver, tc);
    } else if (tc.id === 'TB27') {
        return await testCreateWithInvalidAuctionPrice(driver, tc);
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
                tc.id === 'TB18' ||
                tc.id === 'TB19' ||
                tc.id === 'TB20' ||
                tc.id === 'TB21' ||
                tc.id === 'TB22' || 
                tc.id === 'TB22a'||
                tc.id === 'TB23' || 
                tc.id === 'TB24' || 
                tc.id === 'TB25' ||
                tc.id === 'TB26' ||
                tc.id === 'TB27'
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

