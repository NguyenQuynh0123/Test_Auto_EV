const { Builder, By, until } = require('selenium-webdriver');
const fs = require('fs');
const path = require('path');
const { login } = require('./login');

// ===== CẤU HÌNH =====
const TEST_DATA_FILE = './data/uc01-profile-data.json';
const LOG_FILE = './logs/uc01-profile.log';
const RESULT_FILE = './results/uc01-profile.result.txt';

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

    // Thông báo thành công
    successMessage: By.xpath("//div[contains(text(),'Cập nhật thông tin thành công!')]"),

    // Upload avatar
    successUploadMessage: By.xpath("//div[contains(text(),'Upload avatar thành công')]"),
    avatarPreviewEdit: By.xpath("//img[@alt='Avatar preview']"),
    avatarPreviewView: By.xpath("//img[@alt='Avatar']"),

    // Nút xóa và chọn ảnh cho CN06
    deleteAvatarButton: By.xpath("//button[normalize-space()='Xóa']"),
    chooseImageButton: By.xpath("//button[contains(text(),'Chọn ảnh')]"),

    // Nút hủy thay đổi cho CN07
    cancelButton: By.xpath("//button[normalize-space()='Hủy thay đổi']"),

    // Thông báo validation cho CN08, CN15
    validationMessage: By.xpath("//div[contains(text(),'Vui lòng thay đổi ít nhất một trường thông tin')]"),

    // Thông báo validation cho CN10
    fullNameExceedMessage: By.xpath("//div[contains(text(),'Họ tên không được vượt quá 100 ký tự')]"),

    // Thông báo validation cho CN11
    addressExceedMessage: By.xpath("//div[contains(text(),'Địa chỉ không được vượt quá 500 ký tự')]"),

    // Thông báo validation cho CN12
    idNumberInvalidMessage: By.xpath("//div[contains(text(),'Số CMND/CCCD phải có 9-12 chữ số')]"),

    // Thông báo validation cho CN13
    invalidImageFormatMessage: By.xpath("//div[contains(text(),'Vui lòng chọn file ảnh')]"),

    // Thông báo validation cho CN14
    imageSizeExceedMessage: By.xpath("//div[contains(text(),'Kích thước ảnh không được vượt quá 5MB')]")
};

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

// Chờ phần tử xuất hiện
async function waitForElement(driver, locator, timeout = 10000) {
    return await driver.wait(until.elementLocated(locator), timeout);
}

// Click vào phần tử với log
async function clickElement(driver, locator, description) {
    try {
        const element = await waitForElement(driver, locator);
        await element.click();
        writeLog(`✅ Đã click: ${description}`);
        await driver.sleep(1000);
    } catch (error) {
        writeLog(`❌ Không thể click ${description}: ${error.message}`);
        throw error;
    }
}

// Nhập text vào phần tử với log
async function setText(driver, locator, text, description) {
    try {
        const element = await waitForElement(driver, locator);
        await element.clear();
        await element.sendKeys(text);
        writeLog(`✅ Đã nhập ${description}: ${text}`);
    } catch (error) {
        writeLog(`❌ Không thể nhập ${description}: ${error.message}`);
        throw error;
    }
}

// Lấy text từ phần tử với log
async function getText(driver, locator, description) {
    try {
        const element = await waitForElement(driver, locator);
        const text = await element.getText();
        writeLog(`✅ Đã lấy ${description}: ${text}`);
        return text;
    } catch (error) {
        writeLog(`❌ Không thể lấy ${description}: ${error.message}`);
        throw error;
    }
}

// Xóa nội dung input
async function clearInput(driver, locator) {
    const input = await driver.findElement(locator);
    await input.click();
    await input.clear();
    // Xóa bằng Ctrl+A và Delete để đảm bảo
    await input.sendKeys('\uE009a'); // Ctrl+A
    await input.sendKeys('\uE017'); // Delete
}

// Lấy 4 chữ số cuối từ một chuỗi (tìm các chữ số rồi nối lại)
function last4DigitsFromString(s) {
    if (!s) return '';
    const parts = s.match(/\d+/g);
    if (!parts) return '';
    const allDigits = parts.join('');
    return allDigits.slice(-4);
}

// ===== HÀM TEST CASE =====

