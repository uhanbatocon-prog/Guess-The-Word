export const DICTIONARY: Record<number, string[]> = {
  4: ["XANH", "VANG", "HONG", "KHOE", "MANH", "NGAY", "SANG", "QUAN", "GIAY", "CHIM", "TRAU", "PHIM", "HINH", "TINH", "MINH", "BINH", "LINH", "XINH", "NANG", "MUA", "SACH", "NGOC"],
  5: ["NGUOI", "KHONG", "TRONG", "NHUNG", "CHUNG", "THICH", "NHIEU", "THIET", "NGOAI", "THANG", "CHINH", "CHUOI", "THUOC", "TRUOC", "QUANG", "TRANG", "GIANG", "HOANG", "KHANG", "PHONG", "THANH", "THINH", "NHANH"],
  6: ["CHUYEN", "NGUYEN", "THUONG", "TRUONG", "PHUONG", "CHUONG", "NHUONG", "KHOANG", "CHOANG", "THOANG", "QUYEN", "CHUYEN"]
};

export const WORDS = Object.values(DICTIONARY).flat();

export function getRandomWord(length: number = 5) {
  const wordList = DICTIONARY[length] || DICTIONARY[5];
  return wordList[Math.floor(Math.random() * wordList.length)];
}
