const { Builder, By, until, Key } = require('selenium-webdriver');
const fs = require('fs');
const path = require('path');
const { login } = require('./login');

// ===== CẤU HÌNH =====
const TEST_DATA_FILE = './data/uc07-editPost-data.json';
const LOG_FILE = './logs/uc07-editPost.log';
const RESULT_FILE = './results/uc07-editPost.result.txt';


// ===== ĐỌC DATA =====
const TEST_DATA = JSON.parse(fs.readFileSync(TEST_DATA_FILE, 'utf8'));
const TEST_CASES = TEST_DATA.testCases;

// ===== LOCATORS =====
const TEST_LOCATORS = {
    // ===== MENU & NAVIGATION =====
    // Nút menu chính để mở dropdown menu
    menuButton: By.xpath("//button[starts-with(@id,'radix-') and @aria-haspopup='menu'][2]"),
    // Link điều hướng đến trang "Tin đăng của tôi"
    myPostsLink: By.xpath("//a[contains(text(),'Tin đăng của tôi')]"),

    // ===== NÚT CHỈNH SỬA =====
    // Nút "Sửa" cho bài đăng ở trạng thái Nháp
    editButton: By.xpath("(//div[normalize-space()='Nháp'])[1]/ancestor::div[contains(@class,'rounded-lg')]//button[@title='Sửa bài đăng']"),
    // Nút "Sửa" cho bài đăng ở trạng thái Chờ duyệt
    editPendingButton: By.xpath("(//div[normalize-space()='Chờ duyệt'])[1]/ancestor::div[contains(@class,'rounded-lg')]//button[contains(.,'Sửa')]"),
    // Nút "Sửa" cho bài đăng ở trạng thái Đã duyệt
    editApprovedButton: By.xpath("(//div[normalize-space()='Đã duyệt'])[1]/ancestor::div[contains(@class,'rounded-lg')]//button[contains(.,'Sửa')]"),
    // Nút "Sửa" cho bài đăng ở trạng thái Từ chối
    editRejectedButton: By.xpath("(//div[normalize-space()='Từ chối'])[1]/ancestor::div[contains(@class,'rounded-lg')]//button[contains(.,'Sửa')]"),

    // ===== BƯỚC 1 - THÔNG TIN CƠ BẢN =====
    // Input nhập Tiêu đề bài đăng
    titleInput: By.xpath("//input[@id='title']"),
    // Textarea nhập Mô tả chi tiết bài đăng
    descriptionInput: By.xpath("//textarea[@id='description']"),
    // Input nhập Giá bán bài đăng
    priceInput: By.xpath("//input[@id='price']"),
    // Input nhập Địa điểm của bài đăng
    locationInput: By.xpath("//input[@id='location']"),

    // ===== BƯỚC 4 - CHỌN GÓI TIN =====
    // Button chọn gói Luxury
    luxuryPackage: By.xpath("//div[normalize-space()='Gói Luxury']"),

    // ===== NÚT ĐIỀU HƯỚNG =====
    // Nút "Tiếp tục" để đi qua các bước chỉnh sửa
    continueButton: By.xpath("//button[contains(text(),'Tiếp tục')]"),
    // Nút "Sau" để chuyển đến trang tiếp theo trong danh sách bài đăng
    nextPageButton: By.xpath("//button[normalize-space()='Sau']"),
    // Nút "Lưu thay đổi" để lưu các chỉnh sửa bài đăng
    saveChangesButton: By.xpath("//button[contains(text(),'Lưu thay đổi')]"),

    // ===== THÔNG BÁO THÀNH CÔNG =====
    // Thông báo "Đã cập nhật bài đăng" hiển thị khi chỉnh sửa thành công
    successMessage: By.xpath("//div[contains(text(),'Đã cập nhật bài đăng')]"),

    // ===== THÔNG BÁO LỖI =====
    // Thông báo lỗi tiêu đề (khi tiêu đề không hợp lệ)
    titleErrorMessage: By.xpath("//div[contains(text(),'Tiêu đề phải có ít nhất')]"),
    // Thông báo lỗi mô tả (khi mô tả ít hơn 50 ký tự)
    descriptionErrorMessage: By.xpath("//div[contains(text(),'Mô tả phải có ít nhất 50')]"),
    // Thông báo lỗi giá (khi giá không hợp lệ)
    priceErrorMessage: By.xpath("//div[text()='Vui lòng nhập giá hợp lệ (lớn hơn 0)']"),
    // Thông báo lỗi địa điểm (khi địa điểm trống)
    locationErrorMessage: By.xpath("//div[contains(text(),'Vui lòng nhập địa điểm')]"),
    // Thông báo lỗi thương hiệu (khi thương hiệu trống)
    brandErrorMessage: By.xpath("//div[contains(text(),'Vui lòng nhập thương hiệu')]"),
    // Thông báo lỗi model (khi model trống)
    modelErrorMessage: By.xpath("//div[contains(text(),'Thiếu thông tin')]"),
    // Thông báo lỗi năm sản xuất (khi năm sản xuất ngoài phạm vi)
    yearErrorMessage: By.xpath("//div[contains(text(),'Năm sản xuất phải từ 2000 đến 2026')]"),
    // Thông báo lỗi số KM đã đi (khi số KM trống)
    kilometersErrorMessage: By.xpath("//div[contains(text(),'phải nhập số KM đã đi')]"),
    // Thông báo lỗi ảnh sản phẩm (khi ảnh trống)
    imagesErrorMessage: By.xpath("//div[contains(text(),'Vui lòng giữ lại ít nhất 1 hình ảnh sản phẩm')]"),
    // Nút xóa ảnh hiện tại
    deleteImageButton: By.xpath("//label[text()='Ảnh hiện tại']/following::button[1]"),
    // Thông báo lỗi ảnh bằng chứng SOH/KM (khi ảnh trống)
    sohKmProofErrorMessage: By.xpath("//div[contains(text(),'Vui lòng giữ lại ảnh bằng chứng')]"),
    // Nút xóa ảnh bằng chứng hiện tại
    deleteSohKmProofButton: By.xpath("//label[text()='Ảnh bằng chứng hiện tại']/following::button[1]")
};

// ===== BƯỚC 2 - THÔNG SỐ KỸ THUẬT =====
// Input nhập Thương hiệu xe
TEST_LOCATORS.brandInput = By.xpath("//input[@id='brand']");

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
    fs.writeFileSync(LOG_FILE, `===== TEST CHỈNH SỬA BÀI ĐĂNG =====\n🔐 Đăng nhập...\n\n`);
    fs.writeFileSync(RESULT_FILE, `===== KẾT QUẢ TEST CHỈNH SỬA BÀI ĐĂNG =====\n`);
}

// ===== HELPER FUNCTIONS =====
async function clearInput(driver, locator) {
    const input = await driver.findElement(locator);
    await input.click();
    await input.clear();
    // Xóa bằng Ctrl+A và Delete để đảm bảo
    await input.sendKeys('\uE009a'); // Ctrl+A
    await input.sendKeys('\uE017'); // Delete
}

// Hàm chung để tìm bài đăng theo trạng thái
async function findPostByStatus(driver, statusLocator, statusName) {
    try {
        const editButton = await driver.findElement(statusLocator);
        return true;
    } catch (error) {
        return false;
    }
}

// Hàm chung để tìm và click vào nút "Sửa" của bài đăng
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

    // Click nút "Sửa"
    await driver.wait(until.elementLocated(statusLocator), 10000);
    const editButton = await driver.findElement(statusLocator);
    await editButton.click();
    writeLog(`✅ Đã click nút "Sửa" cho bài đăng ${statusName}`);
    
    return true;
}

// ===== TEST CASE FUNCTIONS =====

