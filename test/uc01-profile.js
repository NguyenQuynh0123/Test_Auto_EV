const { Builder, By, until, Key } = require('selenium-webdriver');
const fs = require('fs');
const path = require('path');
const { login } = require('./login');

// ===== CẤU HÌNH =====
const TEST_DATA_FILE = './data/uc01profile-data.json';
const LOG_FILE = './logs/uc01profile.log';
const RESULT_FILE = './results/uc01profile.result.txt';

// ===== ĐỌC DATA =====
const TEST_CASES = JSON.parse(fs.readFileSync(TEST_DATA_FILE, 'utf8'));

// ===== LOCATORS =====
const TEST_LOCATORS = {
    // Nút menu profile
    profileMenuButton: By.xpath("//button[starts-with(@id,'radix-') and @aria-haspopup='menu'][2]"),
    profileMenuItem: By.xpath("//a[@role='menuitem' and normalize-space()='Trang cá nhân']"),

    // Nút chỉnh sửa
    editButton: By.xpath("//button[contains(text(),'Chỉnh sửa')]"),
    // Nút xem thông tin
    viewInfoButton: By.xpath("//button[normalize-space()='Xem thông tin']"),
    //Địa chỉ ở xem thông tin
    displayedAddress: By.xpath("//p[normalize-space()='Địa chỉ']/following-sibling::p"),
    //Ảnh trang xem thông tin
    avatarImage: By.xpath("//img[@alt='Avatar']"),

    // Các trường nhập liệu
    fullNameInput: By.xpath("//input[@name='fullName']"),
    addressTextarea: By.xpath("//textarea[@name='address']"),
    idNumberInput: By.xpath("//input[@name='idNumber']"),
    //locator input file
    avatarFileInput: By.css("input[type='file']"),
    //Xóa ảnh
    deleteAvatarButton: By.xpath("//button[normalize-space()='Xóa']"),

    // Nút lưu thay đổi
    saveButton: By.xpath("//button[contains(text(),'Lưu thay đổi')]"),
    // Nút hủy thay đổi
    cancelButton: By.xpath("//button[normalize-space()='Hủy thay đổi']"),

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

async function refreshPage(driver) {
    writeLog("🔄 Refresh trang");

    await driver.navigate().refresh();

    await driver.wait(
        until.elementLocated(TEST_LOCATORS.profileMenuButton),
        5000
    );
}

//CN01 Cập nhật nhiều trường thông tin hợp lệ
async function testUpdateMultipleFields(driver, tc) {
    writeLog(`\n===== TC: ${tc.id} - ${tc.name} =====`);
    try {
        writeLog("Bước 1: Mở menu profile");
        //Mở profile
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "nút menu profile");
        await driver.sleep(3000); // Chờ dropdown

        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "menu Trang cá nhân");

        writeLog("Bước 2: Nhấn chỉnh sửa");
        //Nhấn chỉnh sửa
        await clickElement(driver, TEST_LOCATORS.editButton, "nút chỉnh sửa");
        await driver.sleep(3000);

        writeLog("Bước 3: Cập nhật thông tin");
        await clearInput(driver, TEST_LOCATORS.fullNameInput);
        await driver.findElement(TEST_LOCATORS.fullNameInput).sendKeys(tc.data.fullName);
        await driver.sleep(3000);

        await clearInput(driver, TEST_LOCATORS.addressTextarea);
        await driver.findElement(TEST_LOCATORS.addressTextarea).sendKeys(tc.data.address);
        await driver.sleep(3000);

        await clearInput(driver, TEST_LOCATORS.idNumberInput);
        await driver.findElement(TEST_LOCATORS.idNumberInput).sendKeys(tc.data.idNumber);
        await driver.sleep(3000);
        // Lưu thay đổi
        await clickElement(driver, TEST_LOCATORS.saveButton, "nút Lưu thay đổi");
        //chờ thông báo thành công
        await driver.sleep(3000);
        //Xác minh thông tin hiển thị
        // đợi toast xuất hiện
        let toast = await driver.wait(
            until.elementLocated(By.xpath("//div[@data-title]")),
            6000
        );

        let actual = (await toast.getText()).trim();
        await driver.sleep(5000);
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

//Cn02 Chỉ cập nhật Họ và tên hợp lệ
async function testUpdateFullNameOnly(driver, tc) {
    writeLog(`\n===== TC: ${tc.id} - ${tc.name} =====`);
    try {
        writeLog("Bước 1: Mở menu profile");
        //Mở profile
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "nút menu profile");
        await driver.sleep(3000); // Chờ dropdown

        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "menu Trang cá nhân");

        writeLog("Bước 2: Nhấn chỉnh sửa");
        //Nhấn chỉnh sửa
        await clickElement(driver, TEST_LOCATORS.editButton, "nút chỉnh sửa");

        writeLog("Bước 3: Cập nhật thông tin");
        //Cập nhật mỗi tên
        await clearInput(driver, TEST_LOCATORS.fullNameInput);
        await driver.findElement(TEST_LOCATORS.fullNameInput).sendKeys(tc.data.fullName);

        writeLog("Bước 4: Lưu thay đổi");
        //Lưu thay đổi
        await clickElement(driver, TEST_LOCATORS.saveButton, "nút lưu thay đổi");

        //chờ thông báo thành công
        await driver.sleep(3000);
        //Xác minh thông tin hiển thị
        // đợi toast xuất hiện
        let toast = await driver.wait(
            until.elementLocated(By.xpath("//div[@data-title]")),
            5000
        );

        let actual = (await toast.getText()).trim();
        await driver.sleep(3000);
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

//CN03 Chỉ cập nhật Địa chỉ hợp lệ
async function testUpdateAddressOnly(driver, tc) {
    writeLog(`\n===== TC: ${tc.id} - ${tc.name} =====`);
    try {
        writeLog("Bước 1: Mở menu profile");
        //Mở profile
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "nút menu profile");
        await driver.sleep(3000); // Chờ dropdown

        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "menu Trang cá nhân");

        writeLog("Bước 2: Nhấn chỉnh sửa");
        //Nhấn chỉnh sửa
        await clickElement(driver, TEST_LOCATORS.editButton, "nút chỉnh sửa");
        await driver.sleep(3000);

        await clearInput(driver, TEST_LOCATORS.addressTextarea);
        await driver.findElement(TEST_LOCATORS.addressTextarea).sendKeys(tc.data.address);
        await driver.sleep(3000);

        // Lưu thay đổi
        await clickElement(driver, TEST_LOCATORS.saveButton, "nút Lưu thay đổi");
        //chờ thông báo thành công
        await driver.sleep(3000);
        //Xác minh thông tin hiển thị
        // đợi toast xuất hiện
        let toast = await driver.wait(
            until.elementLocated(By.xpath("//div[@data-title]")),
            5000
        );

        let actual = (await toast.getText()).trim();
        await driver.sleep(3000);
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

//CN04 Chỉ cập nhật Số CMND/CCCD hợp lệ
async function testUpdateIdNumberOnly(driver, tc) {
    writeLog(`\n===== TC: ${tc.id} - ${tc.name} =====`);
    let allPassed = true;

    for (let i = 0; i < tc.variations.length; i++) {
        const variation = tc.variations[i];
        writeLog(`--- Variation ${i + 1}: idNumber = ${variation.idNumber} ---`);
        try {
            writeLog("Bước 1: Mở menu profile");
            //Mở profile
            await clickElement(driver, TEST_LOCATORS.profileMenuButton, "nút menu profile");
            await driver.sleep(3000); // Chờ dropdown
            await clickElement(driver, TEST_LOCATORS.profileMenuItem, "menu Trang cá nhân");

            writeLog("Bước 2: Nhấn chỉnh sửa");
            //Nhấn chỉnh sửa
            await clickElement(driver, TEST_LOCATORS.editButton, "nút chỉnh sửa");
            await driver.sleep(3000);

            writeLog("Bước 3: Cập nhật thông tin");
            await clearInput(driver, TEST_LOCATORS.idNumberInput);
            await driver.findElement(TEST_LOCATORS.idNumberInput).sendKeys(variation.idNumber);  // Thay tc.data.idNumber thành variation.idNumber
            await driver.sleep(3000);

            // Lưu thay đổi
            await clickElement(driver, TEST_LOCATORS.saveButton, "nút Lưu thay đổi");
            //chờ thông báo thành công
            await driver.sleep(3000);
            //Xác minh thông tin hiển thị
            // đợi toast xuất hiện
            let toast = await driver.wait(
                until.elementLocated(By.xpath("//div[@data-title]")),
                5000
            );

            let actual = (await toast.getText()).trim();
            await driver.sleep(3000);
            let expected = "Cập nhật thông tin profile thành công";

            // so sánh
            if (actual !== expected) {
                writeLog(`❌ Variation ${i + 1} fail: Sai message. Actual: "${actual}" | Expected: "${expected}"`);
                allPassed = false;
            } else {
                writeLog(`✅ Variation ${i + 1} pass`);
            }

            await driver.sleep(3000);  // Sleep giữa variations
        } catch (e) {
            writeLog(`❌ Lỗi variation ${i + 1}: ${e.message}`);
            allPassed = false;
        }
    }



    // Ghi kết quả tổng
    if (allPassed) {
        writeResult(tc.id, tc.name, "PASSED", "Cả 2 variations đều thành công");
        return true;
    } else {
        writeResult(tc.id, tc.name, "FAILED", "Một hoặc cả 2 variations fail");
        return false;
    }
}

//CN05 Chỉ upload avatar hợp lệ
async function testUploadAvatarOnly(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    try {
        writeLog("Bước 1: Mở menu profile");
        //Mở profile
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "nút menu profile");
        await driver.sleep(3000); // Chờ dropdown

        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "menu Trang cá nhân");

        writeLog("Bước 2: Nhấn chỉnh sửa");
        //Nhấn chỉnh sửa
        await clickElement(driver, TEST_LOCATORS.editButton, "nút chỉnh sửa");
        await driver.sleep(3000);

        writeLog("Bước 3: Upload avatar");
        // Tìm input file trực tiếp (ko click)
        const imageInput = await driver.wait(
            until.elementLocated(TEST_LOCATORS.avatarFileInput),
            5000
        );

        const absPath = path.isAbsolute(tc.data.avatarPath)
            ? tc.data.avatarPath
            : path.resolve(tc.data.avatarPath);

        //upload
        await imageInput.sendKeys(absPath);
        writeLog(`✅ Upload avatar: ${absPath}`);

        //chờ thông báo thành công
        await driver.sleep(3000);
        //Xác minh thông tin hiển thị
        // đợi toast xuất hiện
        let toast = await driver.wait(
            until.elementLocated(By.xpath("//div[@data-title]")),
            5000
        );

        let actual = (await toast.getText()).trim();
        await driver.sleep(3000);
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

//CN06 Xóa avt và upload ảnh mới
async function testDeleteAndUploadAvatar(driver, tc) {
     writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    try {
        writeLog("Bước 1: Mở menu profile");
        //Mở profile
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "nút menu profile");
        await driver.sleep(3000); // Chờ dropdown

        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "menu Trang cá nhân");

        writeLog("Bước 2: Nhấn chỉnh sửa");
        //Nhấn chỉnh sửa
        await clickElement(driver, TEST_LOCATORS.editButton, "nút chỉnh sửa");
        await driver.sleep(3000);

        writeLog("Bước 3: Xóa avatar hiện tại");
        // Click nút Xóa avt
        await clickElement(driver, TEST_LOCATORS.deleteAvatarButton, "nút Xóa avt");

        writeLog("Bước 4: Upload avatar");
        // Tìm input file trực tiếp (ko click)
        const imageInput = await driver.wait(
            until.elementLocated(TEST_LOCATORS.avatarFileInput),
            5000
        );

        const absPath = path.isAbsolute(tc.data.avatarPath)
            ? tc.data.avatarPath
            : path.resolve(tc.data.avatarPath);

        //upload
        await imageInput.sendKeys(absPath);
        writeLog(`✅ Upload avatar: ${absPath}`);

        //chờ thông báo thành công
        await driver.sleep(3000);
        //Xác minh thông tin hiển thị
        // đợi toast xuất hiện
        let toast = await driver.wait(
            until.elementLocated(By.xpath("//div[@data-title]")),
            5000
        );

        let actual = (await toast.getText()).trim();
        await driver.sleep(3000);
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

// CN07 - Kiểm tra Hủy chỉnh sửa hồ sơ
async function testCancelEdit(driver, tc) {
    writeLog(`\n===== TC: ${tc.id} - ${tc.name} =====`);
    try {
        // ===== Bước 1: Mở profile =====
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "menu profile");
        await driver.sleep(3000);
        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "Trang cá nhân");

        // ===== Bước 2: Lấy địa chỉ ban đầu =====
        await clickElement(driver, TEST_LOCATORS.viewInfoButton, "Xem thông tin");

        let oldAddress = await driver.findElement(TEST_LOCATORS.displayedAddress).getText();
        oldAddress = oldAddress.trim();
        writeLog(`📌 Địa chỉ ban đầu: ${oldAddress}`);

        // ===== Bước 3: Vào chỉnh sửa =====
        await clickElement(driver, TEST_LOCATORS.editButton, "Chỉnh sửa");

        // nhập địa chỉ mới
        await clearInput(driver, TEST_LOCATORS.addressTextarea);
        await driver.findElement(TEST_LOCATORS.addressTextarea).sendKeys(tc.data.address);
        writeLog(`✍️ Nhập địa chỉ mới: ${tc.data.address}`);

        // ===== Bước 4: Nhấn Hủy =====
        await clickElement(driver, TEST_LOCATORS.cancelButton, "Hủy thay đổi");

        // ===== VERIFY 1: có về trang xem thông tin =====
        let isViewPage = false;

        try {
            await driver.wait(
                until.elementLocated(TEST_LOCATORS.displayedAddress),
                3000
            );
            isViewPage = true;
        } catch (e) {
            isViewPage = false;
        }

        if (!isViewPage) {
            throw new Error("Không chuyển về trang 'Xem thông tin'");
        }

        writeLog("✅ Đã quay về trang Xem thông tin");

        // ===== VERIFY 2: dữ liệu KHÔNG thay đổi =====
        let currentAddress = await driver.findElement(TEST_LOCATORS.displayedAddress).getText();
        currentAddress = currentAddress.trim();

        writeLog(`📌 Địa chỉ sau khi Hủy: ${currentAddress}`);

        if (currentAddress !== oldAddress) {
            throw new Error(`Dữ liệu bị thay đổi! Old: "${oldAddress}" | New: "${currentAddress}"`);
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

// CN08 - Không cập nhật trường nào
async function testUpdateNothing(driver, tc) {
    writeLog(`\n===== TC: ${tc.id} - ${tc.name} =====`);
    try {
        // ===== Bước 1: Mở profile =====
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "menu profile");
        await driver.sleep(3000);
        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "Trang cá nhân");

        // ===== Bước 2: Nhấn chỉnh sửa =====
        await clickElement(driver, TEST_LOCATORS.editButton, "Chỉnh sửa");
        await driver.sleep(3000);
        writeLog("⚠️ Không nhập gì");

        await driver.executeScript("window.scrollBy(0, 200);");
        await driver.sleep(3000);
        // ===== Bước 3: Nhấn Lưu =====
        await clickElement(driver, TEST_LOCATORS.saveButton, "Lưu thay đổi");
        await driver.sleep(3000);
        // ===== VERIFY: toast lỗi =====
        let toast = await driver.wait(
            until.elementLocated(By.css("div[data-title]")),
            5000
        );

        let actual = (await toast.getText()).trim();
        await driver.sleep(3000);
        let expected = "Vui lòng cập nhật ít nhất một trường thông tin";


        // so sánh (nên dùng includes cho an toàn)
        if (!actual.includes(expected)) {
            throw new Error(`Sai message. Actual: "${actual}"`);
        }

        // ===== PASS =====
        writeResult(tc.id, tc.name, "PASSED");
        return true;

    } catch (error) {
        writeLog(`❌ Lỗi: ${error.message}`);
        writeResult(tc.id, tc.name, "FAILED"); // 
        return false;
    }
}