// CN01 - Cập nhật nhiều trường thông tin hợp lệ
async function testUpdateMultipleFields(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    writeLog(`Dữ liệu: Họ tên="${tc.data.fullName}", Địa chỉ="${tc.data.address}", CMND="${tc.data.idNumber}"`);

    try {
        // Điều hướng đến trang profile
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "nút menu profile");
        await driver.sleep(1000); // Chờ dropdown
        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "menu Trang cá nhân");

        // Click nút chỉnh sửa
        await clickElement(driver, TEST_LOCATORS.editButton, "nút Chỉnh sửa");

        // Cập nhật tất cả các trường (xóa giá trị cũ trước khi nhập)
        await clearInput(driver, TEST_LOCATORS.fullNameInput);
        await setText(driver, TEST_LOCATORS.fullNameInput, tc.data.fullName, "họ tên");

        await clearInput(driver, TEST_LOCATORS.addressTextarea);
        await setText(driver, TEST_LOCATORS.addressTextarea, tc.data.address, "địa chỉ");

        await clearInput(driver, TEST_LOCATORS.idNumberInput);
        await setText(driver, TEST_LOCATORS.idNumberInput, tc.data.idNumber, "số CMND");

        // Lưu thay đổi
        await clickElement(driver, TEST_LOCATORS.saveButton, "nút Lưu thay đổi");

        // Chờ lưu hoàn thành
        await driver.sleep(3000);

        // Kiểm tra thông báo thành công
        try {
            await waitForElement(driver, TEST_LOCATORS.successMessage, 5000);
            writeLog('✅ Hiển thị thông báo thành công');
        } catch (e) {
            writeLog('⚠️ Không tìm thấy thông báo thành công, tiếp tục...');
        }

        // Chuyển đến trang xem thông tin
        await clickElement(driver, TEST_LOCATORS.viewInfoButton, "nút Xem thông tin");

        // Xác minh thay đổi
        let verificationPassed = true;

        const displayedName = await getText(driver, TEST_LOCATORS.displayedFullName, "họ tên hiển thị");
        if (displayedName !== tc.data.fullName) {
            writeLog(`❌ Họ tên không khớp: mong đợi '${tc.data.fullName}', nhận '${displayedName}'`);
            verificationPassed = false;
        } else {
            writeLog(`✅ Họ tên đã xác minh: ${displayedName}`);
        }

        const displayedAddress = await getText(driver, TEST_LOCATORS.displayedAddress, "địa chỉ hiển thị");
        if (displayedAddress !== tc.data.address) {
            writeLog(`❌ Địa chỉ không khớp: mong đợi '${tc.data.address}', nhận '${displayedAddress}'`);
            verificationPassed = false;
        } else {
            writeLog(`✅ Địa chỉ đã xác minh: ${displayedAddress}`);
        }

        const displayedId = await getText(driver, TEST_LOCATORS.displayedIdNumber, "CMND hiển thị");
        const expectedLast4 = last4DigitsFromString(tc.data.idNumber);
        const displayedLast4 = last4DigitsFromString(displayedId);
        if (expectedLast4 === '' || displayedLast4 === '') {
            writeLog(`⚠️ Không thể lấy 4 chữ số cuối để so sánh. Expected: '${tc.data.idNumber}', Displayed: '${displayedId}'`);
            verificationPassed = false;
        } else if (displayedLast4 !== expectedLast4) {
            writeLog(`❌ CMND không khớp (4 số cuối): mong đợi '${expectedLast4}', nhận '${displayedLast4}'`);
            verificationPassed = false;
        } else {
            writeLog(`✅ CMND đã xác minh (4 số cuối): ${displayedLast4}`);
        }

        if (verificationPassed) {
            writeLog(`✅ PASS: ${tc.name}`);
            writeResult(tc.id, tc.name, 'PASSED', 'Cập nhật và xác minh thành công');
            return true;
        } else {
            writeLog(`❌ FAIL: ${tc.name} - Xác minh thất bại`);
            writeResult(tc.id, tc.name, 'FAILED', 'Xác minh dữ liệu thất bại');
            return false;
        }

    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// CN02 - Chỉ cập nhật Họ và tên hợp lệ
async function testUpdateFullNameOnly(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    writeLog(`Dữ liệu: Họ tên="${tc.data.fullName}"`);

    try {
        // Điều hướng đến trang profile
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "nút menu profile");
        await driver.sleep(1000); // Chờ dropdown
        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "menu Trang cá nhân");

        // Click nút chỉnh sửa
        await clickElement(driver, TEST_LOCATORS.editButton, "nút Chỉnh sửa");

        // Chỉ cập nhật họ tên (xóa giá trị cũ trước khi nhập)
        await clearInput(driver, TEST_LOCATORS.fullNameInput);
        await setText(driver, TEST_LOCATORS.fullNameInput, tc.data.fullName, "họ tên");

        // Lưu thay đổi
        await clickElement(driver, TEST_LOCATORS.saveButton, "nút Lưu thay đổi");

        // Chờ lưu hoàn thành
        await driver.sleep(3000);

        // Kiểm tra thông báo thành công
        try {
            await waitForElement(driver, TEST_LOCATORS.successMessage, 5000);
            writeLog('✅ Hiển thị thông báo thành công');
        } catch (e) {
            writeLog('⚠️ Không tìm thấy thông báo thành công, tiếp tục...');
        }

        // Chuyển đến trang xem thông tin
        await clickElement(driver, TEST_LOCATORS.viewInfoButton, "nút Xem thông tin");

        // Xác minh họ tên đã thay đổi
        const displayedName = await getText(driver, TEST_LOCATORS.displayedFullName, "họ tên hiển thị");
        if (displayedName === tc.data.fullName) {
            writeLog(`✅ PASS: ${tc.name} - Họ tên đã được cập nhật thành công`);
            writeResult(tc.id, tc.name, 'PASSED', `Họ tên cập nhật thành: ${displayedName}`);
            return true;
        } else {
            writeLog(`❌ FAIL: ${tc.name} - Họ tên không khớp. Mong đợi: '${tc.data.fullName}', Nhận: '${displayedName}'`);
            writeResult(tc.id, tc.name, 'FAILED', `Họ tên không khớp: ${displayedName}`);
            return false;
        }

    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// CN03 - Chỉ cập nhật Địa chỉ hợp lệ