// SB01 - Chỉnh sửa bài đăng ở trạng thái Nháp
async function testEditDraftPost(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Bước 1: Mở trang chủ
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 2: Click vào menu chính
        await driver.wait(until.elementLocated(TEST_LOCATORS.menuButton), 10000);
        const menuButton = await driver.findElement(TEST_LOCATORS.menuButton);
        await menuButton.click();
        writeLog('✅ Đã click vào menu chính');

        // Chờ dropdown xuất hiện
        await driver.sleep(3000);

        // Bước 3: Click "Tin đăng của tôi"
        await driver.wait(until.elementLocated(TEST_LOCATORS.myPostsLink), 10000);
        const myPostsLink = await driver.findElement(TEST_LOCATORS.myPostsLink);
        await myPostsLink.click();
        writeLog('✅ Đã click vào "Tin đăng của tôi"');

        // Chờ trang tải
        await driver.sleep(3000);

        // Bước 4: Tìm và click vào bài "Nháp"
        const foundDraft = await findAndClickEditPost(driver, TEST_LOCATORS.editButton, 'Nháp');
        if (!foundDraft) {
            writeResult(id, name, 'FAILED', 'No draft post found');
            return false;
        }

        // Chờ form tải 5 giây
        await driver.sleep(5000);

        // Bước 6: Chỉnh sửa thông tin bài đăng (xóa và nhập địa điểm mới)
        await driver.wait(until.elementLocated(TEST_LOCATORS.locationInput), 10000);
        const locationInput = await driver.findElement(TEST_LOCATORS.locationInput);
        
        // Lấy giá trị hiện tại
        const currentLocation = await locationInput.getAttribute('value');
        writeLog(`📍 Địa điểm hiện tại: ${currentLocation}`);

        // Xóa dữ liệu cũ
        await locationInput.click();
        await locationInput.sendKeys(Key.CONTROL, "a");
        await locationInput.sendKeys(Key.DELETE);
        
        // Nhập địa điểm mới
        const newLocationInput = await driver.findElement(TEST_LOCATORS.locationInput);
        await newLocationInput.click();
        await newLocationInput.sendKeys(data.newLocation);
        writeLog(`✅ Đã thay đổi địa điểm thành: ${data.newLocation}`);

        // Bước 7: Click "Tiếp tục" lần 1
        await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
        let continueBtn = await driver.findElement(TEST_LOCATORS.continueButton);
        await continueBtn.click();
        writeLog('✅ Đã nhấn "Tiếp tục" lần 1');
        await driver.sleep(3000);

        // Bước 8: Click "Tiếp tục" lần 2
        await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
        continueBtn = await driver.findElement(TEST_LOCATORS.continueButton);
        await continueBtn.click();
        writeLog('✅ Đã nhấn "Tiếp tục" lần 2');
        await driver.sleep(3000);

        // Bước 9: Click "Tiếp tục" lần 3
        await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
        continueBtn = await driver.findElement(TEST_LOCATORS.continueButton);
        await continueBtn.click();
        writeLog('✅ Đã nhấn "Tiếp tục" lần 3');
        await driver.sleep(3000);

        // Bước 10: Chọn gói tin (Gói Luxury)
        await driver.wait(until.elementLocated(TEST_LOCATORS.luxuryPackage), 10000);
        const luxuryPackageBtn = await driver.findElement(TEST_LOCATORS.luxuryPackage);
        await luxuryPackageBtn.click();
        writeLog('✅ Đã chọn gói Luxury');
        await driver.sleep(3000);

        // Bước 11: Click "Lưu thay đổi"
        await driver.wait(until.elementLocated(TEST_LOCATORS.saveChangesButton), 10000);
        const saveChangesBtn = await driver.findElement(TEST_LOCATORS.saveChangesButton);
        await saveChangesBtn.click();
        writeLog('✅ Đã nhấn "Lưu thay đổi"');

        // Bước 12: Chờ thông báo thành công
        try {
            await driver.wait(until.elementLocated(TEST_LOCATORS.successMessage), 10000);
            const successMsg = await driver.findElement(TEST_LOCATORS.successMessage).getText();
            writeLog(`✅ Thông báo: ${successMsg}`);
            
            if (successMsg.includes('Đã cập nhật bài đăng')) {
                writeLog('✅ Test case PASSED');
                writeResult(id, name, 'PASSED');
                return true;
            } else {
                writeLog('❌ Test case FAILED - Thông báo không đúng');
                writeResult(id, name, 'FAILED', 'Success message incorrect');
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

// SB02 - Chỉnh sửa bài đăng ở trạng thái Chờ duyệt
async function testEditPendingPost(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Bước 1: Mở trang chủ
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 2: Click vào menu chính
        await driver.wait(until.elementLocated(TEST_LOCATORS.menuButton), 10000);
        const menuButton = await driver.findElement(TEST_LOCATORS.menuButton);
        await menuButton.click();
        writeLog('✅ Đã click vào menu chính');

        // Chờ dropdown xuất hiện
        await driver.sleep(3000);

        // Bước 3: Click "Tin đăng của tôi"
        await driver.wait(until.elementLocated(TEST_LOCATORS.myPostsLink), 10000);
        const myPostsLink = await driver.findElement(TEST_LOCATORS.myPostsLink);
        await myPostsLink.click();
        writeLog('✅ Đã click vào "Tin đăng của tôi"');

        // Chờ trang tải
        await driver.sleep(3000);

        // Bước 4: Tìm và click vào bài "Chờ duyệt"
        const foundPending = await findAndClickEditPost(driver, TEST_LOCATORS.editPendingButton, 'Chờ duyệt');
        if (!foundPending) {
            writeResult(id, name, 'FAILED', 'No pending post found');
            return false;
        }

        // Chờ form tải 5 giây
        await driver.sleep(5000);

        // Bước 5: Chỉnh sửa thông tin bài đăng (xóa và nhập địa điểm mới)
        await driver.wait(until.elementLocated(TEST_LOCATORS.locationInput), 10000);
        const locationInput = await driver.findElement(TEST_LOCATORS.locationInput);
        
        // Lấy giá trị hiện tại
        const currentLocation = await locationInput.getAttribute('value');
        writeLog(`📍 Địa điểm hiện tại: ${currentLocation}`);

        // Xóa dữ liệu cũ
        await locationInput.click();
        await locationInput.sendKeys(Key.CONTROL, "a");
        await locationInput.sendKeys(Key.DELETE);
        
        // Nhập địa điểm mới
        const newLocationInput = await driver.findElement(TEST_LOCATORS.locationInput);
        await newLocationInput.click();
        await newLocationInput.sendKeys(data.newLocation);
        writeLog(`✅ Đã thay đổi địa điểm thành: ${data.newLocation}`);

        // Bước 6: Click "Tiếp tục" lần 1
        await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
        let continueBtn = await driver.findElement(TEST_LOCATORS.continueButton);
        await continueBtn.click();
        writeLog('✅ Đã nhấn "Tiếp tục" lần 1');
        await driver.sleep(3000);

        // Bước 7: Click "Tiếp tục" lần 2
        await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
        continueBtn = await driver.findElement(TEST_LOCATORS.continueButton);
        await continueBtn.click();
        writeLog('✅ Đã nhấn "Tiếp tục" lần 2');
        await driver.sleep(3000);

        // Bước 8: Click "Tiếp tục" lần 3
        await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
        continueBtn = await driver.findElement(TEST_LOCATORS.continueButton);
        await continueBtn.click();
        writeLog('✅ Đã nhấn "Tiếp tục" lần 3');
        await driver.sleep(3000);

        // Bước 9: Chọn gói tin (Gói Luxury)
        await driver.wait(until.elementLocated(TEST_LOCATORS.luxuryPackage), 10000);
        const luxuryPackageBtn = await driver.findElement(TEST_LOCATORS.luxuryPackage);
        await luxuryPackageBtn.click();
        writeLog('✅ Đã chọn gói Luxury');
        await driver.sleep(3000);

        // Bước 10: Click "Lưu thay đổi"
        await driver.wait(until.elementLocated(TEST_LOCATORS.saveChangesButton), 10000);
        const saveChangesBtn = await driver.findElement(TEST_LOCATORS.saveChangesButton);
        await saveChangesBtn.click();
        writeLog('✅ Đã nhấn "Lưu thay đổi"');

        // Bước 11: Chờ thông báo thành công
        try {
            await driver.wait(until.elementLocated(TEST_LOCATORS.successMessage), 10000);
            const successMsg = await driver.findElement(TEST_LOCATORS.successMessage).getText();
            writeLog(`✅ Thông báo: ${successMsg}`);
            
            if (successMsg.includes('Đã cập nhật bài đăng')) {
                writeLog('✅ Test case PASSED');
                writeResult(id, name, 'PASSED');
                return true;
            } else {
                writeLog('❌ Test case FAILED - Thông báo không đúng');
                writeResult(id, name, 'FAILED', 'Success message incorrect');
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

// SB03 - Chỉnh sửa bài đăng ở trạng thái Đã duyệt
async function testEditApprovedPost(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Bước 1: Mở trang chủ
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 2: Click vào menu chính
        await driver.wait(until.elementLocated(TEST_LOCATORS.menuButton), 10000);
        const menuButton = await driver.findElement(TEST_LOCATORS.menuButton);
        await menuButton.click();
        writeLog('✅ Đã click vào menu chính');

        // Chờ dropdown xuất hiện
        await driver.sleep(3000);

        // Bước 3: Click "Tin đăng của tôi"
        await driver.wait(until.elementLocated(TEST_LOCATORS.myPostsLink), 10000);
        const myPostsLink = await driver.findElement(TEST_LOCATORS.myPostsLink);
        await myPostsLink.click();
        writeLog('✅ Đã click vào "Tin đăng của tôi"');

        // Chờ trang tải
        await driver.sleep(3000);

        // Bước 4: Tìm và click vào bài "Đã duyệt"
        const foundApproved = await findAndClickEditPost(driver, TEST_LOCATORS.editApprovedButton, 'Đã duyệt');
        if (!foundApproved) {
            writeResult(id, name, 'FAILED', 'No approved post found');
            return false;
        }

        // Chờ form tải 5 giây
        await driver.sleep(5000);

        // Bước 5: Chỉnh sửa thông tin bài đăng (xóa và nhập địa điểm mới)
        await driver.wait(until.elementLocated(TEST_LOCATORS.locationInput), 10000);
        const locationInput = await driver.findElement(TEST_LOCATORS.locationInput);
        
        // Lấy giá trị hiện tại
        const currentLocation = await locationInput.getAttribute('value');
        writeLog(`📍 Địa điểm hiện tại: ${currentLocation}`);

        // Xóa dữ liệu cũ
        await locationInput.click();
        await locationInput.sendKeys(Key.CONTROL, "a");
        await locationInput.sendKeys(Key.DELETE);
        
        // Nhập địa điểm mới
        const newLocationInput = await driver.findElement(TEST_LOCATORS.locationInput);
        await newLocationInput.click();
        await newLocationInput.sendKeys(data.newLocation);
        writeLog(`✅ Đã thay đổi địa điểm thành: ${data.newLocation}`);

        // Bước 6: Click "Tiếp tục" lần 1
        await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
        let continueBtn = await driver.findElement(TEST_LOCATORS.continueButton);
        await continueBtn.click();
        writeLog('✅ Đã nhấn "Tiếp tục" lần 1');
        await driver.sleep(3000);

        // Bước 7: Click "Tiếp tục" lần 2
        await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
        continueBtn = await driver.findElement(TEST_LOCATORS.continueButton);
        await continueBtn.click();
        writeLog('✅ Đã nhấn "Tiếp tục" lần 2');
        await driver.sleep(3000);

        // Bước 8: Click "Tiếp tục" lần 3
        await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
        continueBtn = await driver.findElement(TEST_LOCATORS.continueButton);
        await continueBtn.click();
        writeLog('✅ Đã nhấn "Tiếp tục" lần 3');
        await driver.sleep(3000);

        // Bước 9: Chọn gói tin (Gói Luxury)
        await driver.wait(until.elementLocated(TEST_LOCATORS.luxuryPackage), 10000);
        const luxuryPackageBtn = await driver.findElement(TEST_LOCATORS.luxuryPackage);
        await luxuryPackageBtn.click();
        writeLog('✅ Đã chọn gói Luxury');
        await driver.sleep(3000);

        // Bước 10: Click "Lưu thay đổi"
        await driver.wait(until.elementLocated(TEST_LOCATORS.saveChangesButton), 10000);
        const saveChangesBtn = await driver.findElement(TEST_LOCATORS.saveChangesButton);
        await saveChangesBtn.click();
        writeLog('✅ Đã nhấn "Lưu thay đổi"');

        // Bước 11: Chờ thông báo thành công
        try {
            await driver.wait(until.elementLocated(TEST_LOCATORS.successMessage), 10000);
            const successMsg = await driver.findElement(TEST_LOCATORS.successMessage).getText();
            writeLog(`✅ Thông báo: ${successMsg}`);
            
            if (successMsg.includes('Đã cập nhật bài đăng')) {
                writeLog('✅ Test case PASSED');
                writeResult(id, name, 'PASSED');
                return true;
            } else {
                writeLog('❌ Test case FAILED - Thông báo không đúng');
                writeResult(id, name, 'FAILED', 'Success message incorrect');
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

// SB04 - Chỉnh sửa bài đăng ở trạng thái Từ chối
async function testEditRejectedPost(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Bước 1: Mở trang chủ
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 2: Click vào menu chính
        await driver.wait(until.elementLocated(TEST_LOCATORS.menuButton), 10000);
        const menuButton = await driver.findElement(TEST_LOCATORS.menuButton);
        await menuButton.click();
        writeLog('✅ Đã click vào menu chính');

        // Chờ dropdown xuất hiện
        await driver.sleep(3000);

        // Bước 3: Click "Tin đăng của tôi"
        await driver.wait(until.elementLocated(TEST_LOCATORS.myPostsLink), 10000);
        const myPostsLink = await driver.findElement(TEST_LOCATORS.myPostsLink);
        await myPostsLink.click();
        writeLog('✅ Đã click vào "Tin đăng của tôi"');

        // Chờ trang tải
        await driver.sleep(3000);

        // Bước 4: Tìm và click vào bài "Từ chối"
        const foundRejected = await findAndClickEditPost(driver, TEST_LOCATORS.editRejectedButton, 'Từ chối');
        if (!foundRejected) {
            writeResult(id, name, 'FAILED', 'No rejected post found');
            return false;
        }

        // Chờ form tải 5 giây
        await driver.sleep(5000);

        // Bước 5: Chỉnh sửa thông tin bài đăng (xóa và nhập địa điểm mới)
        await driver.wait(until.elementLocated(TEST_LOCATORS.locationInput), 10000);
        const locationInput = await driver.findElement(TEST_LOCATORS.locationInput);
        
        // Lấy giá trị hiện tại
        const currentLocation = await locationInput.getAttribute('value');
        writeLog(`📍 Địa điểm hiện tại: ${currentLocation}`);

        // Xóa dữ liệu cũ
        await locationInput.click();
        await locationInput.sendKeys(Key.CONTROL, "a");
        await locationInput.sendKeys(Key.DELETE);
        
        // Nhập địa điểm mới
        const newLocationInput = await driver.findElement(TEST_LOCATORS.locationInput);
        await newLocationInput.click();
        await newLocationInput.sendKeys(data.newLocation);
        writeLog(`✅ Đã thay đổi địa điểm thành: ${data.newLocation}`);

        // Bước 7: Click "Tiếp tục" lần 1
        await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
        let continueBtn = await driver.findElement(TEST_LOCATORS.continueButton);
        await continueBtn.click();
        writeLog('✅ Đã nhấn "Tiếp tục" lần 1');
        await driver.sleep(3000);

        // Bước 8: Click "Tiếp tục" lần 2
        await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
        continueBtn = await driver.findElement(TEST_LOCATORS.continueButton);
        await continueBtn.click();
        writeLog('✅ Đã nhấn "Tiếp tục" lần 2');
        await driver.sleep(3000);

        // Bước 9: Click "Tiếp tục" lần 3
        await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
        continueBtn = await driver.findElement(TEST_LOCATORS.continueButton);
        await continueBtn.click();
        writeLog('✅ Đã nhấn "Tiếp tục" lần 3');
        await driver.sleep(3000);

        // Bước 10: Chọn gói tin (Gói Luxury)
        await driver.wait(until.elementLocated(TEST_LOCATORS.luxuryPackage), 10000);
        const luxuryPackageBtn = await driver.findElement(TEST_LOCATORS.luxuryPackage);
        await luxuryPackageBtn.click();
        writeLog('✅ Đã chọn gói Luxury');
        await driver.sleep(3000);

        // Bước 11: Click "Lưu thay đổi"
        await driver.wait(until.elementLocated(TEST_LOCATORS.saveChangesButton), 10000);
        const saveChangesBtn = await driver.findElement(TEST_LOCATORS.saveChangesButton);
        await saveChangesBtn.click();
        writeLog('✅ Đã nhấn "Lưu thay đổi"');

        // Bước 12: Chờ thông báo thành công
        try {
            await driver.wait(until.elementLocated(TEST_LOCATORS.successMessage), 10000);
            const successMsg = await driver.findElement(TEST_LOCATORS.successMessage).getText();
            writeLog(`✅ Thông báo: ${successMsg}`);
            
            if (successMsg.includes('Đã cập nhật bài đăng')) {
                writeLog('✅ Test case PASSED');
                writeResult(id, name, 'PASSED');
                return true;
            } else {
                writeLog('❌ Test case FAILED - Thông báo không đúng');
                writeResult(id, name, 'FAILED', 'Success message incorrect');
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

// SB05 - Để trống Tiêu đề
async function testTitleEmptyValidation(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Bước 1: Mở trang chủ
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 2: Click vào menu chính
        await driver.wait(until.elementLocated(TEST_LOCATORS.menuButton), 10000);
        const menuButton = await driver.findElement(TEST_LOCATORS.menuButton);
        await menuButton.click();
        writeLog('✅ Đã click vào menu chính');

        // Chờ dropdown xuất hiện
        await driver.sleep(3000);

        // Bước 3: Click "Tin đăng của tôi"
        await driver.wait(until.elementLocated(TEST_LOCATORS.myPostsLink), 10000);
        const myPostsLink = await driver.findElement(TEST_LOCATORS.myPostsLink);
        await myPostsLink.click();
        writeLog('✅ Đã click vào "Tin đăng của tôi"');

        // Chờ trang tải
        await driver.sleep(3000);

        // Bước 4: Tìm và click vào bài "Chờ duyệt" để chỉnh sửa
        const foundPending = await findAndClickEditPost(driver, TEST_LOCATORS.editPendingButton, 'Chờ duyệt');
        if (!foundPending) {
            writeResult(id, name, 'FAILED', 'No pending post found');
            return false;
        }

        // Chờ form tải
        await driver.sleep(5000);

        // Bước 5: Xóa Tiêu đề cũ
        await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
        const titleInput = await driver.findElement(TEST_LOCATORS.titleInput);
        const currentTitle = await titleInput.getAttribute('value');
        writeLog(`📝 Tiêu đề hiện tại: ${currentTitle}`);

        // Xóa tiêu đề
        await titleInput.sendKeys(Key.CONTROL, "a");
        await titleInput.sendKeys(Key.DELETE);

        // Bước 6: Click button "Tiếp theo"
        await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
        const continueBtn = await driver.findElement(TEST_LOCATORS.continueButton);
        await continueBtn.click();
        writeLog('✅ Đã click "Tiếp theo"');

        // Chờ hiển thị error message
        await driver.sleep(3000);

        // Bước 7: Kiểm tra hiển thị lỗi
        try {
            await driver.wait(until.elementLocated(TEST_LOCATORS.titleErrorMessage), 5000);
            const errorText = await driver.findElement(TEST_LOCATORS.titleErrorMessage).getText();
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

// SB06 - Để trống Mô tả chi tiết
async function testDescriptionEmptyValidation(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Bước 1: Mở trang chủ
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 2: Click vào menu chính
        await driver.wait(until.elementLocated(TEST_LOCATORS.menuButton), 10000);
        const menuButton = await driver.findElement(TEST_LOCATORS.menuButton);
        await menuButton.click();
        writeLog('✅ Đã click vào menu chính');

        // Chờ dropdown xuất hiện
        await driver.sleep(3000);

        // Bước 3: Click "Tin đăng của tôi"
        await driver.wait(until.elementLocated(TEST_LOCATORS.myPostsLink), 10000);
        const myPostsLink = await driver.findElement(TEST_LOCATORS.myPostsLink);
        await myPostsLink.click();
        writeLog('✅ Đã click vào "Tin đăng của tôi"');

        // Chờ trang tải
        await driver.sleep(3000);

        // Bước 4: Tìm và click vào bài "Chờ duyệt" để chỉnh sửa
        const foundPending = await findAndClickEditPost(driver, TEST_LOCATORS.editPendingButton, 'Chờ duyệt');
        if (!foundPending) {
            writeResult(id, name, 'FAILED', 'No pending post found');
            return false;
        }

        // Chờ form tải
        await driver.sleep(5000);

        // Bước 5: Để trống trường Mô tả chi tiết
        await driver.wait(until.elementLocated(TEST_LOCATORS.descriptionInput), 10000);
        const descriptionInput = await driver.findElement(TEST_LOCATORS.descriptionInput);
        const currentDescription = await descriptionInput.getAttribute('value');
        writeLog(`📝 Mô tả hiện tại: ${currentDescription}`);

        // Xóa mô tả
        await descriptionInput.click();
        await descriptionInput.sendKeys(Key.CONTROL, "a");
        await descriptionInput.sendKeys(Key.DELETE);

        // Bước 6: Click button "Tiếp theo"
        await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
        const continueBtn = await driver.findElement(TEST_LOCATORS.continueButton);
        await continueBtn.click();
        writeLog('✅ Đã click "Tiếp theo"');

        // Chờ hiển thị error message
        await driver.sleep(3000);

        // Bước 7: Kiểm tra hiển thị lỗi
        try {
            await driver.wait(until.elementLocated(TEST_LOCATORS.descriptionErrorMessage), 5000);
            const errorText = await driver.findElement(TEST_LOCATORS.descriptionErrorMessage).getText();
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

// SB07 - Mô tả chi tiết không hợp lệ (ít hơn 50 ký tự)
async function testDescriptionInvalidValidation(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Bước 1: Mở trang chủ
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 2: Click vào menu chính
        await driver.wait(until.elementLocated(TEST_LOCATORS.menuButton), 10000);
        const menuButton = await driver.findElement(TEST_LOCATORS.menuButton);
        await menuButton.click();
        writeLog('✅ Đã click vào menu chính');

        // Chờ dropdown xuất hiện
        await driver.sleep(3000);

        // Bước 3: Click "Tin đăng của tôi"
        await driver.wait(until.elementLocated(TEST_LOCATORS.myPostsLink), 10000);
        const myPostsLink = await driver.findElement(TEST_LOCATORS.myPostsLink);
        await myPostsLink.click();
        writeLog('✅ Đã click vào "Tin đăng của tôi"');

        // Chờ trang tải
        await driver.sleep(3000);

        // Bước 4: Tìm và click vào bài "Chờ duyệt" để chỉnh sửa
        const foundPending = await findAndClickEditPost(driver, TEST_LOCATORS.editPendingButton, 'Chờ duyệt');
        if (!foundPending) {
            writeResult(id, name, 'FAILED', 'No pending post found');
            return false;
        }

        // Chờ form tải
        await driver.sleep(10000);

        // Bước 5: Nhập mô tả không hợp lệ (ít hơn 50 ký tự)
        await driver.wait(until.elementLocated(TEST_LOCATORS.descriptionInput), 10000);
        const descriptionInput = await driver.findElement(TEST_LOCATORS.descriptionInput);
        const currentDescription = await descriptionInput.getAttribute('value');
        writeLog(`📝 Mô tả hiện tại: ${currentDescription}`);

        // Xóa mô tả cũ
        await descriptionInput.click();
        await descriptionInput.sendKeys(Key.CONTROL, "a");
        await descriptionInput.sendKeys(Key.DELETE);
        
        // Nhập mô tả không hợp lệ
        await descriptionInput.sendKeys(data.description);
        writeLog(`📝 Đã nhập mô tả không hợp lệ: "${data.description}" (${data.description.length} ký tự)`);

        // Bước 6: Click button "Tiếp tục"
        await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
        const continueBtn = await driver.findElement(TEST_LOCATORS.continueButton);
        await continueBtn.click();
        writeLog('✅ Đã click "Tiếp tục"');

        // Chờ hiển thị error message
        await driver.sleep(3000);

        // Bước 7: Kiểm tra hiển thị lỗi
        try {
            await driver.wait(until.elementLocated(TEST_LOCATORS.descriptionErrorMessage), 5000);
            const errorText = await driver.findElement(TEST_LOCATORS.descriptionErrorMessage).getText();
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

// SB08 - Để trống giá bán
async function testEmptyPriceValidation(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Bước 1: Mở trang chủ
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 2: Click vào menu chính
        await driver.wait(until.elementLocated(TEST_LOCATORS.menuButton), 10000);
        const menuButton = await driver.findElement(TEST_LOCATORS.menuButton);
        await menuButton.click();
        writeLog('✅ Đã click vào menu chính');

        // Chờ dropdown xuất hiện
        await driver.sleep(3000);

        // Bước 3: Click "Tin đăng của tôi"
        await driver.wait(until.elementLocated(TEST_LOCATORS.myPostsLink), 10000);
        const myPostsLink = await driver.findElement(TEST_LOCATORS.myPostsLink);
        await myPostsLink.click();
        writeLog('✅ Đã click vào "Tin đăng của tôi"');

        // Chờ trang tải
        await driver.sleep(3000);

        // Bước 4: Tìm và click vào bài "Chờ duyệt" để chỉnh sửa
        const foundPending = await findAndClickEditPost(driver, TEST_LOCATORS.editPendingButton, 'Chờ duyệt');
        if (!foundPending) {
            writeResult(id, name, 'FAILED', 'No pending post found');
            return false;
        }

        // Chờ form tải
        await driver.sleep(5000);

        // Bước 5: Để trống trường Giá bán
        await driver.wait(until.elementLocated(TEST_LOCATORS.priceInput), 10000);
        const priceInput = await driver.findElement(TEST_LOCATORS.priceInput);
        const currentPrice = await priceInput.getAttribute('value');
        writeLog(`💰 Giá hiện tại: ${currentPrice}`);

        // Xóa giá
        await priceInput.click();
        await priceInput.sendKeys(Key.CONTROL, "a");
        await priceInput.sendKeys(Key.DELETE);
        writeLog('✅ Đã để trống trường giá bán');

        // Bước 6: Nhập đầy đủ các trường còn lại
        // Nhập tiêu đề
        await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
        const titleInput = await driver.findElement(TEST_LOCATORS.titleInput);
        await titleInput.click();
        await titleInput.sendKeys(Key.CONTROL, "a");
        await titleInput.sendKeys(Key.DELETE);
        await titleInput.sendKeys(data.title);
        writeLog(`📝 Đã nhập tiêu đề: "${data.title}"`);

        // Nhập mô tả
        await driver.wait(until.elementLocated(TEST_LOCATORS.descriptionInput), 10000);
        const descriptionInput = await driver.findElement(TEST_LOCATORS.descriptionInput);
        await clearInput(driver, TEST_LOCATORS.descriptionInput);
        await descriptionInput.sendKeys(data.description);
        writeLog(`📝 Đã nhập mô tả: "${data.description.substring(0, 50)}..."`);

        // Nhập địa điểm
        await driver.wait(until.elementLocated(TEST_LOCATORS.locationInput), 10000);
        const locationInput = await driver.findElement(TEST_LOCATORS.locationInput);
        await clearInput(driver, TEST_LOCATORS.locationInput);
        await locationInput.sendKeys(data.location);
        writeLog(`📍 Đã nhập địa điểm: "${data.location}"`);

        // Bước 7: Click button "Tiếp theo"
        await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
        const continueBtn = await driver.findElement(TEST_LOCATORS.continueButton);
        await continueBtn.click();
        writeLog('✅ Đã click "Tiếp theo"');

        // Chờ hiển thị error message
        await driver.sleep(3000);

        // Bước 8: Kiểm tra hiển thị lỗi
        try {
            await driver.wait(until.elementLocated(TEST_LOCATORS.priceErrorMessage), 5000);
            const errorText = await driver.findElement(TEST_LOCATORS.priceErrorMessage).getText();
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

// SB09 - Giá bán không hợp lệ
async function testInvalidPriceValidation(driver, tc) {
    const { id, name, data } = tc;
    
    // Nếu có variations, test từng variation
    if (data.variations && data.variations.length > 0) {
        writeLog(`\n🧪 Chạy test case: ${id} - ${name} (${data.variations.length} variations)`);
        let allPassed = true;

        for (let i = 0; i < data.variations.length; i++) {
            const variation = data.variations[i];
            const varData = {
                ...data,
                ...variation
            };
            
            writeLog(`\n🔄 Test variation ${i + 1}/${data.variations.length}: price="${variation.price}"`);

            try {
                // Bước 1: Mở trang chủ
                await driver.get('http://localhost:3000/');
                writeLog('✅ Đã mở trang chủ');

                // Bước 2: Click vào menu chính
                await driver.wait(until.elementLocated(TEST_LOCATORS.menuButton), 10000);
                const menuButton = await driver.findElement(TEST_LOCATORS.menuButton);
                await menuButton.click();
                writeLog('✅ Đã click vào menu chính');

                // Chờ dropdown xuất hiện
                await driver.sleep(3000);

                // Bước 3: Click "Tin đăng của tôi"
                await driver.wait(until.elementLocated(TEST_LOCATORS.myPostsLink), 10000);
                const myPostsLink = await driver.findElement(TEST_LOCATORS.myPostsLink);
                await myPostsLink.click();
                writeLog('✅ Đã click vào "Tin đăng của tôi"');

                // Chờ trang tải
                await driver.sleep(3000);

                // Bước 4: Tìm và click vào bài "Chờ duyệt" để chỉnh sửa
                const foundPending = await findAndClickEditPost(driver, TEST_LOCATORS.editPendingButton, 'Chờ duyệt');
                if (!foundPending) {
                    writeLog('❌ Không tìm thấy bài "Chờ duyệt"');
                    allPassed = false;
                    continue;
                }

                // Chờ form tải
                await driver.sleep(5000);


                // Bước 5: Nhập giá bán không hợp lệ
                await driver.wait(until.elementLocated(TEST_LOCATORS.priceInput), 10000);
                const price = await driver.findElement(TEST_LOCATORS.priceInput);
                await price.click();
                await price.sendKeys(Key.CONTROL, "a");
                await price.sendKeys(Key.DELETE);
                await price.sendKeys(varData.price);
                writeLog(`💰 Đã nhập giá không hợp lệ: "${varData.price}"`);

                // Bước 6: Nhập đầy đủ các trường còn lại
                // Nhập tiêu đề
                await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
                const titleInput = await driver.findElement(TEST_LOCATORS.titleInput);
                await clearInput(driver, TEST_LOCATORS.titleInput);
                await titleInput.sendKeys(varData.title);
                writeLog(`📝 Đã nhập tiêu đề: "${varData.title}"`);

                // Nhập mô tả
                await driver.wait(until.elementLocated(TEST_LOCATORS.descriptionInput), 10000);
                const descriptionInput = await driver.findElement(TEST_LOCATORS.descriptionInput);
                await clearInput(driver, TEST_LOCATORS.descriptionInput);
                await descriptionInput.sendKeys(varData.description);
                writeLog(`📝 Đã nhập mô tả: "${varData.description.substring(0, 50)}..."`);

                // Nhập địa điểm
                await driver.wait(until.elementLocated(TEST_LOCATORS.locationInput), 10000);
                const locationInput = await driver.findElement(TEST_LOCATORS.locationInput);
                await clearInput(driver, TEST_LOCATORS.locationInput);
                await locationInput.sendKeys(varData.location);
                writeLog(`📍 Đã nhập địa điểm: "${varData.location}"`);

                // Bước 7: Click button "Tiếp theo"
                await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
                const continueBtn = await driver.findElement(TEST_LOCATORS.continueButton);
                await continueBtn.click();
                writeLog('✅ Đã click "Tiếp theo"');

                // Chờ hiển thị error message
                await driver.sleep(3000);

                // Bước 8: Kiểm tra hiển thị lỗi
                try {
                    await driver.wait(until.elementLocated(TEST_LOCATORS.priceErrorMessage), 5000);
                    const errorText = await driver.findElement(TEST_LOCATORS.priceErrorMessage).getText();
                    writeLog(`✅ Thông báo lỗi xuất hiện: ${errorText}`);
                    writeLog('✅ Variation PASSED');
                } catch (error) {
                    writeLog('❌ Variation FAILED - Không tìm thấy thông báo lỗi');
                    allPassed = false;
                }
            } catch (error) {
                writeLog(`❌ Lỗi trong variation ${variation.price}: ${error.message}`);
                allPassed = false;
            }
        }

        if (allPassed) {
            writeLog('✅ Test case PASSED - Tất cả variations đều hiển thị lỗi chính xác');
            writeResult(id, name, 'PASSED');
            return true;
        } else {
            writeLog('❌ Test case FAILED - Một hoặc nhiều variations không hiển thị lỗi');
            writeResult(id, name, 'FAILED', 'Some variations failed');
            return false;
        }
    } else {
        // Fallback nếu không có variations
        writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);
        // ... code for single test
        return false;
    }
}

// SB10 - Để trống Địa điểm
async function testEmptyLocationValidation(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Bước 1: Mở trang chủ
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 2: Click vào menu chính
        await driver.wait(until.elementLocated(TEST_LOCATORS.menuButton), 10000);
        const menuButton = await driver.findElement(TEST_LOCATORS.menuButton);
        await menuButton.click();
        writeLog('✅ Đã click vào menu chính');

        // Chờ dropdown xuất hiện
        await driver.sleep(3000);

        // Bước 3: Click "Tin đăng của tôi"
        await driver.wait(until.elementLocated(TEST_LOCATORS.myPostsLink), 10000);
        const myPostsLink = await driver.findElement(TEST_LOCATORS.myPostsLink);
        await myPostsLink.click();
        writeLog('✅ Đã click vào "Tin đăng của tôi"');

        // Chờ trang tải
        await driver.sleep(3000);

        // Bước 4: Tìm và click vào bài "Chờ duyệt" để chỉnh sửa
        const foundPending = await findAndClickEditPost(driver, TEST_LOCATORS.editPendingButton, 'Chờ duyệt');
        if (!foundPending) {
            writeResult(id, name, 'FAILED', 'No pending post found');
            return false;
        }

        // Chờ form tải
        await driver.sleep(5000);

        // Bước 5: Để trống trường Địa điểm
        await driver.wait(until.elementLocated(TEST_LOCATORS.locationInput), 10000);
        const locationInput = await driver.findElement(TEST_LOCATORS.locationInput);
        const currentLocation = await locationInput.getAttribute('value');
        writeLog(`📍 Địa điểm hiện tại: ${currentLocation}`);

        // Xóa địa điểm
        await locationInput.click();
        await locationInput.sendKeys(Key.CONTROL, "a");
        await locationInput.sendKeys(Key.DELETE);
        writeLog('✅ Đã để trống trường địa điểm');

        // Bước 6: Nhập đầy đủ các trường còn lại
        // Nhập tiêu đề
        await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
        const titleInput = await driver.findElement(TEST_LOCATORS.titleInput);
        await clearInput(driver, TEST_LOCATORS.titleInput);
        await titleInput.sendKeys(data.title);
        writeLog(`📝 Đã nhập tiêu đề: "${data.title}"`);

        // Nhập mô tả
        await driver.wait(until.elementLocated(TEST_LOCATORS.descriptionInput), 10000);
        const descriptionInput = await driver.findElement(TEST_LOCATORS.descriptionInput);
        await clearInput(driver, TEST_LOCATORS.descriptionInput);
        await descriptionInput.sendKeys(data.description);
        writeLog(`📝 Đã nhập mô tả: "${data.description.substring(0, 50)}..."`);

        // Nhập giá
        await driver.wait(until.elementLocated(TEST_LOCATORS.priceInput), 10000);
        const priceInput = await driver.findElement(TEST_LOCATORS.priceInput);
        await priceInput.click();
        await priceInput.sendKeys(Key.CONTROL, "a");
        await priceInput.sendKeys(Key.DELETE);
        await priceInput.sendKeys(data.price);
        writeLog(`💰 Đã nhập giá: "${data.price}"`);

        // Bước 7: Click button "Tiếp theo"
        await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
        const continueBtn = await driver.findElement(TEST_LOCATORS.continueButton);
        await continueBtn.click();
        writeLog('✅ Đã click "Tiếp theo"');

        // Chờ hiển thị error message
        await driver.sleep(3000);

        // Bước 8: Kiểm tra hiển thị lỗi
        try {
            await driver.wait(until.elementLocated(TEST_LOCATORS.locationErrorMessage), 5000);
            const errorText = await driver.findElement(TEST_LOCATORS.locationErrorMessage).getText();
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
//SB11 - Để trống thương hiệu
async function testEmptyBrandValidation(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Bước 1: Mở trang chủ
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 2: Click vào menu chính
        await driver.wait(until.elementLocated(TEST_LOCATORS.menuButton), 10000);
        const menuButton = await driver.findElement(TEST_LOCATORS.menuButton);
        await menuButton.click();
        writeLog('✅ Đã click vào menu chính');

        // Chờ dropdown xuất hiện
        await driver.sleep(3000);

        // Bước 3: Click "Tin đăng của tôi"
        await driver.wait(until.elementLocated(TEST_LOCATORS.myPostsLink), 10000);
        const myPostsLink = await driver.findElement(TEST_LOCATORS.myPostsLink);
        await myPostsLink.click();
        writeLog('✅ Đã click vào "Tin đăng của tôi"');

        // Chờ trang tải
        await driver.sleep(3000);

        // Bước 4: Tìm và click vào bài "Chờ duyệt" để chỉnh sửa
        const foundPending = await findAndClickEditPost(driver, TEST_LOCATORS.editPendingButton, 'Chờ duyệt');
        if (!foundPending) {
            writeResult(id, name, 'FAILED', 'No pending post found');
            return false;
        }

        // Chờ form tải
        await driver.sleep(5000);

        // Bước 5: Nhập đầy đủ các trường trong Bước 1 (Thông tin cơ bản)
        // Nhập tiêu đề
        await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
        const titleInput = await driver.findElement(TEST_LOCATORS.titleInput);
        await titleInput.click();
        await titleInput.sendKeys(Key.CONTROL, "a");
        await titleInput.sendKeys(Key.DELETE);
        await titleInput.sendKeys(data.title);
        writeLog(`📝 Đã nhập tiêu đề: "${data.title}"`);

        // Nhập mô tả
        await driver.wait(until.elementLocated(TEST_LOCATORS.descriptionInput), 10000);
        const descriptionInput = await driver.findElement(TEST_LOCATORS.descriptionInput);
        await clearInput(driver, TEST_LOCATORS.descriptionInput);
        await descriptionInput.sendKeys(data.description);
        writeLog(`📝 Đã nhập mô tả: "${data.description.substring(0, 50)}..."`);

        // Nhập giá
        await driver.wait(until.elementLocated(TEST_LOCATORS.priceInput), 10000);
        const priceInput = await driver.findElement(TEST_LOCATORS.priceInput);
        await priceInput.click();
        await priceInput.sendKeys(Key.CONTROL, "a");
        await priceInput.sendKeys(Key.DELETE);
        await priceInput.sendKeys(data.price);
        writeLog(`💰 Đã nhập giá: "${data.price}"`);

        // Nhập địa điểm
        await driver.wait(until.elementLocated(TEST_LOCATORS.locationInput), 10000);
        const locationInput = await driver.findElement(TEST_LOCATORS.locationInput);
        await clearInput(driver, TEST_LOCATORS.locationInput);
        await locationInput.sendKeys(data.location);
        writeLog(`📍 Đã nhập địa điểm: "${data.location}"`);

        // Bước 6: Click button "Tiếp theo" để đi sang Bước 2
        await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
        const continueBtn = await driver.findElement(TEST_LOCATORS.continueButton);
        await continueBtn.click();
        writeLog('✅ Đã click "Tiếp theo" để sang Bước 2');

        // Chờ Bước 2 tải
        await driver.sleep(3000);

        // Bước 7: Để trống trường Thương hiệu
        await driver.wait(until.elementLocated(TEST_LOCATORS.brandInput), 15000);
        const brandInput = await driver.findElement(TEST_LOCATORS.brandInput);
        const currentBrand = await brandInput.getAttribute('value');
        writeLog(`🏷️ Thương hiệu hiện tại: ${currentBrand}`);

        // Xóa thương hiệu
        await brandInput.click();
        await brandInput.sendKeys(Key.CONTROL, "a");
        await brandInput.sendKeys(Key.DELETE);
        writeLog('✅ Đã để trống trường thương hiệu');

        // Bước 8: Nhập đầy đủ các trường còn lại trong Bước 2
        // Nhập model
        const modelInput = await driver.findElement(By.xpath("//input[@id='model']"));
        await modelInput.click();
        await modelInput.sendKeys(Key.CONTROL, "a");
        await modelInput.sendKeys(Key.DELETE);
        await modelInput.sendKeys(data.model);
        writeLog(`🚗 Đã nhập model: "${data.model}"`);

        // Bước 9: Click button "Tiếp theo"
        await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
        const continueBtnStep2 = await driver.findElement(TEST_LOCATORS.continueButton);
        await continueBtnStep2.click();
        writeLog('✅ Đã click "Tiếp theo"');

        // Chờ hiển thị error message
        await driver.sleep(3000);

        // Bước 10: Kiểm tra hiển thị lỗi
        try {
            await driver.wait(until.elementLocated(TEST_LOCATORS.brandErrorMessage), 5000);
            const errorText = await driver.findElement(TEST_LOCATORS.brandErrorMessage).getText();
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
//SB12 - Để trống Model
async function testEmptyModelValidation(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Bước 1: Mở trang chủ
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 2: Click vào menu chính
        await driver.wait(until.elementLocated(TEST_LOCATORS.menuButton), 10000);
        const menuButton = await driver.findElement(TEST_LOCATORS.menuButton);
        await menuButton.click();
        writeLog('✅ Đã click vào menu chính');

        // Chờ dropdown xuất hiện
        await driver.sleep(3000);

        // Bước 3: Click "Tin đăng của tôi"
        await driver.wait(until.elementLocated(TEST_LOCATORS.myPostsLink), 10000);
        const myPostsLink = await driver.findElement(TEST_LOCATORS.myPostsLink);
        await myPostsLink.click();
        writeLog('✅ Đã click vào "Tin đăng của tôi"');

        // Chờ trang tải
        await driver.sleep(3000);

        // Bước 4: Tìm và click vào bài "Chờ duyệt" để chỉnh sửa
        const foundPending = await findAndClickEditPost(driver, TEST_LOCATORS.editPendingButton, 'Chờ duyệt');
        if (!foundPending) {
            writeResult(id, name, 'FAILED', 'No pending post found');
            return false;
        }

        // Chờ form tải
        await driver.sleep(5000);

        // Bước 6: Click button "Tiếp theo" để đi sang Bước 2
        await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
        const continueBtn = await driver.findElement(TEST_LOCATORS.continueButton);
        await continueBtn.click();
        writeLog('✅ Đã click "Tiếp theo" để sang Bước 2');

        // Chờ Bước 2 tải
        await driver.sleep(3000);

        // Bước 7: Nhập thương hiệu
        await driver.wait(until.elementLocated(TEST_LOCATORS.brandInput), 10000);
        const brandInput = await driver.findElement(TEST_LOCATORS.brandInput);
        await brandInput.click();
        await brandInput.sendKeys(Key.CONTROL, "a");
        await brandInput.sendKeys(Key.DELETE);
        await brandInput.sendKeys(data.brand);
        writeLog(`🏷️ Đã nhập thương hiệu: "${data.brand}"`);

        // Bước 8: Để trống trường Model
        const modelInput = await driver.findElement(By.xpath("//input[@id='model']"));
        const currentModel = await modelInput.getAttribute('value');
        writeLog(`🚗 Model hiện tại: ${currentModel}`);

        // Xóa model
        await modelInput.click();
        await modelInput.sendKeys(Key.CONTROL, "a");
        await modelInput.sendKeys(Key.DELETE);
        writeLog('✅ Đã để trống trường model');

        // Bước 9: Nhập đầy đủ các trường còn lại trong Bước 2
        // Nhập dung lượng pin
        const batteryInput = await driver.findElement(By.xpath("//input[@id='batteryCapacity']"));
        await batteryInput.click();
        await batteryInput.sendKeys(Key.CONTROL, "a");
        await batteryInput.sendKeys(Key.DELETE);
        await batteryInput.sendKeys(data.batteryCapacity);
        writeLog(`🔋 Đã nhập dung lượng pin: "${data.batteryCapacity}"`);

        // Bước 10: Click button "Tiếp theo"
        await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
        const continueBtnStep2 = await driver.findElement(TEST_LOCATORS.continueButton);
        await continueBtnStep2.click();
        writeLog('✅ Đã click "Tiếp theo"');

        // Chờ hiển thị error message
        await driver.sleep(3000);

        // Bước 11: Kiểm tra hiển thị lỗi
        try {
            await driver.wait(until.elementLocated(TEST_LOCATORS.modelErrorMessage), 5000);
            const errorText = await driver.findElement(TEST_LOCATORS.modelErrorMessage).getText();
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

//SB13 - Để trống Dung lượng pin
async function testEmptyBatteryCapacityValidation(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Bước 1: Mở trang chủ
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 2: Click vào menu chính
        await driver.wait(until.elementLocated(TEST_LOCATORS.menuButton), 10000);
        const menuButton = await driver.findElement(TEST_LOCATORS.menuButton);
        await menuButton.click();
        writeLog('✅ Đã click vào menu chính');

        // Chờ dropdown xuất hiện
        await driver.sleep(3000);

        // Bước 3: Click "Tin đăng của tôi"
        await driver.wait(until.elementLocated(TEST_LOCATORS.myPostsLink), 10000);
        const myPostsLink = await driver.findElement(TEST_LOCATORS.myPostsLink);
        await myPostsLink.click();
        writeLog('✅ Đã click vào "Tin đăng của tôi"');

        // Chờ trang tải
        await driver.sleep(3000);

        // Bước 4: Tìm và click vào bài "Chờ duyệt" để chỉnh sửa
        const foundPending = await findAndClickEditPost(driver, TEST_LOCATORS.editPendingButton, 'Chờ duyệt');
        if (!foundPending) {
            writeResult(id, name, 'FAILED', 'No pending post found');
            return false;
        }

        // Chờ form tải
        await driver.sleep(5000);

        // Bước 5: Nhập đầy đủ các trường trong Bước 1 (Thông tin cơ bản)
        
        // Bước 6: Click button "Tiếp theo" để đi sang Bước 2
        await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
        const continueBtn = await driver.findElement(TEST_LOCATORS.continueButton);
        await continueBtn.click();
        writeLog('✅ Đã click "Tiếp theo" để sang Bước 2');

        // Chờ Bước 2 tải
        await driver.sleep(3000);

        // Bước 7: Nhập thương hiệu
        await driver.wait(until.elementLocated(TEST_LOCATORS.brandInput), 10000);
        const brandInput = await driver.findElement(TEST_LOCATORS.brandInput);
        await brandInput.click();
        await brandInput.sendKeys(Key.CONTROL, "a");
        await brandInput.sendKeys(Key.DELETE);
        await brandInput.sendKeys(data.brand);
        writeLog(`🏷️ Đã nhập thương hiệu: "${data.brand}"`);

        // Bước 9: Để trống Dung lượng pin
        const batteryInput = await driver.findElement(By.xpath("//input[@id='batteryCapacity']"));
        const currentBattery = await batteryInput.getAttribute('value');
        writeLog(`🔋 Dung lượng pin hiện tại: ${currentBattery}`);

        // Xóa dung lượng pin
        await batteryInput.click();
        await batteryInput.sendKeys(Key.CONTROL, "a");
        await batteryInput.sendKeys(Key.DELETE);
        writeLog('✅ Đã để trống trường dung lượng pin');

        // Bước 10: Click button "Tiếp theo"
        await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
        const continueBtnStep2 = await driver.findElement(TEST_LOCATORS.continueButton);
        await continueBtnStep2.click();
        writeLog('✅ Đã click "Tiếp theo"');

        // Chờ hiển thị error message
        await driver.sleep(3000);

        // Bước 11: Kiểm tra hiển thị lỗi
        try {
            await driver.wait(until.elementLocated(By.xpath("//div[contains(text(),'Vui lòng nhập dung lượng pin hợp lệ')]")), 5000);
            const errorText = await driver.findElement(By.xpath("//div[contains(text(),'Vui lòng nhập dung lượng pin hợp lệ')]")).getText();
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

//SB14 - Dung lượng pin không hợp lệ
async function testInvalidBatteryCapacityValidation(driver, tc) {
    const { id, name, data } = tc;
    
    // Nếu có variations, test từng variation
    if (data.variations && data.variations.length > 0) {
        writeLog(`\n🧪 Chạy test case: ${id} - ${name} (${data.variations.length} variations)`);
        let allPassed = true;

        for (let i = 0; i < data.variations.length; i++) {
            const variation = data.variations[i];
            const varData = {
                ...data,
                ...variation
            };
            
            writeLog(`\n🔄 Test variation ${i + 1}/${data.variations.length}: batteryCapacity="${variation.batteryCapacity}"`);

            try {
                // Bước 1: Mở trang chủ
                await driver.get('http://localhost:3000/');
                writeLog('✅ Đã mở trang chủ');

                // Bước 2: Click vào menu chính
                await driver.wait(until.elementLocated(TEST_LOCATORS.menuButton), 10000);
                const menuButton = await driver.findElement(TEST_LOCATORS.menuButton);
                await menuButton.click();
                writeLog('✅ Đã click vào menu chính');

                // Chờ dropdown xuất hiện
                await driver.sleep(3000);

                // Bước 3: Click "Tin đăng của tôi"
                await driver.wait(until.elementLocated(TEST_LOCATORS.myPostsLink), 10000);
                const myPostsLink = await driver.findElement(TEST_LOCATORS.myPostsLink);
                await myPostsLink.click();
                writeLog('✅ Đã click vào "Tin đăng của tôi"');

                // Chờ trang tải
                await driver.sleep(3000);

                // Bước 4: Tìm và click vào bài "Chờ duyệt" để chỉnh sửa
                const foundPending = await findAndClickEditPost(driver, TEST_LOCATORS.editPendingButton, 'Chờ duyệt');
                if (!foundPending) {
                    writeLog('❌ Không tìm thấy bài "Chờ duyệt"');
                    allPassed = false;
                    continue;
                }

                // Chờ form tải
                await driver.sleep(5000);

                // Bước 5: Nhập đầy đủ các trường trong Bước 1 (Thông tin cơ bản)
                // Nhập tiêu đề
                await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
                const titleInput = await driver.findElement(TEST_LOCATORS.titleInput);
                await titleInput.click();
                await titleInput.sendKeys(Key.CONTROL, "a");
                await titleInput.sendKeys(Key.DELETE);
                await titleInput.sendKeys(varData.title);
                writeLog(`📝 Đã nhập tiêu đề: "${varData.title}"`);

                // Nhập mô tả
                await driver.wait(until.elementLocated(TEST_LOCATORS.descriptionInput), 10000);
                const descriptionInput = await driver.findElement(TEST_LOCATORS.descriptionInput);
                await clearInput(driver, TEST_LOCATORS.descriptionInput);
                await descriptionInput.sendKeys(varData.description);
                writeLog(`📝 Đã nhập mô tả: "${varData.description.substring(0, 50)}..."`);

                // Nhập giá
                await driver.wait(until.elementLocated(TEST_LOCATORS.priceInput), 10000);
                const priceInput = await driver.findElement(TEST_LOCATORS.priceInput);
                await priceInput.click();
                await priceInput.sendKeys(Key.CONTROL, "a");
                await priceInput.sendKeys(Key.DELETE);
                await priceInput.sendKeys(varData.price);
                writeLog(`💰 Đã nhập giá: "${varData.price}"`);

                // Nhập địa điểm
                await driver.wait(until.elementLocated(TEST_LOCATORS.locationInput), 10000);
                const locationInput = await driver.findElement(TEST_LOCATORS.locationInput);
                await clearInput(driver, TEST_LOCATORS.locationInput);
                await locationInput.sendKeys(varData.location);
                writeLog(`📍 Đã nhập địa điểm: "${varData.location}"`);

                // Bước 6: Click button "Tiếp theo" để đi sang Bước 2
                await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
                const continueBtn = await driver.findElement(TEST_LOCATORS.continueButton);
                await continueBtn.click();
                writeLog('✅ Đã click "Tiếp theo" để sang Bước 2');

                // Chờ Bước 2 tải
                await driver.sleep(3000);

                // Bước 7: Nhập thương hiệu
                await driver.wait(until.elementLocated(TEST_LOCATORS.brandInput), 10000);
                const brandInput = await driver.findElement(TEST_LOCATORS.brandInput);
                await brandInput.click();
                await brandInput.sendKeys(Key.CONTROL, "a");
                await brandInput.sendKeys(Key.DELETE);
                await brandInput.sendKeys(varData.brand);
                writeLog(`🏷️ Đã nhập thương hiệu: "${varData.brand}"`);

                // Bước 8: Nhập model
                const modelInput = await driver.findElement(By.xpath("//input[@id='model']"));
                await modelInput.click();
                await modelInput.sendKeys(Key.CONTROL, "a");
                await modelInput.sendKeys(Key.DELETE);
                await modelInput.sendKeys(varData.model);
                writeLog(`🚗 Đã nhập model: "${varData.model}"`);

                // Bước 9: Nhập dung lượng pin không hợp lệ
                const batteryInput = await driver.findElement(By.xpath("//input[@id='batteryCapacity']"));
                await batteryInput.click();
                await batteryInput.sendKeys(Key.CONTROL, "a");
                await batteryInput.sendKeys(Key.DELETE);
                await batteryInput.sendKeys(varData.batteryCapacity);
                writeLog(`🔋 Đã nhập dung lượng pin không hợp lệ: "${varData.batteryCapacity}"`);

                // Bước 10: Click button "Tiếp theo"
                await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
                const continueBtnStep2 = await driver.findElement(TEST_LOCATORS.continueButton);
                await continueBtnStep2.click();
                writeLog('✅ Đã click "Tiếp theo"');

                // Chờ hiển thị error message
                await driver.sleep(3000);

                // Bước 11: Kiểm tra hiển thị lỗi
                try {
                    await driver.wait(until.elementLocated(By.xpath("//div[contains(text(),'Vui lòng nhập dung lượng pin hợp lệ')]")), 5000);
                    const errorText = await driver.findElement(By.xpath("//div[contains(text(),'Vui lòng nhập dung lượng pin hợp lệ')]")).getText();
                    writeLog(`✅ Thông báo lỗi xuất hiện: ${errorText}`);
                    writeLog('✅ Variation PASSED');
                } catch (error) {
                    writeLog('❌ Variation FAILED - Không tìm thấy thông báo lỗi');
                    allPassed = false;
                }
            } catch (error) {
                writeLog(`❌ Lỗi trong variation ${variation.batteryCapacity}: ${error.message}`);
                allPassed = false;
            }
        }

        if (allPassed) {
            writeLog('✅ Test case PASSED - Tất cả variations đều hiển thị lỗi chính xác');
            writeResult(id, name, 'PASSED');
            return true;
        } else {
            writeLog('❌ Test case FAILED - Một hoặc nhiều variations không hiển thị lỗi');
            writeResult(id, name, 'FAILED', 'Some variations failed');
            return false;
        }
    } else {
        // Fallback nếu không có variations
        writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);
        // ... code for single test
        return false;
    }
}

//SB15 - Để trống Năm sản xuất
async function testEmptyYearOfManufactureValidation(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Bước 1: Mở trang chủ
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 2: Click vào menu chính
        await driver.wait(until.elementLocated(TEST_LOCATORS.menuButton), 10000);
        const menuButton = await driver.findElement(TEST_LOCATORS.menuButton);
        await menuButton.click();
        writeLog('✅ Đã click vào menu chính');

        // Chờ dropdown xuất hiện
        await driver.sleep(3000);

        // Bước 3: Click "Tin đăng của tôi"
        await driver.wait(until.elementLocated(TEST_LOCATORS.myPostsLink), 10000);
        const myPostsLink = await driver.findElement(TEST_LOCATORS.myPostsLink);
        await myPostsLink.click();
        writeLog('✅ Đã click vào "Tin đăng của tôi"');

        // Chờ trang tải
        await driver.sleep(3000);

        // Bước 4: Tìm và click vào bài "Chờ duyệt" để chỉnh sửa
        const foundPending = await findAndClickEditPost(driver, TEST_LOCATORS.editPendingButton, 'Chờ duyệt');
        if (!foundPending) {
            writeResult(id, name, 'FAILED', 'No pending post found');
            return false;
        }

        // Chờ form tải
        await driver.sleep(5000);

        // Bước 5: Nhập đầy đủ các trường trong Bước 1 (Thông tin cơ bản)
        // Nhập tiêu đề
        await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
        const titleInput = await driver.findElement(TEST_LOCATORS.titleInput);
        await titleInput.click();
        await titleInput.sendKeys(Key.CONTROL, "a");
        await titleInput.sendKeys(Key.DELETE);
        await titleInput.sendKeys(data.title);
        writeLog(`📝 Đã nhập tiêu đề: "${data.title}"`);

        // Nhập mô tả
        await driver.wait(until.elementLocated(TEST_LOCATORS.descriptionInput), 10000);
        const descriptionInput = await driver.findElement(TEST_LOCATORS.descriptionInput);
        await clearInput(driver, TEST_LOCATORS.descriptionInput);
        await descriptionInput.sendKeys(data.description);
        writeLog(`📝 Đã nhập mô tả: "${data.description.substring(0, 50)}..."`);

        // Nhập giá
        await driver.wait(until.elementLocated(TEST_LOCATORS.priceInput), 10000);
        const priceInput = await driver.findElement(TEST_LOCATORS.priceInput);
        await priceInput.click();
        await priceInput.sendKeys(Key.CONTROL, "a");
        await priceInput.sendKeys(Key.DELETE);
        await priceInput.sendKeys(data.price);
        writeLog(`💰 Đã nhập giá: "${data.price}"`);

        // Nhập địa điểm
        await driver.wait(until.elementLocated(TEST_LOCATORS.locationInput), 10000);
        const locationInput = await driver.findElement(TEST_LOCATORS.locationInput);
        await clearInput(driver, TEST_LOCATORS.locationInput);
        await locationInput.sendKeys(data.location);
        writeLog(`📍 Đã nhập địa điểm: "${data.location}"`);

        // Bước 6: Click button "Tiếp theo" để đi sang Bước 2
        await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
        const continueBtn = await driver.findElement(TEST_LOCATORS.continueButton);
        await continueBtn.click();
        writeLog('✅ Đã click "Tiếp theo" để sang Bước 2');

        // Chờ Bước 2 tải
        await driver.sleep(3000);

        // Bước 7: Nhập thương hiệu
        await driver.wait(until.elementLocated(TEST_LOCATORS.brandInput), 10000);
        const brandInput = await driver.findElement(TEST_LOCATORS.brandInput);
        await brandInput.click();
        await brandInput.sendKeys(Key.CONTROL, "a");
        await brandInput.sendKeys(Key.DELETE);
        await brandInput.sendKeys(data.brand);
        writeLog(`🏷️ Đã nhập thương hiệu: "${data.brand}"`);

        // Bước 8: Nhập model
        const modelInput = await driver.findElement(By.xpath("//input[@id='model']"));
        await modelInput.click();
        await modelInput.sendKeys(Key.CONTROL, "a");
        await modelInput.sendKeys(Key.DELETE);
        await modelInput.sendKeys(data.model);
        writeLog(`🚗 Đã nhập model: "${data.model}"`);

        // Bước 9: Nhập dung lượng pin
        const batteryInput = await driver.findElement(By.xpath("//input[@id='batteryCapacity']"));
        await batteryInput.click();
        await batteryInput.sendKeys(Key.CONTROL, "a");
        await batteryInput.sendKeys(Key.DELETE);
        await batteryInput.sendKeys(data.batteryCapacity);
        writeLog(`🔋 Đã nhập dung lượng pin: "${data.batteryCapacity}"`);

        // Bước 10: Để trống Năm sản xuất
        const yearInput = await driver.findElement(By.xpath("//input[@id='year']"));
        const currentYear = await yearInput.getAttribute('value');
        writeLog(`📅 Năm sản xuất hiện tại: ${currentYear}`);

        // Xóa năm sản xuất
        await yearInput.click();
        await yearInput.sendKeys(Key.CONTROL, "a");
        await yearInput.sendKeys(Key.DELETE);
        writeLog('✅ Đã để trống trường năm sản xuất');

        // Bước 11: Click button "Tiếp theo"
        await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
        const continueBtnStep2 = await driver.findElement(TEST_LOCATORS.continueButton);
        await continueBtnStep2.click();
        writeLog('✅ Đã click "Tiếp theo"');

        // Chờ hiển thị error message
        await driver.sleep(3000);

        // Bước 12: Kiểm tra hiển thị lỗi
        try {
            await driver.wait(until.elementLocated(By.xpath("//div[contains(text(),'Vui lòng nhập năm sản xuất')]")), 5000);
            const errorText = await driver.findElement(By.xpath("//div[contains(text(),'Vui lòng nhập năm sản xuất')]")).getText();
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

//SB16 - Năm sản xuất ngoài phạm vi
async function testInvalidYearOfManufactureValidation(driver, tc) {
    const { id, name, data } = tc;
    
    // Nếu có variations, test từng variation
    if (data.variations && data.variations.length > 0) {
        writeLog(`\n🧪 Chạy test case: ${id} - ${name} (${data.variations.length} variations)`);
        let allPassed = true;

        for (let i = 0; i < data.variations.length; i++) {
            const variation = data.variations[i];
            const varData = {
                ...data,
                ...variation
            };
            
            writeLog(`\n🔄 Test variation ${i + 1}/${data.variations.length}: yearOfManufacture="${variation.yearOfManufacture}"`);

            try {
                // Bước 1: Mở trang chủ
                await driver.get('http://localhost:3000/');
                writeLog('✅ Đã mở trang chủ');

                // Bước 2: Click vào menu chính
                await driver.wait(until.elementLocated(TEST_LOCATORS.menuButton), 10000);
                const menuButton = await driver.findElement(TEST_LOCATORS.menuButton);
                await menuButton.click();
                writeLog('✅ Đã click vào menu chính');

                // Chờ dropdown xuất hiện
                await driver.sleep(3000);

                // Bước 3: Click "Tin đăng của tôi"
                await driver.wait(until.elementLocated(TEST_LOCATORS.myPostsLink), 10000);
                const myPostsLink = await driver.findElement(TEST_LOCATORS.myPostsLink);
                await myPostsLink.click();
                writeLog('✅ Đã click vào "Tin đăng của tôi"');

                // Chờ trang tải
                await driver.sleep(3000);

                // Bước 4: Tìm và click vào bài "Chờ duyệt" để chỉnh sửa
                const foundPending = await findAndClickEditPost(driver, TEST_LOCATORS.editPendingButton, 'Chờ duyệt');
                if (!foundPending) {
                    writeLog('❌ Không tìm thấy bài "Chờ duyệt"');
                    allPassed = false;
                    continue;
                }

                // Chờ form tải
                await driver.sleep(5000);

                // Bước 5: Nhập đầy đủ các trường trong Bước 1 (Thông tin cơ bản)
                // Nhập tiêu đề
                await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
                const titleInput = await driver.findElement(TEST_LOCATORS.titleInput);
                await titleInput.click();
                await titleInput.sendKeys(Key.CONTROL, "a");
                await titleInput.sendKeys(Key.DELETE);
                await titleInput.sendKeys(varData.title);
                writeLog(`📝 Đã nhập tiêu đề: "${varData.title}"`);

                // Nhập mô tả
                await driver.wait(until.elementLocated(TEST_LOCATORS.descriptionInput), 10000);
                const descriptionInput = await driver.findElement(TEST_LOCATORS.descriptionInput);
                await clearInput(driver, TEST_LOCATORS.descriptionInput);
                await descriptionInput.sendKeys(varData.description);
                writeLog(`📝 Đã nhập mô tả: "${varData.description.substring(0, 50)}..."`);

                // Nhập giá
                await driver.wait(until.elementLocated(TEST_LOCATORS.priceInput), 10000);
                const priceInput = await driver.findElement(TEST_LOCATORS.priceInput);
                await priceInput.click();
                await priceInput.sendKeys(Key.CONTROL, "a");
                await priceInput.sendKeys(Key.DELETE);
                await priceInput.sendKeys(varData.price);
                writeLog(`💰 Đã nhập giá: "${varData.price}"`);

                // Nhập địa điểm
                await driver.wait(until.elementLocated(TEST_LOCATORS.locationInput), 10000);
                const locationInput = await driver.findElement(TEST_LOCATORS.locationInput);
                await clearInput(driver, TEST_LOCATORS.locationInput);
                await locationInput.sendKeys(varData.location);
                writeLog(`📍 Đã nhập địa điểm: "${varData.location}"`);

                // Bước 6: Click button "Tiếp theo" để đi sang Bước 2
                await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
                const continueBtn = await driver.findElement(TEST_LOCATORS.continueButton);
                await continueBtn.click();
                writeLog('✅ Đã click "Tiếp theo" để sang Bước 2');

                // Chờ Bước 2 tải
                await driver.sleep(3000);

                // Bước 7: Nhập thương hiệu
                await driver.wait(until.elementLocated(TEST_LOCATORS.brandInput), 10000);
                const brandInput = await driver.findElement(TEST_LOCATORS.brandInput);
                await brandInput.click();
                await brandInput.sendKeys(Key.CONTROL, "a");
                await brandInput.sendKeys(Key.DELETE);
                await brandInput.sendKeys(varData.brand);
                writeLog(`🏷️ Đã nhập thương hiệu: "${varData.brand}"`);

                // Bước 8: Nhập model
                const modelInput = await driver.findElement(By.xpath("//input[@id='model']"));
                await modelInput.click();
                await modelInput.sendKeys(Key.CONTROL, "a");
                await modelInput.sendKeys(Key.DELETE);
                await modelInput.sendKeys(varData.model);
                writeLog(`🚗 Đã nhập model: "${varData.model}"`);

                // Bước 9: Nhập dung lượng pin
                const batteryInput = await driver.findElement(By.xpath("//input[@id='batteryCapacity']"));
                await batteryInput.click();
                await batteryInput.sendKeys(Key.CONTROL, "a");
                await batteryInput.sendKeys(Key.DELETE);
                await batteryInput.sendKeys(varData.batteryCapacity);
                writeLog(`🔋 Đã nhập dung lượng pin: "${varData.batteryCapacity}"`);

                // Bước 10: Nhập năm sản xuất không hợp lệ
                const yearInput = await driver.findElement(By.xpath("//input[@id='year']"));
                await yearInput.click();
                await yearInput.sendKeys(Key.CONTROL, "a");
                await yearInput.sendKeys(Key.DELETE);
                await yearInput.sendKeys(varData.yearOfManufacture);
                writeLog(`📅 Đã nhập năm sản xuất không hợp lệ: "${varData.yearOfManufacture}"`);

                // Bước 11: Click button "Tiếp theo"
                await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
                const continueBtnStep2 = await driver.findElement(TEST_LOCATORS.continueButton);
                await continueBtnStep2.click();
                writeLog('✅ Đã click "Tiếp theo"');

                // Chờ hiển thị error message
                await driver.sleep(3000);

                // Bước 12: Kiểm tra hiển thị lỗi
                try {
                    await driver.wait(until.elementLocated(TEST_LOCATORS.yearErrorMessage), 5000);
                    const errorText = await driver.findElement(TEST_LOCATORS.yearErrorMessage).getText();
                    writeLog(`✅ Thông báo lỗi xuất hiện: ${errorText}`);
                    writeLog('✅ Variation PASSED');
                } catch (error) {
                    writeLog('❌ Variation FAILED - Không tìm thấy thông báo lỗi');
                    allPassed = false;
                }
            } catch (error) {
                writeLog(`❌ Lỗi trong variation ${variation.yearOfManufacture}: ${error.message}`);
                allPassed = false;
            }
        }

        if (allPassed) {
            writeLog('✅ Test case PASSED - Tất cả variations đều hiển thị lỗi chính xác');
            writeResult(id, name, 'PASSED');
            return true;
        } else {
            writeLog('❌ Test case FAILED - Một hoặc nhiều variations không hiển thị lỗi');
            writeResult(id, name, 'FAILED', 'Some variations failed');
            return false;
        }
    } else {
        // Fallback nếu không có variations
        writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);
        // ... code for single test
        return false;
    }
}

//SB17 - Để trống Số KM đã đi đối với xe điện
async function testEmptyKilometersValidation(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Bước 1: Mở trang chủ
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 2: Click vào menu chính
        await driver.wait(until.elementLocated(TEST_LOCATORS.menuButton), 10000);
        const menuButton = await driver.findElement(TEST_LOCATORS.menuButton);
        await menuButton.click();
        writeLog('✅ Đã click vào menu chính');

        // Chờ dropdown xuất hiện
        await driver.sleep(3000);

        // Bước 3: Click "Tin đăng của tôi"
        await driver.wait(until.elementLocated(TEST_LOCATORS.myPostsLink), 10000);
        const myPostsLink = await driver.findElement(TEST_LOCATORS.myPostsLink);
        await myPostsLink.click();
        writeLog('✅ Đã click vào "Tin đăng của tôi"');

        // Chờ trang tải
        await driver.sleep(3000);

        // Bước 4: Tìm và click vào bài "Chờ duyệt" để chỉnh sửa
        const foundPending = await findAndClickEditPost(driver, TEST_LOCATORS.editPendingButton, 'Chờ duyệt');
        if (!foundPending) {
            writeResult(id, name, 'FAILED', 'No pending post found');
            return false;
        }

        // Chờ form tải
        await driver.sleep(5000);

        // Bước 5: Nhập đầy đủ các trường trong Bước 1 (Thông tin cơ bản)
        // Nhập tiêu đề
        await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
        const titleInput = await driver.findElement(TEST_LOCATORS.titleInput);
        await titleInput.click();
        await titleInput.sendKeys(Key.CONTROL, "a");
        await titleInput.sendKeys(Key.DELETE);
        await titleInput.sendKeys(data.title);
        writeLog(`📝 Đã nhập tiêu đề: "${data.title}"`);

        // Nhập mô tả
        await driver.wait(until.elementLocated(TEST_LOCATORS.descriptionInput), 10000);
        const descriptionInput = await driver.findElement(TEST_LOCATORS.descriptionInput);
        await clearInput(driver, TEST_LOCATORS.descriptionInput);
        await descriptionInput.sendKeys(data.description);
        writeLog(`📝 Đã nhập mô tả: "${data.description.substring(0, 50)}..."`);

        // Nhập giá
        await driver.wait(until.elementLocated(TEST_LOCATORS.priceInput), 10000);
        const priceInput = await driver.findElement(TEST_LOCATORS.priceInput);
        await priceInput.click();
        await priceInput.sendKeys(Key.CONTROL, "a");
        await priceInput.sendKeys(Key.DELETE);
        await priceInput.sendKeys(data.price);
        writeLog(`💰 Đã nhập giá: "${data.price}"`);

        // Nhập địa điểm
        await driver.wait(until.elementLocated(TEST_LOCATORS.locationInput), 10000);
        const locationInput = await driver.findElement(TEST_LOCATORS.locationInput);
        await clearInput(driver, TEST_LOCATORS.locationInput);
        await locationInput.sendKeys(data.location);
        writeLog(`📍 Đã nhập địa điểm: "${data.location}"`);

        // Bước 6: Click button "Tiếp theo" để đi sang Bước 2
        await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
        const continueBtn = await driver.findElement(TEST_LOCATORS.continueButton);
        await continueBtn.click();
        writeLog('✅ Đã click "Tiếp theo" để sang Bước 2');

        // Chờ Bước 2 tải
        await driver.sleep(3000);

        // Bước 7: Nhập thương hiệu
        await driver.wait(until.elementLocated(TEST_LOCATORS.brandInput), 10000);
        const brandInput = await driver.findElement(TEST_LOCATORS.brandInput);
        await brandInput.click();
        await brandInput.sendKeys(Key.CONTROL, "a");
        await brandInput.sendKeys(Key.DELETE);
        await brandInput.sendKeys(data.brand);
        writeLog(`🏷️ Đã nhập thương hiệu: "${data.brand}"`);

        // Bước 8: Nhập model
        const modelInput = await driver.findElement(By.xpath("//input[@id='model']"));
        await modelInput.click();
        await modelInput.sendKeys(Key.CONTROL, "a");
        await modelInput.sendKeys(Key.DELETE);
        await modelInput.sendKeys(data.model);
        writeLog(`🚗 Đã nhập model: "${data.model}"`);

        // Bước 9: Nhập dung lượng pin
        const batteryInput = await driver.findElement(By.xpath("//input[@id='batteryCapacity']"));
        await batteryInput.click();
        await batteryInput.sendKeys(Key.CONTROL, "a");
        await batteryInput.sendKeys(Key.DELETE);
        await batteryInput.sendKeys(data.batteryCapacity);
        writeLog(`🔋 Đã nhập dung lượng pin: "${data.batteryCapacity}"`);

        // Bước 10: Nhập năm sản xuất
        const yearInput = await driver.findElement(By.xpath("//input[@id='year']"));
        await yearInput.click();
        await yearInput.sendKeys(Key.CONTROL, "a");
        await yearInput.sendKeys(Key.DELETE);
        await yearInput.sendKeys(data.yearOfManufacture);
        writeLog(`📅 Đã nhập năm sản xuất: "${data.yearOfManufacture}"`);

        // Bước 11: Để trống Số KM đã đi
        const kilometersInput = await driver.findElement(By.xpath("//input[@id='kilometers']"));
        const currentKilometers = await kilometersInput.getAttribute('value');
        writeLog(`🛣️ Số KM hiện tại: ${currentKilometers}`);

        // Xóa số KM
        await kilometersInput.click();
        await kilometersInput.sendKeys(Key.CONTROL, "a");
        await kilometersInput.sendKeys(Key.DELETE);
        writeLog('✅ Đã để trống trường số KM đã đi');

        // Bước 12: Click button "Tiếp theo"
        await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
        const continueBtnStep2 = await driver.findElement(TEST_LOCATORS.continueButton);
        await continueBtnStep2.click();
        writeLog('✅ Đã click "Tiếp theo"');

        // Chờ hiển thị error message
        await driver.sleep(3000);

        // Bước 13: Kiểm tra hiển thị lỗi
        try {
            await driver.wait(until.elementLocated(TEST_LOCATORS.kilometersErrorMessage), 5000);
            const errorText = await driver.findElement(TEST_LOCATORS.kilometersErrorMessage).getText();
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

//SB18 - Số KM đã đi không hợp lệ
async function testInvalidKilometersValidation(driver, tc) {
    const { id, name, data } = tc;
    
    // Nếu có variations, test từng variation
    if (data.variations && data.variations.length > 0) {
        writeLog(`\n🧪 Chạy test case: ${id} - ${name} (${data.variations.length} variations)`);
        let allPassed = true;

        for (let i = 0; i < data.variations.length; i++) {
            const variation = data.variations[i];
            const varData = {
                ...data,
                ...variation
            };
            
            writeLog(`\n🔄 Test variation ${i + 1}/${data.variations.length}: kilometers="${variation.kilometers}"`);

            try {
                // Bước 1: Mở trang chủ
                await driver.get('http://localhost:3000/');
                writeLog('✅ Đã mở trang chủ');

                // Bước 2: Click vào menu chính
                await driver.wait(until.elementLocated(TEST_LOCATORS.menuButton), 10000);
                const menuButton = await driver.findElement(TEST_LOCATORS.menuButton);
                await menuButton.click();
                writeLog('✅ Đã click vào menu chính');

                // Chờ dropdown xuất hiện
                await driver.sleep(3000);

                // Bước 3: Click "Tin đăng của tôi"
                await driver.wait(until.elementLocated(TEST_LOCATORS.myPostsLink), 10000);
                const myPostsLink = await driver.findElement(TEST_LOCATORS.myPostsLink);
                await myPostsLink.click();
                writeLog('✅ Đã click vào "Tin đăng của tôi"');

                // Chờ trang tải
                await driver.sleep(3000);

                // Bước 4: Tìm và click vào bài "Chờ duyệt" để chỉnh sửa
                const foundPending = await findAndClickEditPost(driver, TEST_LOCATORS.editPendingButton, 'Chờ duyệt');
                if (!foundPending) {
                    writeLog('❌ Không tìm thấy bài "Chờ duyệt"');
                    allPassed = false;
                    continue;
                }

                // Chờ form tải
                await driver.sleep(5000);

                // Bước 5: Nhập đầy đủ các trường trong Bước 1 (Thông tin cơ bản)
                // Nhập tiêu đề
                await driver.wait(until.elementLocated(TEST_LOCATORS.titleInput), 10000);
                const titleInput = await driver.findElement(TEST_LOCATORS.titleInput);
                await titleInput.click();
                await titleInput.sendKeys(Key.CONTROL, "a");
                await titleInput.sendKeys(Key.DELETE);
                await titleInput.sendKeys(varData.title);
                writeLog(`📝 Đã nhập tiêu đề: "${varData.title}"`);

                // Nhập mô tả
                await driver.wait(until.elementLocated(TEST_LOCATORS.descriptionInput), 10000);
                const descriptionInput = await driver.findElement(TEST_LOCATORS.descriptionInput);
                await clearInput(driver, TEST_LOCATORS.descriptionInput);
                await descriptionInput.sendKeys(varData.description);
                writeLog(`📝 Đã nhập mô tả: "${varData.description.substring(0, 50)}..."`);

                // Nhập giá
                await driver.wait(until.elementLocated(TEST_LOCATORS.priceInput), 10000);
                const priceInput = await driver.findElement(TEST_LOCATORS.priceInput);
                await priceInput.click();
                await priceInput.sendKeys(Key.CONTROL, "a");
                await priceInput.sendKeys(Key.DELETE);
                await priceInput.sendKeys(varData.price);
                writeLog(`💰 Đã nhập giá: "${varData.price}"`);

                // Nhập địa điểm
                await driver.wait(until.elementLocated(TEST_LOCATORS.locationInput), 10000);
                const locationInput = await driver.findElement(TEST_LOCATORS.locationInput);
                await clearInput(driver, TEST_LOCATORS.locationInput);
                await locationInput.sendKeys(varData.location);
                writeLog(`📍 Đã nhập địa điểm: "${varData.location}"`);

                // Bước 6: Click button "Tiếp theo" để đi sang Bước 2
                await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
                const continueBtn = await driver.findElement(TEST_LOCATORS.continueButton);
                await continueBtn.click();
                writeLog('✅ Đã click "Tiếp theo" để sang Bước 2');

                // Chờ Bước 2 tải
                await driver.sleep(3000);

                // Bước 7: Nhập thương hiệu
                await driver.wait(until.elementLocated(TEST_LOCATORS.brandInput), 10000);
                const brandInput = await driver.findElement(TEST_LOCATORS.brandInput);
                await brandInput.click();
                await brandInput.sendKeys(Key.CONTROL, "a");
                await brandInput.sendKeys(Key.DELETE);
                await brandInput.sendKeys(varData.brand);
                writeLog(`🏷️ Đã nhập thương hiệu: "${varData.brand}"`);

                // Bước 8: Nhập model
                const modelInput = await driver.findElement(By.xpath("//input[@id='model']"));
                await modelInput.click();
                await modelInput.sendKeys(Key.CONTROL, "a");
                await modelInput.sendKeys(Key.DELETE);
                await modelInput.sendKeys(varData.model);
                writeLog(`🚗 Đã nhập model: "${varData.model}"`);

                // Bước 9: Nhập dung lượng pin
                const batteryInput = await driver.findElement(By.xpath("//input[@id='batteryCapacity']"));
                await batteryInput.click();
                await batteryInput.sendKeys(Key.CONTROL, "a");
                await batteryInput.sendKeys(Key.DELETE);
                await batteryInput.sendKeys(varData.batteryCapacity);
                writeLog(`🔋 Đã nhập dung lượng pin: "${varData.batteryCapacity}"`);

                // Bước 10: Nhập năm sản xuất
                const yearInput = await driver.findElement(By.xpath("//input[@id='year']"));
                await yearInput.click();
                await yearInput.sendKeys(Key.CONTROL, "a");
                await yearInput.sendKeys(Key.DELETE);
                await yearInput.sendKeys(varData.yearOfManufacture);
                writeLog(`📅 Đã nhập năm sản xuất: "${varData.yearOfManufacture}"`);

                // Bước 11: Nhập số KM đã đi không hợp lệ
                const kilometersInput = await driver.findElement(By.xpath("//input[@id='kilometers']"));
                await kilometersInput.click();
                await kilometersInput.sendKeys(Key.CONTROL, "a");
                await kilometersInput.sendKeys(Key.DELETE);
                await kilometersInput.sendKeys(varData.kilometers);
                writeLog(`🛣️ Đã nhập số KM không hợp lệ: "${varData.kilometers}"`);

                // Bước 12: Click button "Tiếp theo"
                await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
                const continueBtnStep2 = await driver.findElement(TEST_LOCATORS.continueButton);
                await continueBtnStep2.click();
                writeLog('✅ Đã click "Tiếp theo"');

                // Chờ hiển thị error message
                await driver.sleep(3000);

                // Bước 13: Kiểm tra hiển thị lỗi
                try {
                    await driver.wait(until.elementLocated(TEST_LOCATORS.kilometersErrorMessage), 5000);
                    const errorText = await driver.findElement(TEST_LOCATORS.kilometersErrorMessage).getText();
                    writeLog(`✅ Thông báo lỗi xuất hiện: ${errorText}`);
                    writeLog('✅ Variation PASSED');
                } catch (error) {
                    writeLog('❌ Variation FAILED - Không tìm thấy thông báo lỗi');
                    allPassed = false;
                }
            } catch (error) {
                writeLog(`❌ Lỗi trong variation ${variation.kilometers}: ${error.message}`);
                allPassed = false;
            }
        }

        if (allPassed) {
            writeLog('✅ Test case PASSED - Tất cả variations đều hiển thị lỗi chính xác');
            writeResult(id, name, 'PASSED');
            return true;
        } else {
            writeLog('❌ Test case FAILED - Một hoặc nhiều variations không hiển thị lỗi');
            writeResult(id, name, 'FAILED', 'Some variations failed');
            return false;
        }
    } else {
        // Fallback nếu không có variations
        writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);
        // ... code for single test
        return false;
    }
}

//SB19 - Để trống Ảnh sản phẩm
async function testEmptyImagesValidation(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Bước 1: Mở trang chủ
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 2: Click vào menu chính
        await driver.wait(until.elementLocated(TEST_LOCATORS.menuButton), 10000);
        const menuButton = await driver.findElement(TEST_LOCATORS.menuButton);
        await menuButton.click();
        writeLog('✅ Đã click vào menu chính');

        // Chờ dropdown xuất hiện
        await driver.sleep(3000);

        // Bước 3: Click "Tin đăng của tôi"
        await driver.wait(until.elementLocated(TEST_LOCATORS.myPostsLink), 10000);
        const myPostsLink = await driver.findElement(TEST_LOCATORS.myPostsLink);
        await myPostsLink.click();
        writeLog('✅ Đã click vào "Tin đăng của tôi"');

        // Chờ trang tải
        await driver.sleep(3000);

        // Bước 4: Tìm và click vào bài "Chờ duyệt" để chỉnh sửa
        const foundPending = await findAndClickEditPost(driver, TEST_LOCATORS.editPendingButton, 'Chờ duyệt');
        if (!foundPending) {
            writeResult(id, name, 'FAILED', 'No pending post found');
            return false;
        }

        // Chờ form tải
        await driver.sleep(5000);

        // Bước 5: Click "Tiếp theo" lần 1 để đi sang Bước 2
        await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
        let continueBtn = await driver.findElement(TEST_LOCATORS.continueButton);
        await continueBtn.click();
        writeLog('✅ Đã click "Tiếp theo" để sang Bước 2');
        await driver.sleep(3000);

        // Bước 6: Click "Tiếp theo" lần 2 để đi sang Bước 3 (Hình ảnh)
        await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
        continueBtn = await driver.findElement(TEST_LOCATORS.continueButton);
        await continueBtn.click();
        writeLog('✅ Đã click "Tiếp theo" để sang Bước 3 (Hình ảnh)');
        await driver.sleep(3000);

        // Bước 7: Xóa hình ảnh hiện tại
        try {
            await driver.wait(until.elementLocated(TEST_LOCATORS.deleteImageButton), 10000);
            const deleteBtn = await driver.findElement(TEST_LOCATORS.deleteImageButton);
            await deleteBtn.click();
            writeLog('✅ Đã xóa hình ảnh sản phẩm');
            await driver.sleep(3000);
        } catch (error) {
            writeLog('⚠️ Không tìm thấy nút xóa ảnh - có thể không có ảnh để xóa');
        }

        // Bước 8: Click "Tiếp theo"
        await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
        const continueBtnStep3 = await driver.findElement(TEST_LOCATORS.continueButton);
        await continueBtnStep3.click();
        writeLog('✅ Đã click "Tiếp theo"');

        // Chờ hiển thị error message
        await driver.sleep(3000);

        // Bước 9: Kiểm tra hiển thị lỗi
        try {
            await driver.wait(until.elementLocated(TEST_LOCATORS.imagesErrorMessage), 5000);
            const errorText = await driver.findElement(TEST_LOCATORS.imagesErrorMessage).getText();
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

//SB20 - Để trống Ảnh bằng chứng SOH/KM
async function testEmptySOHKMProofImagesValidation(driver, tc) {
    const { id, name, data } = tc;
    writeLog(`\n🧪 Chạy test case: ${id} - ${name}`);

    try {
        // Bước 1: Mở trang chủ
        await driver.get('http://localhost:3000/');
        writeLog('✅ Đã mở trang chủ');

        // Bước 2: Click vào menu chính
        await driver.wait(until.elementLocated(TEST_LOCATORS.menuButton), 10000);
        const menuButton = await driver.findElement(TEST_LOCATORS.menuButton);
        await menuButton.click();
        writeLog('✅ Đã click vào menu chính');

        // Chờ dropdown xuất hiện
        await driver.sleep(3000);

        // Bước 3: Click "Tin đăng của tôi"
        await driver.wait(until.elementLocated(TEST_LOCATORS.myPostsLink), 10000);
        const myPostsLink = await driver.findElement(TEST_LOCATORS.myPostsLink);
        await myPostsLink.click();
        writeLog('✅ Đã click vào "Tin đăng của tôi"');

        // Chờ trang tải
        await driver.sleep(3000);

        // Bước 4: Tìm và click vào bài "Chờ duyệt" để chỉnh sửa
        const foundPending = await findAndClickEditPost(driver, TEST_LOCATORS.editPendingButton, 'Chờ duyệt');
        if (!foundPending) {
            writeResult(id, name, 'FAILED', 'No pending post found');
            return false;
        }

        // Chờ form tải
        await driver.sleep(5000);

        // Bước 5: Click "Tiếp theo" lần 1
        await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
        let continueBtn = await driver.findElement(TEST_LOCATORS.continueButton);
        await continueBtn.click();
        writeLog('✅ Đã click "Tiếp theo" lần 1');
        await driver.sleep(3000);

        // Bước 6: Click "Tiếp theo" lần 2 để đi sang trang Ảnh bằng chứng SOH/KM
        await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
        continueBtn = await driver.findElement(TEST_LOCATORS.continueButton);
        await continueBtn.click();
        writeLog('✅ Đã click "Tiếp theo" lần 2 - Đến trang ảnh bằng chứng SOH/KM');
        await driver.sleep(3000);

        // Bước 7: Cuộn xuống 600px để xem ảnh bằng chứng
        await driver.executeScript('window.scrollBy(0, 600);');
        writeLog('✅ Đã cuộn xuống 600px');
        await driver.sleep(3000);

        // Bước 8: Xóa ảnh bằng chứng SOH/KM hiện tại
        try {
            await driver.wait(until.elementLocated(TEST_LOCATORS.deleteSohKmProofButton), 10000);
            const deleteBtn = await driver.findElement(TEST_LOCATORS.deleteSohKmProofButton);
            await deleteBtn.click();
            writeLog('✅ Đã xóa ảnh bằng chứng SOH/KM');
            await driver.sleep(3000);
        } catch (error) {
            writeLog('⚠️ Không tìm thấy nút xóa ảnh bằng chứng - có thể không có ảnh để xóa');
        }

        // Bước 9: Click "Tiếp tục"
        await driver.wait(until.elementLocated(TEST_LOCATORS.continueButton), 10000);
        const continueBtnStep4 = await driver.findElement(TEST_LOCATORS.continueButton);
        await continueBtnStep4.click();
        writeLog('✅ Đã click "Tiếp tục"');

        // Chờ hiển thị error message
        await driver.sleep(3000);

        // Bước 10: Kiểm tra hiển thị lỗi
        try {
            await driver.wait(until.elementLocated(TEST_LOCATORS.sohKmProofErrorMessage), 5000);
            const errorText = await driver.findElement(TEST_LOCATORS.sohKmProofErrorMessage).getText();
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

async function runTestCase(driver, tc) {
    if (tc.id === 'SB01') {
        return await testEditDraftPost(driver, tc);
    } else if (tc.id === 'SB02') {
        return await testEditPendingPost(driver, tc);
    } else if (tc.id === 'SB03') {
        return await testEditApprovedPost(driver, tc);
    } else if (tc.id === 'SB04') {
        return await testEditRejectedPost(driver, tc);
    } else if (tc.id === 'SB05') {
        return await testTitleEmptyValidation(driver, tc);
    } else if (tc.id === 'SB06') {
        return await testDescriptionEmptyValidation(driver, tc);
    } else if (tc.id === 'SB07') {
        return await testDescriptionInvalidValidation(driver, tc);
    } else if (tc.id === 'SB08') {
        return await testEmptyPriceValidation(driver, tc);
    } else if (tc.id === 'SB09') {
        return await testInvalidPriceValidation(driver, tc);
    } else if (tc.id === 'SB10') {
        return await testEmptyLocationValidation(driver, tc);
    } else if (tc.id === 'SB11') {
        return await testEmptyBrandValidation(driver, tc);
    } else if (tc.id === 'SB12') {
        return await testEmptyModelValidation(driver, tc);
    } else if (tc.id === 'SB13') {
        return await testEmptyBatteryCapacityValidation(driver, tc);
    } else if (tc.id === 'SB14') {
        return await testInvalidBatteryCapacityValidation(driver, tc);
    } else if (tc.id === 'SB15') {
        return await testEmptyYearOfManufactureValidation(driver, tc);
    } else if (tc.id === 'SB16') {
        return await testInvalidYearOfManufactureValidation(driver, tc);
    } else if (tc.id === 'SB17') {
        return await testEmptyKilometersValidation(driver, tc);
    } else if (tc.id === 'SB18') {
        return await testInvalidKilometersValidation(driver, tc);
    } else if (tc.id === 'SB19') {
        return await testEmptyImagesValidation(driver, tc);
    } else if (tc.id === 'SB20') {
        return await testEmptySOHKMProofImagesValidation(driver, tc);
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
                tc.id === 'SB01' ||
                tc.id === 'SB02' ||
                tc.id === 'SB03' ||
                tc.id === 'SB04' ||
                tc.id === 'SB05' ||
                tc.id === 'SB06' ||
                tc.id === 'SB07' ||
                tc.id === 'SB08' ||
                tc.id === 'SB09' ||
                tc.id === 'SB10' ||
                tc.id === 'SB11' ||
                tc.id === 'SB12' ||
                tc.id === 'SB13'  ||
                tc.id === 'SB14'  ||
                tc.id === 'SB15' ||
                tc.id === 'SB16' ||
                tc.id === 'SB17' ||
                tc.id === 'SB18' ||
                tc.id === 'SB19' ||
                tc.id === 'SB20' 
            ) 
            {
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