// CN09 - Xóa và để trống tất cả các trường thông tin
async function testClearAllFields(driver, tc) {
    writeLog(`\n===== TC: ${tc.id} - ${tc.name} =====`);
    try {
        // ===== Bước 1: Mở profile =====
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "menu profile");
        await driver.sleep(3000);
        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "Trang cá nhân");

        // ===== Bước 2: Nhấn chỉnh sửa =====
        await clickElement(driver, TEST_LOCATORS.editButton, "Chỉnh sửa");
        await driver.sleep(3000);
        // ===== Bước 3: Xóa và để trống tất cả =====
        await clearInput(driver, TEST_LOCATORS.fullNameInput);
        await driver.sleep(3000);
        await clearInput(driver, TEST_LOCATORS.addressTextarea);
        await driver.sleep(3000);
        await clearInput(driver, TEST_LOCATORS.idNumberInput);
        await driver.sleep(3000);

        writeLog("⚠️ Đã xóa tất cả trường thông tin");

        // ===== Bước 4: Nhấn Lưu =====
        await clickElement(driver, TEST_LOCATORS.saveButton, "Lưu thay đổi");

        // ===== VERIFY: toast lỗi =====
        let toast = await driver.wait(
            until.elementLocated(By.css("div[data-title]")),
            5000
        );

        let actual = (await toast.getText()).trim();
        await driver.sleep(3000);
        let expected = "Vui lòng cập nhật ít nhất một trường thông tin";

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