async function testUpdateAddressOnly(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    writeLog(`Dữ liệu: Địa chỉ="${tc.data.address}"`);

    try {
        // Điều hướng đến trang profile
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "nút menu profile");
        await driver.sleep(1000); // Chờ dropdown
        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "menu Trang cá nhân");

        // Click nút chỉnh sửa
        await clickElement(driver, TEST_LOCATORS.editButton, "nút Chỉnh sửa");

        // Chỉ cập nhật địa chỉ (xóa giá trị cũ trước khi nhập)
        await clearInput(driver, TEST_LOCATORS.addressTextarea);
        await setText(driver, TEST_LOCATORS.addressTextarea, tc.data.address, "địa chỉ");

        // Lưu thay đổi
        await clickElement(driver, TEST_LOCATORS.saveButton, "nút Lưu thay đổi");

        // Chờ lưu hoàn thành
        await driver.sleep(3000);

        // Kiểm tra thông báo thành công
        try {
            await waitForElement(driver, TEST_LOCATORS.successMessage, 5000);
            writeLog('✅ Hiển thị thông báo thành công');
        } catch (e) {
            writeLog('⚠️ Không tìm thấy thông báo thành công, tiếp tục...');
        }

        // Chuyển đến trang xem thông tin
        await clickElement(driver, TEST_LOCATORS.viewInfoButton, "nút Xem thông tin");

        // Xác minh địa chỉ đã thay đổi
        const displayedAddress = await getText(driver, TEST_LOCATORS.displayedAddress, "địa chỉ hiển thị");
        if (displayedAddress === tc.data.address) {
            writeLog(`✅ PASS: ${tc.name} - Địa chỉ đã được cập nhật thành công`);
            writeResult(tc.id, tc.name, 'PASSED', `Địa chỉ cập nhật thành: ${displayedAddress}`);
            return true;
        } else {
            writeLog(`❌ FAIL: ${tc.name} - Địa chỉ không khớp. Mong đợi: '${tc.data.address}', Nhận: '${displayedAddress}'`);
            writeResult(tc.id, tc.name, 'FAILED', `Địa chỉ không khớp: ${displayedAddress}`);
            return false;
        }

    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// CN04 - Chỉ cập nhật Số CMND/CCCD hợp lệ
async function testUpdateIdNumberOnly(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    writeLog(`Dữ liệu: Số CMND/CCCD="${tc.data.idNumber}"`);

    try {
        // Điều hướng đến trang profile
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "nút menu profile");
        await driver.sleep(1000); // Chờ dropdown
        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "menu Trang cá nhân");

        // Click nút chỉnh sửa
        await clickElement(driver, TEST_LOCATORS.editButton, "nút Chỉnh sửa");

        // Chỉ cập nhật CMND (xóa giá trị cũ trước khi nhập)
        await clearInput(driver, TEST_LOCATORS.idNumberInput);
        await setText(driver, TEST_LOCATORS.idNumberInput, tc.data.idNumber, "số CMND");

        // Lưu thay đổi
        await clickElement(driver, TEST_LOCATORS.saveButton, "nút Lưu thay đổi");

        // Chờ lưu hoàn thành
        await driver.sleep(3000);

        // Kiểm tra thông báo thành công
        try {
            await waitForElement(driver, TEST_LOCATORS.successMessage, 5000);
            writeLog('✅ Hiển thị thông báo thành công');
        } catch (e) {
            writeLog('⚠️ Không tìm thấy thông báo thành công, tiếp tục...');
        }

        // Chuyển đến trang xem thông tin
        await clickElement(driver, TEST_LOCATORS.viewInfoButton, "nút Xem thông tin");

        // Xác minh CMND đã thay đổi (so sánh 4 chữ số cuối)
        const displayedId = await getText(driver, TEST_LOCATORS.displayedIdNumber, "CMND hiển thị");
        const expectedLast4 = last4DigitsFromString(tc.data.idNumber);
        const displayedLast4 = last4DigitsFromString(displayedId);
        if (expectedLast4 === '' || displayedLast4 === '') {
            writeLog(`⚠️ Không thể lấy 4 chữ số cuối để so sánh. Expected: '${tc.data.idNumber}', Displayed: '${displayedId}'`);
            writeResult(tc.id, tc.name, 'FAILED', 'Không thể so sánh 4 chữ số cuối');
            return false;
        } else if (displayedLast4 === expectedLast4) {
            writeLog(`✅ PASS: ${tc.name} - CMND đã được cập nhật thành công (4 số cuối: ${displayedLast4})`);
            writeResult(tc.id, tc.name, 'PASSED', `CMND cập nhật thành: ${displayedId}`);
            return true;
        } else {
            writeLog(`❌ FAIL: ${tc.name} - CMND không khớp (4 số cuối). Mong đợi: '${expectedLast4}', Nhận: '${displayedLast4}'`);
            writeResult(tc.id, tc.name, 'FAILED', `CMND không khớp: ${displayedId}`);
            return false;
        }

    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// CN05 - Chỉ upload avatar hợp lệ
