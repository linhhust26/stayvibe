/**
 * Tiện ích kiểm tra thẻ phía trình duyệt. Số thẻ đầy đủ chỉ tồn tại trong trình duyệt –
 * form chỉ gửi tên chủ thẻ và 4 số cuối lên server.
 */

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

/** "4242424242424242" → "4242 4242 4242 4242" */
export function formatCardNumber(value: string): string {
  return digitsOnly(value).slice(0, 19).replace(/(\d{4})(?=\d)/g, "$1 ");
}

/** "1228" → "12/28" */
export function formatCardExpiry(value: string): string {
  const digits = digitsOnly(value).slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

/** Thuật toán Luhn – phát hiện lỗi gõ nhầm số thẻ. */
export function isValidCardNumber(cardNumber: string): boolean {
  const digits = digitsOnly(cardNumber);
  if (digits.length < 13 || digits.length > 19) {
    return false;
  }
  let checksum = 0;
  for (let index = 0; index < digits.length; index++) {
    let digit = Number(digits[digits.length - 1 - index]);
    if (index % 2 === 1) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }
    checksum += digit;
  }
  return checksum % 10 === 0;
}

export function isValidCardExpiry(expiry: string, today = new Date()): boolean {
  const match = /^(\d{2})\/(\d{2})$/.exec(expiry);
  if (!match) {
    return false;
  }
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) {
    return false;
  }
  // Thẻ còn hiệu lực tới hết tháng ghi trên thẻ.
  const firstDayAfterExpiry = new Date(year, month, 1);
  return firstDayAfterExpiry > today;
}

export function detectCardBrand(cardNumber: string): string | null {
  const digits = digitsOnly(cardNumber);
  if (/^4/.test(digits)) return "Visa";
  if (/^(5[1-5]|2[2-7])/.test(digits)) return "Mastercard";
  if (/^3[47]/.test(digits)) return "Amex";
  if (/^35/.test(digits)) return "JCB";
  return null;
}