// CN10 - Họ tên vượt quá 100 ký tự
async function testFullNameTooLong(driver, tc) {
    writeLog(`\n===== TC: ${tc.id} - ${tc.name} =====`);
    try {
        // ===== Bước 1: Mở profile =====
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "menu profile");
        await driver.sleep(3000);
        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "Trang cá nhân");

        // ===== Bước 2: Nhấn chỉnh sửa =====
        await clickElement(driver, TEST_LOCATORS.editButton, "Chỉnh sửa");

        // ===== Bước 3: Nhập data =====
        await clearInput(driver, TEST_LOCATORS.fullNameInput);
        await driver.findElement(TEST_LOCATORS.fullNameInput).sendKeys(tc.data.fullName);
        await driver.sleep(3000);        
        await clearInput(driver, TEST_LOCATORS.addressTextarea);
        await driver.findElement(TEST_LOCATORS.addressTextarea).sendKeys(tc.data.address);
        await driver.sleep(3000);
        await clearInput(driver, TEST_LOCATORS.idNumberInput);
        await driver.findElement(TEST_LOCATORS.idNumberInput).sendKeys(tc.data.idNumber);
        await driver.sleep(3000);

        // ===== Bước 4: Nhấn Lưu =====
        await clickElement(driver, TEST_LOCATORS.saveButton, "Lưu thay đổi");

        // ===== VERIFY: toast lỗi =====
        let toast = await driver.wait(
            until.elementLocated(By.css("div[data-title]")),
            10000
        );

        let actual = (await toast.getText()).trim();
        await driver.sleep(3000);
        let expected = "Họ tên không được vượt quá 100 ký tự";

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