async function testUploadAvatarOnly(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    writeLog(`Dữ liệu: Ảnh="${tc.data.avatarPath}"`);

    try {
        // Điều hướng đến trang profile
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "nút menu profile");
        await driver.sleep(1000); // Chờ dropdown
        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "menu Trang cá nhân");

        // Click nút chỉnh sửa
        await clickElement(driver, TEST_LOCATORS.editButton, "nút Chỉnh sửa");

        // Upload avatar theo cách mới
        await uploadAvatar(driver, tc.data.avatarPath);

        // Chờ upload hoàn thành
        await driver.sleep(5000);

        // Kiểm tra thông báo upload thành công
        try {
            await waitForElement(driver, TEST_LOCATORS.successUploadMessage, 10000);
            writeLog('✅ Hiển thị thông báo upload avatar thành công');
        } catch (e) {
            writeLog('⚠️ Không tìm thấy thông báo upload thành công, tiếp tục...');
        }

        // Reload trang sau khi upload thành công
        await driver.navigate().refresh();
        await driver.sleep(2000); // Chờ trang reload

        // Sau reload, trang đang hiện là view, lấy xpath của ảnh ở trang view
        const avatarView = await waitForElement(driver, TEST_LOCATORS.avatarPreviewView);
        const avatarViewSrc = await avatarView.getAttribute('src');
        writeLog(`✅ Avatar tại trang xem thông tin sau reload: ${avatarViewSrc}`);

        // Chuyển sang trang còn lại (chỉnh sửa)
        await clickElement(driver, TEST_LOCATORS.editButton, "nút Chỉnh sửa");

        // Lấy xpath của ảnh ở trang edit
        const avatarEdit = await waitForElement(driver, TEST_LOCATORS.avatarPreviewEdit);
        const avatarEditSrc = await avatarEdit.getAttribute('src');
        writeLog(`✅ Avatar preview trên trang chỉnh sửa: ${avatarEditSrc}`);

        // So sánh src của ảnh ở hai trang
        if (avatarEditSrc === avatarViewSrc) {
            writeLog(`✅ PASS: ${tc.name} - Avatar đã được upload và đồng bộ thành công sau reload`);
            writeResult(tc.id, tc.name, 'PASSED', 'Avatar upload và đồng bộ thành công');
            return true;
        } else {
            writeLog(`❌ FAIL: ${tc.name} - Avatar không đồng bộ. View: '${avatarViewSrc}', Edit: '${avatarEditSrc}'`);
            writeResult(tc.id, tc.name, 'FAILED', 'Avatar không đồng bộ giữa các trang');
            return false;
        }

    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// CN06 - Xóa avt và upload ảnh mới
async function testDeleteAndUploadAvatar(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    writeLog(`Dữ liệu: Ảnh="${tc.data.avatarPath}"`);

    try {
        // Điều hướng đến trang profile
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "nút menu profile");
        await driver.sleep(1000); // Chờ dropdown
        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "menu Trang cá nhân");

        // Click nút chỉnh sửa
        await clickElement(driver, TEST_LOCATORS.editButton, "nút Chỉnh sửa");

        // Click nút Xóa avt
        await clickElement(driver, TEST_LOCATORS.deleteAvatarButton, "nút Xóa avt");

        // Upload ảnh mới
        await uploadAvatar(driver, tc.data.avatarPath);

        // Chờ upload hoàn thành
        await driver.sleep(5000);

        // Kiểm tra thông báo upload thành công
        try {
            await waitForElement(driver, TEST_LOCATORS.successUploadMessage, 10000);
            writeLog('✅ Hiển thị thông báo cập nhật ảnh thành công');
        } catch (e) {
            writeLog('⚠️ Không tìm thấy thông báo upload thành công, tiếp tục...');
        }

        // Quan sát kết quả tại trang Xem thông tin
        await clickElement(driver, TEST_LOCATORS.viewInfoButton, "nút Xem thông tin");

        // Load lại trang và kiểm tra avatar tại trang Xem thông tin
        await driver.navigate().refresh();
        await driver.sleep(2000); // Chờ trang reload

        // Sau reload, trang đang hiện là view, lấy src của avatar
        const avatarView = await waitForElement(driver, TEST_LOCATORS.avatarPreviewView);
        const avatarViewSrc = await avatarView.getAttribute('src');
        writeLog(`✅ Avatar tại trang xem thông tin sau reload: ${avatarViewSrc}`);

        // Chuyển sang trang chỉnh sửa để so sánh
        await clickElement(driver, TEST_LOCATORS.editButton, "nút Chỉnh sửa");

        // Lấy src của avatar preview
        const avatarEdit = await waitForElement(driver, TEST_LOCATORS.avatarPreviewEdit);
        const avatarEditSrc = await avatarEdit.getAttribute('src');
        writeLog(`✅ Avatar preview trên trang chỉnh sửa: ${avatarEditSrc}`);

        // So sánh src của avatar ở view và edit
        if (avatarEditSrc === avatarViewSrc) {
            writeLog(`✅ PASS: ${tc.name} - Avatar đã được xóa và upload mới thành công, đồng bộ sau reload`);
            writeResult(tc.id, tc.name, 'PASSED', 'Avatar xóa và upload mới thành công');
            return true;
        } else {
            writeLog(`❌ FAIL: ${tc.name} - Avatar không đồng bộ. View: '${avatarViewSrc}', Edit: '${avatarEditSrc}'`);
            writeResult(tc.id, tc.name, 'FAILED', 'Avatar không đồng bộ giữa các trang');
            return false;
        }

    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// CN07 - Kiểm tra Hủy chỉnh sửa hồ sơ
