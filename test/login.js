const { By, until } = require('selenium-webdriver');

// ===== CẤU HÌNH WEBSITE =====
const URL = 'http://localhost:3000/auth/login';

const PHONE = '0796074631';
const PASSWORD = 'Admin@123';

const LOCATORS = {
    // Ô nhập số điện thoại - CẦN KIỂM TRA VÀ SỬA
    phoneInput: By.css('input[name="emailOrPhone"]'),

    // Ô nhập mật khẩu
    passwordInput: By.css('input[type="password"], input[name="password"]'),

    // Nút đăng nhập
    submitButton: By.css('button[type="submit"], button.login-btn, .btn-login'),

    // Phần tử xác nhận đăng nhập thành công (dashboard, menu user, v.v.)
    loginSuccess: By.css('.dashboard, .user-menu, .navbar, .sidebar'),

    // Thông báo lỗi
    errorMessage: By.css('.error-message, .alert-danger, .login-error')
};

// ===== HÀM ĐĂNG NHẬP =====
async function login(driver) {
    console.log('🔐 Bắt đầu đăng nhập...');
    
    await driver.get(URL);
    await driver.sleep(2000);
    
    // Nhập số điện thoại
    let phoneField = await driver.wait(until.elementLocated(LOCATORS.phoneInput), 10000);
    await phoneField.clear();
    await phoneField.sendKeys(PHONE);
    console.log('✅ Đã nhập số điện thoại');
    
    // Nhập mật khẩu
    let passwordField = await driver.wait(until.elementLocated(LOCATORS.passwordInput), 10000);
    await passwordField.clear();
    await passwordField.sendKeys(PASSWORD);
    console.log('✅ Đã nhập mật khẩu');
    
    // Click đăng nhập
    let submitBtn = await driver.wait(until.elementLocated(LOCATORS.submitButton), 10000);
    await submitBtn.click();
    console.log('✅ Đã click Đăng nhập');
    
    await driver.sleep(5000);
    
    // Kiểm tra đăng nhập thành công bằng cách kiểm tra URL hoặc thông báo lỗi
    let currentUrl = await driver.getCurrentUrl();
    console.log('📍 URL hiện tại:', currentUrl);
    
    try {
        // Kiểm tra có thông báo lỗi không
        let errorElement = await driver.findElement(LOCATORS.errorMessage);
        let errorText = await errorElement.getText();
        console.log('❌ Có lỗi đăng nhập:', errorText);
        return false;
    } catch (error) {
        // Không có lỗi, kiểm tra URL có thay đổi không
        if (!currentUrl.includes('/auth/login')) {
            console.log('✅ Đăng nhập thành công! URL đã thay đổi');
            return true;
        } else {
            console.log('❌ Đăng nhập thất bại - vẫn ở trang login');
            return false;
        }
    }
}

// ===== XUẤT HÀM ĐỂ FILE KHÁC DÙNG =====
module.exports = { login, LOCATORS };