// CN11 - Địa chỉ vượt quá 500 ký tự
async function testAddressTooLong(driver, tc) {
    writeLog(`\n===== TC: ${tc.id} - ${tc.name} =====`);
    try {
        // ===== Bước 1: Mở profile =====
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "menu profile");
        await driver.sleep(3000);
        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "Trang cá nhân");

        // ===== Bước 2: Nhấn chỉnh sửa =====
        await clickElement(driver, TEST_LOCATORS.editButton, "Chỉnh sửa");

        // ===== Bước 3: Nhập data =====
        await clearInput(driver, TEST_LOCATORS.fullNameInput);
        await driver.findElement(TEST_LOCATORS.fullNameInput).sendKeys(tc.data.fullName);
        await driver.sleep(3000);
        await clearInput(driver, TEST_LOCATORS.addressTextarea);
        await driver.findElement(TEST_LOCATORS.addressTextarea).sendKeys(tc.data.address);
        await driver.sleep(3000);
        await clearInput(driver, TEST_LOCATORS.idNumberInput);
        await driver.findElement(TEST_LOCATORS.idNumberInput).sendKeys(tc.data.idNumber);
        await driver.sleep(3000);
        writeLog(`✍️ Nhập địa chỉ >500 ký tự, các trường khác hợp lệ`);

        // ===== Bước 4: Nhấn Lưu =====
        await clickElement(driver, TEST_LOCATORS.saveButton, "Lưu thay đổi");

        // ===== VERIFY: toast lỗi =====
        let toast = await driver.wait(
            until.elementLocated(By.css("div[data-title]")),
            5000
        );

        let actual = (await toast.getText()).trim();
        await driver.sleep(3000);
        let expected = "Địa chỉ không được vượt quá 500 ký tự";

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

// CN12 - CMND/CCCD không hợp lệ
async function testIdNumberInvalid(driver, tc) {
    writeLog(`\n===== TC: ${tc.id} - ${tc.name} =====`);
    try {
        writeLog("Bước 1: Mở menu profile");
        //Mở profile
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "nút menu profile");
        await driver.sleep(3000); // Chờ dropdown

        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "menu Trang cá nhân");

        writeLog("Bước 2: Nhấn chỉnh sửa");
        //Nhấn chỉnh sửa
        await clickElement(driver, TEST_LOCATORS.editButton, "nút chỉnh sửa");
        await driver.sleep(3000);

        writeLog("Bước 3: Cập nhật thông tin");
        await clearInput(driver, TEST_LOCATORS.fullNameInput);
        await driver.findElement(TEST_LOCATORS.fullNameInput).sendKeys(tc.data.fullName);
        await driver.sleep(3000);

        await clearInput(driver, TEST_LOCATORS.addressTextarea);
        await driver.findElement(TEST_LOCATORS.addressTextarea).sendKeys(tc.data.address);
        await driver.sleep(3000);

        await clearInput(driver, TEST_LOCATORS.idNumberInput);
        await driver.findElement(TEST_LOCATORS.idNumberInput).sendKeys(tc.data.idNumber);
        await driver.sleep(3000);
        // Lưu thay đổi
        await clickElement(driver, TEST_LOCATORS.saveButton, "nút Lưu thay đổi");
        //chờ thông báo thành công
        await driver.sleep(3000);
        //Xác minh thông tin hiển thị
        // đợi toast xuất hiện
        let toast = await driver.wait(
            until.elementLocated(By.xpath("//div[@data-title]")),
            5000
        );

        let actual = (await toast.getText()).trim();
        await driver.sleep(3000);
        let expected = "Số CMND/CCCD phải có 9-12 chữ số";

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