async function testCancelEdit(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    writeLog(`Dữ liệu: Họ tên mới="${tc.data.fullName}"`);

    try {
        // Điều hướng đến trang profile
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "nút menu profile");
        await driver.sleep(1000); // Chờ dropdown
        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "menu Trang cá nhân");

        // Click nút chỉnh sửa
        await clickElement(driver, TEST_LOCATORS.editButton, "nút Chỉnh sửa");

        // Lưu thông tin hiện tại từ INPUT FORM (trang edit)
        const originalFullName = await driver.findElement(TEST_LOCATORS.fullNameInput).getAttribute('value');
        const originalAddress = await driver.findElement(TEST_LOCATORS.addressTextarea).getAttribute('value');
        const originalIdNumber = await driver.findElement(TEST_LOCATORS.idNumberInput).getAttribute('value');

        writeLog(`📝 Giá trị gốc - Họ tên: "${originalFullName}", Địa chỉ: "${originalAddress}", CMND: "${originalIdNumber}"`);

        // Thay đổi họ và tên - xóa tên cũ trước khi nhập tên mới
        await clearInput(driver, TEST_LOCATORS.fullNameInput);
        await setText(driver, TEST_LOCATORS.fullNameInput, tc.data.fullName, "họ tên mới");

        // Cuộn xuống 100px trước khi nhấn Hủy thay đổi
        await driver.executeScript("window.scrollBy(0, 100);");
        writeLog("📜 Đã cuộn xuống 100px");

        // Nhấn Hủy thay đổi
        await clickElement(driver, TEST_LOCATORS.cancelButton, "nút Hủy thay đổi");

        // Quan sát kết quả tại trang Xem thông tin
        await clickElement(driver, TEST_LOCATORS.viewInfoButton, "nút Xem thông tin");

        // Kiểm tra các thông tin không thay đổi
        const currentFullName = await getText(driver, TEST_LOCATORS.displayedFullName, "họ tên sau hủy");
        const currentAddress = await getText(driver, TEST_LOCATORS.displayedAddress, "địa chỉ sau hủy");
        const currentIdNumber = await getText(driver, TEST_LOCATORS.displayedIdNumber, "CMND sau hủy");

        if (currentFullName === originalFullName && currentAddress === originalAddress && currentIdNumber === originalIdNumber) {
            writeLog(`✅ PASS: ${tc.name} - Hủy thành công, thông tin không thay đổi`);
            writeResult(tc.id, tc.name, 'PASSED', 'Hủy chỉnh sửa thành công, thông tin giữ nguyên');
            return true;
        } else {
            writeLog(`❌ FAIL: ${tc.name} - Thông tin thay đổi sau khi hủy`);
            writeLog(`  Họ tên: ${originalFullName} -> ${currentFullName}`);
            writeLog(`  Địa chỉ: ${originalAddress} -> ${currentAddress}`);
            writeLog(`  CMND: ${originalIdNumber} -> ${currentIdNumber}`);
            writeResult(tc.id, tc.name, 'FAILED', 'Thông tin thay đổi sau khi hủy');
            return false;
        }

    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// CN08 - Không cập nhật trường nào
async function testNoChanges(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);

    try {
        // Refresh page để clear toast notifications
        await driver.navigate().refresh();
        await driver.sleep(1000);

        // Điều hướng đến trang profile
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "nút menu profile");
        await driver.sleep(1000); // Chờ dropdown
        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "menu Trang cá nhân");

        // Click nút chỉnh sửa
        await clickElement(driver, TEST_LOCATORS.editButton, "nút Chỉnh sửa");

        // Không cập nhật bất kỳ trường nào

        // Nhấn Lưu thay đổi
        await clickElement(driver, TEST_LOCATORS.saveButton, "nút Lưu thay đổi");

        // Kiểm tra thông báo validation
        try {
            await waitForElement(driver, TEST_LOCATORS.validationMessage, 8000);
            writeLog(`✅ PASS: ${tc.name} - Hiển thị thông báo validation`);
            writeResult(tc.id, tc.name, 'PASSED', 'Thông báo validation hiển thị');
            return true;
        } catch (e) {
            writeLog(`❌ FAIL: ${tc.name} - Không hiển thị thông báo validation`);
            writeResult(tc.id, tc.name, 'FAILED', 'Không có thông báo validation');
            return false;
        }

    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// CN09 - Xóa và để trống tất cả các trường thông tin
async function testClearAllFields(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);

    try {
        // Refresh page để clear toast notifications
        await driver.navigate().refresh();
        await driver.sleep(1000);

        // Điều hướng đến trang profile
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "nút menu profile");
        await driver.sleep(1000); // Chờ dropdown
        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "menu Trang cá nhân");

        // Click nút chỉnh sửa
        await clickElement(driver, TEST_LOCATORS.editButton, "nút Chỉnh sửa");

        // Xóa và để trống tất cả các trường
        await clearInput(driver, TEST_LOCATORS.fullNameInput);
        await clearInput(driver, TEST_LOCATORS.addressTextarea);
        await clearInput(driver, TEST_LOCATORS.idNumberInput);

        // Nhấn Lưu thay đổi
        await clickElement(driver, TEST_LOCATORS.saveButton, "nút Lưu thay đổi");

        // Kiểm tra thông báo validation
        try {
            await waitForElement(driver, TEST_LOCATORS.validationMessage, 5000);
            writeLog(`✅ PASS: ${tc.name} - Hiển thị thông báo validation khi để trống tất cả`);
            writeResult(tc.id, tc.name, 'PASSED', 'Thông báo validation hiển thị khi để trống');
            return true;
        } catch (e) {
            writeLog(`❌ FAIL: ${tc.name} - Không hiển thị thông báo validation`);
            writeResult(tc.id, tc.name, 'FAILED', 'Không có thông báo validation');
            return false;
        }

    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// CN10 - Họ tên vượt quá 100 ký tự