// CN13 - Upload ảnh sai định dạng (khác JPG, JPEG, PNG)
async function testInvalidImageFormat(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    try {
        writeLog("Bước 1: Mở menu profile");
        //Mở profile
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "nút menu profile");
        await driver.sleep(3000); // Chờ dropdown

        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "menu Trang cá nhân");

        writeLog("Bước 2: Nhấn chỉnh sửa");
        //Nhấn chỉnh sửa
        await clickElement(driver, TEST_LOCATORS.editButton, "nút chỉnh sửa");
        await driver.sleep(3000);

        writeLog("Bước 3: Upload avatar");
        // Tìm input file trực tiếp (ko click)
        const imageInput = await driver.wait(
            until.elementLocated(TEST_LOCATORS.avatarFileInput),
            5000
        );

        const absPath = path.isAbsolute(tc.data.avatarPath)
            ? tc.data.avatarPath
            : path.resolve(tc.data.avatarPath);

        //upload
        await imageInput.sendKeys(absPath);
        writeLog(`✅ Upload avatar: ${absPath}`);

        //chờ thông báo thành công
        await driver.sleep(3000);
        //Xác minh thông tin hiển thị
        // đợi toast xuất hiện
        let toast = await driver.wait(
            until.elementLocated(By.xpath("//div[@data-title]")),
            5000
        );

        let actual = (await toast.getText()).trim();
        await driver.sleep(3000);
        let expected = "Định dạng file không hợp lệ. Chỉ chấp nhận JPG, JPEG, PNG";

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

// CN14 - Upload ảnh quá dung lượng (>5MB)
async function testImageSizeExceed(driver, tc) {
    writeLog(`\n----- ${tc.id}: ${tc.name} -----`);
    try {
        writeLog("Bước 1: Mở menu profile");
        //Mở profile
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "nút menu profile");
        await driver.sleep(3000); // Chờ dropdown

        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "menu Trang cá nhân");

        writeLog("Bước 2: Nhấn chỉnh sửa");
        //Nhấn chỉnh sửa
        await clickElement(driver, TEST_LOCATORS.editButton, "nút chỉnh sửa");
        await driver.sleep(3000);

        writeLog("Bước 3: Upload avatar");
        // Tìm input file trực tiếp (ko click)
        const imageInput = await driver.wait(
            until.elementLocated(TEST_LOCATORS.avatarFileInput),
            5000
        );

        const absPath = path.isAbsolute(tc.data.avatarPath)
            ? tc.data.avatarPath
            : path.resolve(tc.data.avatarPath);

        //upload
        await imageInput.sendKeys(absPath);
        writeLog(`✅ Upload avatar: ${absPath}`);

        //chờ thông báo thành công
        await driver.sleep(3000);
        //Xác minh thông tin hiển thị
        // đợi toast xuất hiện
        let toast = await driver.wait(
            until.elementLocated(By.xpath("//div[@data-title]")),
            5000
        );

        let actual = (await toast.getText()).trim();
        await driver.sleep(3000);
        let expected = "Kích thước ảnh không được vượt quá 5MB";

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

// CN15 - Xóa avatar nhưng không upload ảnh mới
//deleteAvatarButton, //img[@alt='Avatar']
async function testDeleteAvatarWithoutUpload(driver, tc) {
    writeLog(`\n===== TC: ${tc.id} - ${tc.name} =====`);
    try {
        // ===== Bước 1: Mở profile =====
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "menu profile");
        await driver.sleep(3000);
        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "Trang cá nhân");

        // Lấy avatar cũ =====
       let oldAvatar = await driver.findElement(
    By.xpath("//img[@alt='Avatar']")
        ).getAttribute("src");
        console.log(oldAvatar); 
       
        writeLog(`📌 Avatar cũ: ${oldAvatar}`);
        // ===== Bước 2: Nhấn chỉnh sửa =====
        await clickElement(driver, TEST_LOCATORS.editButton, "Chỉnh sửa");
        
        await clickElement(driver, TEST_LOCATORS.deleteAvatarButton, "Xóa avatar");
        await driver.sleep(3000);
        // ===== Bước 3: Vào xem thông tin =====
        await clickElement(driver, TEST_LOCATORS.viewInfoButton, "Xem thông tin");

        // ===== Bước 4: Lấy avatar sau khi xóa =====
        let newAvatar = await driver.findElement(TEST_LOCATORS.avatarImage).getAttribute("src");
        writeLog(`📌 Avatar sau khi xóa: ${newAvatar}`);

        // ===== So sánh =====
        if (newAvatar === oldAvatar) {
            writeResult(tc.id, tc.name, "PASSED");
            return true;
        } else {
            throw new Error(`Avatar đã bị thay đổi! Old: ${oldAvatar} | New: ${newAvatar}`);
        }

    } catch (error) {
        writeLog(`❌ Lỗi: ${error.message}`);
        writeResult(tc.id, tc.name, "FAILED");
        return false;
    }
}

// CN16 - Cập nhật Họ và tên khi để trống
async function testUpdateWithEmptyFullName(driver, tc) {
    writeLog(`\n===== TC: ${tc.id} - ${tc.name} =====`);
    try {
        writeLog("Bước 1: Mở menu profile");
        //Mở profile
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "nút menu profile");
        await driver.sleep(3000); // Chờ dropdown

        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "menu Trang cá nhân");

        writeLog("Bước 2: Nhấn chỉnh sửa");
        //Nhấn chỉnh sửa
        await clickElement(driver, TEST_LOCATORS.editButton, "nút chỉnh sửa");
        await driver.sleep(3000);

        writeLog("Bước 3: Cập nhật thông tin - để trống Họ và tên");
        await clearInput(driver, TEST_LOCATORS.fullNameInput);
       //await driver.findElement(TEST_LOCATORS.fullNameInput).sendKeys(tc.data.fullName);
        // await driver.sleep(3000);        
        // await clearInput(driver, TEST_LOCATORS.addressTextarea);
        // await driver.findElement(TEST_LOCATORS.addressTextarea).sendKeys(tc.data.address);
        // await driver.sleep(3000);
        // await clearInput(driver, TEST_LOCATORS.idNumberInput);
        // await driver.findElement(TEST_LOCATORS.idNumberInput).sendKeys(tc.data.idNumber);
        // await driver.sleep(3000);
        // Lưu thay đổi
        await clickElement(driver, TEST_LOCATORS.saveButton, "nút Lưu thay đổi");
        //chờ thông báo thành công
        await driver.sleep(3000);
        //Xác minh thông tin hiển thị
        // đợi toast xuất hiện
        let toast = await driver.wait(
            until.elementLocated(By.xpath("//div[@data-title]")),
            5000
        );

        let actual = (await toast.getText()).trim();
        await driver.sleep(3000);
        let expected = "Vui lòng cập nhật ít nhất một trường thông tin";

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

// CN17 - Cập nhật Địa chỉ khi để trống
async function testUpdateWithEmptyAddress(driver, tc) {
    writeLog(`\n===== TC: ${tc.id} - ${tc.name} =====`);
    try {
        writeLog("Bước 1: Mở menu profile");
        //Mở profile
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "nút menu profile");
        await driver.sleep(3000); // Chờ dropdown

        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "menu Trang cá nhân");

        writeLog("Bước 2: Nhấn chỉnh sửa");
        //Nhấn chỉnh sửa
        await clickElement(driver, TEST_LOCATORS.editButton, "nút chỉnh sửa");
        await driver.sleep(3000);

        writeLog("Bước 3: Cập nhật thông tin - để trống Địa chỉ");
    //     await clearInput(driver, TEST_LOCATORS.fullNameInput);
    //    await driver.findElement(TEST_LOCATORS.fullNameInput).sendKeys(tc.data.fullName);
    //     await driver.sleep(3000);        
        await clearInput(driver, TEST_LOCATORS.addressTextarea);
        //await driver.findElement(TEST_LOCATORS.addressTextarea).sendKeys(tc.data.address);
        await driver.sleep(3000);
        // await clearInput(driver, TEST_LOCATORS.idNumberInput);
        // await driver.findElement(TEST_LOCATORS.idNumberInput).sendKeys(tc.data.idNumber);
        // await driver.sleep(3000);
        // Lưu thay đổi
        await clickElement(driver, TEST_LOCATORS.saveButton, "nút Lưu thay đổi");
        //chờ thông báo thành công
        await driver.sleep(3000);
        //Xác minh thông tin hiển thị
        // đợi toast xuất hiện
        let toast = await driver.wait(
            until.elementLocated(By.xpath("//div[@data-title]")),
            5000
        );

        let actual = (await toast.getText()).trim();
        await driver.sleep(3000);
        let expected = "Vui lòng cập nhật ít nhất một trường thông tin";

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

// CN18 - Cập nhật CCCD/CMND khi để trống
async function testUpdateWithEmptyIdNumber(driver, tc) {
    writeLog(`\n===== TC: ${tc.id} - ${tc.name} =====`);
    try {
        writeLog("Bước 1: Mở menu profile");
        //Mở profile
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "nút menu profile");
        await driver.sleep(3000); // Chờ dropdown

        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "menu Trang cá nhân");

        writeLog("Bước 2: Nhấn chỉnh sửa");
        //Nhấn chỉnh sửa
        await clickElement(driver, TEST_LOCATORS.editButton, "nút chỉnh sửa");
        await driver.sleep(3000);

        writeLog("Bước 3: Cập nhật thông tin - để trống Số CMND/CCCD");
        // await clearInput(driver, TEST_LOCATORS.fullNameInput);
       //await driver.findElement(TEST_LOCATORS.fullNameInput).sendKeys(tc.data.fullName);
        // await driver.sleep(3000);        
        // await clearInput(driver, TEST_LOCATORS.addressTextarea);
        // await driver.findElement(TEST_LOCATORS.addressTextarea).sendKeys(tc.data.address);
        // await driver.sleep(3000);
        await clearInput(driver, TEST_LOCATORS.idNumberInput);
        //await driver.findElement(TEST_LOCATORS.idNumberInput).sendKeys(tc.data.idNumber);
        await driver.sleep(3000);
        // Lưu thay đổi
        await clickElement(driver, TEST_LOCATORS.saveButton, "nút Lưu thay đổi");
        //chờ thông báo thành công
        await driver.sleep(3000);
        //Xác minh thông tin hiển thị
        // đợi toast xuất hiện
        let toast = await driver.wait(
            until.elementLocated(By.xpath("//div[@data-title]")),
            5000
        );

        let actual = (await toast.getText()).trim();
        await driver.sleep(3000);
        let expected = "Vui lòng cập nhật ít nhất một trường thông tin";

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