async function testFullNameExceed100Chars(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);

    try {
        // Refresh page để clear toast notifications
        await driver.navigate().refresh();
        await driver.sleep(1000);

        // Điều hướng đến trang profile
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "nút menu profile");
        await driver.sleep(1000); // Chờ dropdown
        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "menu Trang cá nhân");

        // Click nút chỉnh sửa
        await clickElement(driver, TEST_LOCATORS.editButton, "nút Chỉnh sửa");

        // Nhập quá 100 ký tự vào ô họ và tên
        await clearInput(driver, TEST_LOCATORS.fullNameInput);
        await setText(driver, TEST_LOCATORS.fullNameInput, tc.data.fullName, "họ tên");

        // Nhập địa chỉ hợp lệ
        await clearInput(driver, TEST_LOCATORS.addressTextarea);
        await setText(driver, TEST_LOCATORS.addressTextarea, tc.data.address, "địa chỉ");

        // Nhập số CMND hợp lệ
        await clearInput(driver, TEST_LOCATORS.idNumberInput);
        await setText(driver, TEST_LOCATORS.idNumberInput, tc.data.idNumber, "số CMND");

        // Nhấn Lưu thay đổi
        await clickElement(driver, TEST_LOCATORS.saveButton, "nút Lưu thay đổi");

        // Kiểm tra thông báo validation
        try {
            await waitForElement(driver, TEST_LOCATORS.fullNameExceedMessage, 5000);
            writeLog(`✅ PASS: ${tc.name} - Hiển thị thông báo "Họ tên không được vượt quá 100 ký tự"`);
            writeResult(tc.id, tc.name, 'PASSED', 'Thông báo validation hiển thị khi họ tên quá 100 ký tự');
            return true;
        } catch (e) {
            writeLog(`❌ FAIL: ${tc.name} - Không hiển thị thông báo validation`);
            writeResult(tc.id, tc.name, 'FAILED', 'Không có thông báo validation');
            return false;
        }

    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// CN11 - Địa chỉ vượt quá 500 ký tự
async function testAddressExceed500Chars(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);

    try {
        // Refresh page để clear toast notifications
        await driver.navigate().refresh();
        await driver.sleep(1000);

        // Điều hướng đến trang profile
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "nút menu profile");
        await driver.sleep(1000); // Chờ dropdown
        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "menu Trang cá nhân");

        // Click nút chỉnh sửa
        await clickElement(driver, TEST_LOCATORS.editButton, "nút Chỉnh sửa");

        // Nhập họ tên hợp lệ
        await clearInput(driver, TEST_LOCATORS.fullNameInput);
        await setText(driver, TEST_LOCATORS.fullNameInput, tc.data.fullName, "họ tên");

        // Nhập quá 500 ký tự vào ô Địa chỉ
        await clearInput(driver, TEST_LOCATORS.addressTextarea);
        await setText(driver, TEST_LOCATORS.addressTextarea, tc.data.address, "địa chỉ");

        // Nhập số CMND hợp lệ
        await clearInput(driver, TEST_LOCATORS.idNumberInput);
        await setText(driver, TEST_LOCATORS.idNumberInput, tc.data.idNumber, "số CMND");

        // Nhấn Lưu thay đổi
        await clickElement(driver, TEST_LOCATORS.saveButton, "nút Lưu thay đổi");

        // Kiểm tra thông báo validation
        try {
            await waitForElement(driver, TEST_LOCATORS.addressExceedMessage, 5000);
            writeLog(`✅ PASS: ${tc.name} - Hiển thị thông báo "Địa chỉ không được vượt quá 500 ký tự"`);
            writeResult(tc.id, tc.name, 'PASSED', 'Thông báo validation hiển thị khi địa chỉ quá 500 ký tự');
            return true;
        } catch (e) {
            writeLog(`❌ FAIL: ${tc.name} - Không hiển thị thông báo validation`);
            writeResult(tc.id, tc.name, 'FAILED', 'Không có thông báo validation');
            return false;
        }

    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// CN12 - CMND/CCCD không hợp lệ
async function testIdNumberInvalid(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);

    const idNumbers = Array.isArray(tc.data.idNumber) ? tc.data.idNumber : [tc.data.idNumber];
    let allPassed = true;

    for (const idNumber of idNumbers) {
        writeLog(`\n--- Kiểm tra với idNumber: ${idNumber} ---`);

        try {
            // Refresh page để clear toast notifications
            await driver.navigate().refresh();
            await driver.sleep(1000);

            // Điều hướng đến trang profile
            await clickElement(driver, TEST_LOCATORS.profileMenuButton, "nút menu profile");
            await driver.sleep(1000); // Chờ dropdown
            await clickElement(driver, TEST_LOCATORS.profileMenuItem, "menu Trang cá nhân");

            // Click nút chỉnh sửa
            await clickElement(driver, TEST_LOCATORS.editButton, "nút Chỉnh sửa");

            // Nhập họ tên hợp lệ
            await clearInput(driver, TEST_LOCATORS.fullNameInput);
            await setText(driver, TEST_LOCATORS.fullNameInput, tc.data.fullName, "họ tên");

            // Nhập địa chỉ hợp lệ
            await clearInput(driver, TEST_LOCATORS.addressTextarea);
            await setText(driver, TEST_LOCATORS.addressTextarea, tc.data.address, "địa chỉ");

            // Nhập giá trị không hợp lệ của CCCD
            await clearInput(driver, TEST_LOCATORS.idNumberInput);
            await setText(driver, TEST_LOCATORS.idNumberInput, idNumber, "số CMND");

            // Nhấn Lưu thay đổi
            await clickElement(driver, TEST_LOCATORS.saveButton, "nút Lưu thay đổi");

            // Kiểm tra thông báo validation
            try {
                await waitForElement(driver, TEST_LOCATORS.idNumberInvalidMessage, 5000);
                writeLog(`✅ PASS: Hiển thị thông báo "Số CMND/CCCD phải có 9-12 chữ số" cho ${idNumber}`);
            } catch (e) {
                writeLog(`❌ FAIL: Không hiển thị thông báo validation cho ${idNumber}`);
                allPassed = false;
            }

        } catch (e) {
            writeLog(`❌ Lỗi với ${idNumber}: ${e.message}`);
            allPassed = false;
        }
    }

    if (allPassed) {
        writeResult(tc.id, tc.name, 'PASSED', 'Tất cả các giá trị không hợp lệ đều hiển thị thông báo validation');
        return true;
    } else {
        writeResult(tc.id, tc.name, 'FAILED', 'Một số giá trị không hiển thị thông báo validation');
        return false;
    }
}

// CN13 - Upload ảnh sai định dạng (khác JPG, JPEG, PNG)
async function testInvalidImageFormat(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);

    try {
        // Refresh page để clear toast notifications
        await driver.navigate().refresh();
        await driver.sleep(1000);

        // Điều hướng đến trang profile
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "nút menu profile");
        await driver.sleep(1000); // Chờ dropdown
        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "menu Trang cá nhân");

        // Click nút chỉnh sửa
        await clickElement(driver, TEST_LOCATORS.editButton, "nút Chỉnh sửa");

        // Nhập họ tên hợp lệ
        await clearInput(driver, TEST_LOCATORS.fullNameInput);
        await setText(driver, TEST_LOCATORS.fullNameInput, tc.data.fullName, "họ tên");

        // Nhập địa chỉ hợp lệ
        await clearInput(driver, TEST_LOCATORS.addressTextarea);
        await setText(driver, TEST_LOCATORS.addressTextarea, tc.data.address, "địa chỉ");

        // Nhập số CMND hợp lệ
        await clearInput(driver, TEST_LOCATORS.idNumberInput);
        await setText(driver, TEST_LOCATORS.idNumberInput, tc.data.idNumber, "số CMND");

        // Upload file ảnh sai định dạng
        await uploadAvatar(driver, tc.data.avatarPath);

        // Kiểm tra thông báo validation
        try {
            await waitForElement(driver, TEST_LOCATORS.invalidImageFormatMessage, 5000);
            writeLog(`✅ PASS: ${tc.name} - Hiển thị thông báo "Vui lòng chọn file ảnh"`);
            writeResult(tc.id, tc.name, 'PASSED', 'Thông báo validation hiển thị khi upload file sai định dạng');
            
            // Reload page để chuẩn bị cho test case tiếp theo
            await driver.navigate().refresh();
            await driver.sleep(1000);
            
            return true;
        } catch (e) {
            writeLog(`❌ FAIL: ${tc.name} - Không hiển thị thông báo validation`);
            writeResult(tc.id, tc.name, 'FAILED', 'Không có thông báo validation');
            
            // Reload page để chuẩn bị cho test case tiếp theo
            await driver.navigate().refresh();
            await driver.sleep(1000);
            
            return false;
        }

    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// CN14 - Upload ảnh quá dung lượng (>5MB)
async function testImageSizeExceed(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);

    try {
        // Refresh page để clear toast notifications
        await driver.navigate().refresh();
        await driver.sleep(1000);

        // Điều hướng đến trang profile
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "nút menu profile");
        await driver.sleep(1000); // Chờ dropdown
        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "menu Trang cá nhân");

        // Click nút chỉnh sửa
        await clickElement(driver, TEST_LOCATORS.editButton, "nút Chỉnh sửa");

        // Nhập họ tên hợp lệ
        await clearInput(driver, TEST_LOCATORS.fullNameInput);
        await setText(driver, TEST_LOCATORS.fullNameInput, tc.data.fullName, "họ tên");

        // Nhập địa chỉ hợp lệ
        await clearInput(driver, TEST_LOCATORS.addressTextarea);
        await setText(driver, TEST_LOCATORS.addressTextarea, tc.data.address, "địa chỉ");

        // Nhập số CMND hợp lệ
        await clearInput(driver, TEST_LOCATORS.idNumberInput);
        await setText(driver, TEST_LOCATORS.idNumberInput, tc.data.idNumber, "số CMND");

        // Upload file ảnh quá dung lượng
        await uploadAvatar(driver, tc.data.avatarPath);

        
        // Kiểm tra thông báo validation
        try {
            await waitForElement(driver, TEST_LOCATORS.imageSizeExceedMessage, 5000);
            writeLog(`✅ PASS: ${tc.name} - Hiển thị thông báo "Kích thước ảnh không được vượt quá 5MB"`);
            writeResult(tc.id, tc.name, 'PASSED', 'Thông báo validation hiển thị khi upload ảnh quá 5MB');
            
            // Reload page để chuẩn bị cho test case tiếp theo
            await driver.navigate().refresh();
            await driver.sleep(1000);
            
            return true;
        } catch (e) {
            writeLog(`❌ FAIL: ${tc.name} - Không hiển thị thông báo validation`);
            writeResult(tc.id, tc.name, 'FAILED', 'Không có thông báo validation');
            
            // Reload page để chuẩn bị cho test case tiếp theo
            await driver.navigate().refresh();
            await driver.sleep(1000);
            
            return false;
        }

    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// CN15 - Xóa avatar nhưng không upload ảnh mới