// CN19 - CMND/CCCD chứa chữ
async function testIdNumberContainsLetters(driver, tc) {
    writeLog(`\n===== TC: ${tc.id} - ${tc.name} =====`);
    try {
        writeLog("Bước 1: Mở menu profile");
        //Mở profile
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "nút menu profile");
        await driver.sleep(3000); // Chờ dropdown

        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "menu Trang cá nhân");

        writeLog("Bước 2: Nhấn chỉnh sửa");
        //Nhấn chỉnh sửa
        await clickElement(driver, TEST_LOCATORS.editButton, "nút chỉnh sửa");
        await driver.sleep(3000);

        writeLog("Bước 3: Cập nhật thông tin");
        await clearInput(driver, TEST_LOCATORS.fullNameInput);
        await driver.findElement(TEST_LOCATORS.fullNameInput).sendKeys(tc.data.fullName);
        await driver.sleep(3000);        
        await clearInput(driver, TEST_LOCATORS.addressTextarea);
        await driver.findElement(TEST_LOCATORS.addressTextarea).sendKeys(tc.data.address);
        await driver.sleep(3000);
        await clearInput(driver, TEST_LOCATORS.idNumberInput);
        await driver.findElement(TEST_LOCATORS.idNumberInput).sendKeys(tc.data.idNumber);
        await driver.sleep(3000);
        // Lưu thay đổi
        await clickElement(driver, TEST_LOCATORS.saveButton, "nút Lưu thay đổi");
        //chờ thông báo thành công
        await driver.sleep(3000);
        //Xác minh thông tin hiển thị
        // đợi toast xuất hiện
        let toast = await driver.wait(
            until.elementLocated(By.xpath("//div[@data-title]")),
            5000
        );

        let actual = (await toast.getText()).trim();
        await driver.sleep(3000);
        let expected = "Số CMND/CCCD phải có 9-12 chữ số";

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

// CN20 - CMND/CCCD < 9 chữ số
async function testIdNumberTooShort(driver, tc) {
    writeLog(`\n===== TC: ${tc.id} - ${tc.name} =====`);
    try {
        writeLog("Bước 1: Mở menu profile");
        //Mở profile
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "nút menu profile");
        await driver.sleep(3000); // Chờ dropdown

        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "menu Trang cá nhân");

        writeLog("Bước 2: Nhấn chỉnh sửa");
        //Nhấn chỉnh sửa
        await clickElement(driver, TEST_LOCATORS.editButton, "nút chỉnh sửa");
        await driver.sleep(3000);

        writeLog("Bước 3: Cập nhật thông tin");
        await clearInput(driver, TEST_LOCATORS.fullNameInput);
        await driver.findElement(TEST_LOCATORS.fullNameInput).sendKeys(tc.data.fullName);
        await driver.sleep(3000);        
        await clearInput(driver, TEST_LOCATORS.addressTextarea);
        await driver.findElement(TEST_LOCATORS.addressTextarea).sendKeys(tc.data.address);
        await driver.sleep(3000);
        await clearInput(driver, TEST_LOCATORS.idNumberInput);
        await driver.findElement(TEST_LOCATORS.idNumberInput).sendKeys(tc.data.idNumber);
        await driver.sleep(3000);
        // Lưu thay đổi
        await clickElement(driver, TEST_LOCATORS.saveButton, "nút Lưu thay đổi");
        //chờ thông báo thành công
        await driver.sleep(3000);
        //Xác minh thông tin hiển thị
        // đợi toast xuất hiện
        let toast = await driver.wait(
            until.elementLocated(By.xpath("//div[@data-title]")),
            5000
        );

        let actual = (await toast.getText()).trim();
        await driver.sleep(3000);
        let expected = "Số CMND/CCCD phải có 9-12 chữ số";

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

// CN21 - CMND/CCCD > 12 chữ số
async function testIdNumberTooLong(driver, tc) {
    writeLog(`\n===== TC: ${tc.id} - ${tc.name} =====`);
    try {
        writeLog("Bước 1: Mở menu profile");
        //Mở profile
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "nút menu profile");
        await driver.sleep(3000); // Chờ dropdown

        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "menu Trang cá nhân");

        writeLog("Bước 2: Nhấn chỉnh sửa");
        //Nhấn chỉnh sửa
        await clickElement(driver, TEST_LOCATORS.editButton, "nút chỉnh sửa");
        await driver.sleep(3000);

        writeLog("Bước 3: Cập nhật thông tin");
        await clearInput(driver, TEST_LOCATORS.fullNameInput);
        await driver.findElement(TEST_LOCATORS.fullNameInput).sendKeys(tc.data.fullName);
        await driver.sleep(3000);        
        await clearInput(driver, TEST_LOCATORS.addressTextarea);
        await driver.findElement(TEST_LOCATORS.addressTextarea).sendKeys(tc.data.address);
        await driver.sleep(3000);
        await clearInput(driver, TEST_LOCATORS.idNumberInput);
        await driver.findElement(TEST_LOCATORS.idNumberInput).sendKeys(tc.data.idNumber);
        await driver.sleep(3000);
        
        // Lưu thay đổi
        await clickElement(driver, TEST_LOCATORS.saveButton, "nút Lưu thay đổi");
        //chờ thông báo thành công
        await driver.sleep(3000);
        //Xác minh thông tin hiển thị
        // đợi toast xuất hiện
        let toast = await driver.wait(
            until.elementLocated(By.xpath("//div[@data-title]")),
            5000
        );

        let actual = (await toast.getText()).trim();
        await driver.sleep(3000);
        let expected = "Số CMND/CCCD phải có 9-12 chữ số";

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

// CN22 - CCCD hợp lệ có khoảng trắng
async function testIdNumberWithSpaces(driver, tc) {
    writeLog(`\n===== TC: ${tc.id} - ${tc.name} =====`);
    try {
        writeLog("Bước 1: Mở menu profile");
        //Mở profile
        await clickElement(driver, TEST_LOCATORS.profileMenuButton, "nút menu profile");
        await driver.sleep(3000); // Chờ dropdown

        await clickElement(driver, TEST_LOCATORS.profileMenuItem, "menu Trang cá nhân");

        writeLog("Bước 2: Nhấn chỉnh sửa");
        //Nhấn chỉnh sửa
        await clickElement(driver, TEST_LOCATORS.editButton, "nút chỉnh sửa");
        await driver.sleep(3000);

        writeLog("Bước 3: Cập nhật thông tin");
         await clearInput(driver, TEST_LOCATORS.fullNameInput);
        await driver.findElement(TEST_LOCATORS.fullNameInput).sendKeys(tc.data.fullName);
        await driver.sleep(3000);        
        await clearInput(driver, TEST_LOCATORS.addressTextarea);
        await driver.findElement(TEST_LOCATORS.addressTextarea).sendKeys(tc.data.address);
        await driver.sleep(3000);
        await clearInput(driver, TEST_LOCATORS.idNumberInput);
        await driver.findElement(TEST_LOCATORS.idNumberInput).sendKeys(tc.data.idNumber);
        await driver.sleep(3000);
        // Lưu thay đổi
        await clickElement(driver, TEST_LOCATORS.saveButton, "nút Lưu thay đổi");
        //chờ thông báo thành công
        await driver.sleep(3000);
        //Xác minh thông tin hiển thị
        // đợi toast xuất hiện
        let toast = await driver.wait(
            until.elementLocated(By.xpath("//div[@data-title]")),
            5000
        );

        let actual = (await toast.getText()).trim();
        await driver.sleep(3000);
        let expected = "Số CMND/CCCD phải có 9-12 chữ số";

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
        await refreshPage(driver);
        return await testUpdateMultipleFields(driver, tc);
    } else if (tc.id === 'CN02') {
        await refreshPage(driver);
        return await testUpdateFullNameOnly(driver, tc);
    } else if (tc.id === 'CN03') {
        await refreshPage(driver);
        return await testUpdateAddressOnly(driver, tc);
    } else if (tc.id === 'CN04') {
        await refreshPage(driver);
        return await testUpdateIdNumberOnly(driver, tc);
    } else if (tc.id === 'CN05') {
        await refreshPage(driver);
        return await testUploadAvatarOnly(driver, tc);
    } else if (tc.id === 'CN06') {
        await refreshPage(driver);
        return await testDeleteAndUploadAvatar(driver, tc);
    } else if (tc.id === 'CN07') {
        await refreshPage(driver);
        return await testCancelEdit(driver, tc);
    } else if (tc.id === 'CN08') {
        await refreshPage(driver);
        return await testUpdateNothing(driver, tc);
    } else if (tc.id === 'CN09') {
        await refreshPage(driver);
        return await testClearAllFields(driver, tc);
    } else if (tc.id === 'CN10') {
        await refreshPage(driver);
        return await testFullNameTooLong(driver, tc);
    } else if (tc.id === 'CN11') {
        await refreshPage(driver);
        return await testAddressTooLong(driver, tc);
    } else if (tc.id === 'CN12') {
        await refreshPage(driver);
        return await testIdNumberInvalid(driver, tc);
    } else if (tc.id === 'CN13') {
        await refreshPage(driver);
        return await testInvalidImageFormat(driver, tc);
    } else if (tc.id === 'CN14') {
        await refreshPage(driver);
        return await testImageSizeExceed(driver, tc);
    } else if (tc.id === 'CN15') {
        await refreshPage(driver);
        return await testDeleteAvatarWithoutUpload(driver, tc);
    } else if (tc.id === 'CN16') {
        await refreshPage(driver);
        return await testUpdateWithEmptyFullName(driver, tc);
    } else if (tc.id === 'CN17') {
        await refreshPage(driver);
        return await testUpdateWithEmptyAddress(driver, tc);
    } else if (tc.id === 'CN18') {
        await refreshPage(driver);
        return await testUpdateWithEmptyIdNumber(driver, tc);
    } else if (tc.id === 'CN19') {
        await refreshPage(driver);
        return await testIdNumberContainsLetters(driver, tc);
    } else if (tc.id === 'CN20') {
        await refreshPage(driver);
        return await testIdNumberTooShort(driver, tc);
    } else if (tc.id === 'CN21') {
        await refreshPage(driver);
        return await testIdNumberTooLong(driver, tc);
    } else if (tc.id === 'CN22') {
        await refreshPage(driver);
        return await testIdNumberWithSpaces(driver, tc);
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
                tc.id === 'CN15' ||
                tc.id === 'CN16' ||
                tc.id === 'CN17' ||
                tc.id === 'CN18' ||
                tc.id === 'CN19' ||
                tc.id === 'CN20' ||
                tc.id === 'CN21' ||
                tc.id === 'CN22'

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