async function testDeleteAvatarWithoutUpload(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);

    try {
        // Refresh page để clear toast notifications
        await driver.navigate().refresh();
        await driver.sleep(1000);

        // Điều hướng đến trang profile
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "nút menu profile");
        await driver.sleep(1000); // Chờ dropdown
        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "menu Trang cá nhân");

        // Lưu avatar hiện tại trước khi vào edit
        const originalAvatarSrc = await driver.findElement(TEST_LOCATORS.avatarPreviewView).getAttribute('src');
        writeLog(`📸 Avatar gốc: ${originalAvatarSrc}`);

        // Click nút chỉnh sửa
        await clickElement(driver, TEST_LOCATORS.editButton, "nút Chỉnh sửa");

        // Click nút Xóa avt
        await clickElement(driver, TEST_LOCATORS.deleteAvatarButton, "nút Xóa avt");

        // Không cập nhật trường nào khác

        // Nhấn Lưu thay đổi
        await clickElement(driver, TEST_LOCATORS.saveButton, "nút Lưu thay đổi");

        // Kiểm tra thông báo validation
        try {
            await waitForElement(driver, TEST_LOCATORS.validationMessage, 5000);
            writeLog(`✅ PASS: ${tc.name} - Hiển thị thông báo "Vui lòng thay đổi ít nhất một trường thông tin"`);
            writeResult(tc.id, tc.name, 'PASSED', 'Thông báo validation hiển thị khi không thay đổi gì');
            
            // Reload page để chuẩn bị cho test case tiếp theo
            await driver.navigate().refresh();
            await driver.sleep(1000);
            
            return true;

        } catch (e) {
            // Kiểm tra xem có success message không
            try {
                await waitForElement(driver, TEST_LOCATORS.successMessage, 2000);
                writeLog(`⚠️  Phát hiện success message thay vì validation message`);
                writeResult(tc.id, tc.name, 'FAILED', 'Hiển thị success message thay vì validation');
            } catch (e2) {
                writeLog(`❌ FAIL: ${tc.name} - Không hiển thị thông báo validation`);
                writeResult(tc.id, tc.name, 'FAILED', 'Không có thông báo validation');
            }
            
            // Reload page để chuẩn bị cho test case tiếp theo
            await driver.navigate().refresh();
            await driver.sleep(1000);
            
            return false;
        }

    } catch (e) {
        writeLog(`❌ Lỗi: ${e.message}`);
        writeResult(tc.id, tc.name, 'FAILED', e.message);
        return false;
    }
}

// Hàm upload avatar
async function uploadAvatar(driver, imagePath) {
    // Đường dẫn tuyệt đối tới file ảnh
    const absolutePath = path.resolve(imagePath);

    // Tìm input file (thường bị hidden), dùng JS để bỏ hidden nếu cần
    const fileInput = await driver.findElement(By.css('input[type="file"]'));

    // Bỏ display:none hoặc visibility:hidden nếu có
    await driver.executeScript(`
        arguments[0].style.display = 'block';
        arguments[0].style.visibility = 'visible';
        arguments[0].style.opacity = 1;
    `, fileInput);

    // Gửi đường dẫn file trực tiếp — KHÔNG click nút "Thay đổi ảnh"
    await fileInput.sendKeys(absolutePath);
    writeLog(`✅ Đã upload ảnh: ${absolutePath}`);
}

// Hàm chạy test case
async function runTestCase(driver, tc) {
    if (tc.id === 'CN01') {
        return await testUpdateMultipleFields(driver, tc);
    } else if (tc.id === 'CN02') {
        return await testUpdateFullNameOnly(driver, tc);
    } else if (tc.id === 'CN03') {
        return await testUpdateAddressOnly(driver, tc);
    } else if (tc.id === 'CN04') {
        return await testUpdateIdNumberOnly(driver, tc);
    } else if (tc.id === 'CN05') {
        return await testUploadAvatarOnly(driver, tc);
    } else if (tc.id === 'CN06') {
        return await testDeleteAndUploadAvatar(driver, tc);
    } else if (tc.id === 'CN07') {
        return await testCancelEdit(driver, tc);
    } else if (tc.id === 'CN08') {
        return await testNoChanges(driver, tc);
    } else if (tc.id === 'CN09') {
        return await testClearAllFields(driver, tc);
    } else if (tc.id === 'CN10') {
        return await testFullNameExceed100Chars(driver, tc);
    } else if (tc.id === 'CN11') {
        return await testAddressExceed500Chars(driver, tc);
    } else if (tc.id === 'CN12') {
        return await testIdNumberInvalid(driver, tc);
    } else if (tc.id === 'CN13') {
        return await testInvalidImageFormat(driver, tc);
    } else if (tc.id === 'CN14') {
        return await testImageSizeExceed(driver, tc);
    } else if (tc.id === 'CN15') {
        return await testDeleteAvatarWithoutUpload(driver, tc);
    }
    // Các test khác chưa triển khai -> bỏ qua
    return null;
}

// ===== HÀM CHÍNH  =====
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
                tc.id === 'CN01' ||
                tc.id === 'CN02' ||
                tc.id === 'CN03' ||
                tc.id === 'CN04' ||
                tc.id === 'CN05' ||
                tc.id === 'CN06' ||
                tc.id === 'CN07' ||
                tc.id === 'CN08' ||
                tc.id === 'CN09' ||
                tc.id === 'CN10' ||
                tc.id === 'CN11' ||
                tc.id === 'CN12' ||
                tc.id === 'CN13' ||
                tc.id === 'CN14' ||
                tc.id === 'CN15'  
                 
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

