import type { GameMode } from '../types/game.ts';

export const ALLOWED_CLASSES = [
  '10 Toán',
  '10 Tin',
  '10 Hóa',
  '10 Lí-Hóa',
  '10 Lí',
  '10 Anh 1',
  '10 Sinh 1',
  '10 Sinh 2',
  '10 Văn 1',
  '10 Địa 1',
  '10 Địa 2',
  '10 Anh 2',
  '10 Anh 3',
  '10 Pháp 1',
  '10 Nhật',
  '10 Trung',
  '10 Hàn',
] as const;

export const MODE_LABELS: Record<GameMode, string> = {
  compound: 'Ghép Hợp Chất',
  mine: 'Hầm Mỏ Nguyên Tố',
  reflex: 'Đấu Trường Phản Xạ',
};

export interface CompoundItem {
  name: string;
  hint: string;
  atoms: string[];
  pool: string[];
}

export const COMPOUNDS: CompoundItem[] = [
  { name: 'Nước (H₂O)', hint: '2 nguyên tử Hidro + 1 nguyên tử Oxi', atoms: ['H', 'H', 'O'], pool: ['H', 'O', 'C', 'N', 'Na', 'Cl'] },
  { name: 'Khí Cacbonic (CO₂)', hint: '1 nguyên tử Cacbon + 2 nguyên tử Oxi', atoms: ['C', 'O', 'O'], pool: ['C', 'O', 'H', 'S', 'N', 'Ca'] },
  { name: 'Muối ăn (NaCl)', hint: '1 nguyên tử Natri + 1 nguyên tử Clo', atoms: ['Na', 'Cl'], pool: ['Na', 'Cl', 'K', 'O', 'H', 'Mg'] },
  { name: 'Amoniac (NH₃)', hint: '1 nguyên tử Nito + 3 nguyên tử Hidro', atoms: ['N', 'H', 'H', 'H'], pool: ['N', 'H', 'O', 'C', 'S', 'Cl'] },
  { name: 'Khí Metan (CH₄)', hint: '1 nguyên tử Cacbon + 4 nguyên tử Hidro', atoms: ['C', 'H', 'H', 'H', 'H'], pool: ['C', 'H', 'O', 'N', 'Cl', 'Na'] },
  { name: 'Axit Clohidric (HCl)', hint: '1 nguyên tử Hidro + 1 nguyên tử Clo', atoms: ['H', 'Cl'], pool: ['H', 'Cl', 'O', 'S', 'Na', 'K'] },
  { name: 'Lưu huỳnh đioxit (SO₂)', hint: '1 nguyên tử Lưu huỳnh + 2 nguyên tử Oxi', atoms: ['S', 'O', 'O'], pool: ['S', 'O', 'C', 'H', 'N', 'Fe'] },
  { name: 'Vôi sống (CaO)', hint: '1 nguyên tử Canxi + 1 nguyên tử Oxi', atoms: ['Ca', 'O'], pool: ['Ca', 'O', 'C', 'H', 'Mg', 'Cl'] },
  { name: 'Axit Sunfuric (H₂SO₄)', hint: '2 Hidro + 1 Lưu huỳnh + 4 Oxi', atoms: ['H', 'H', 'S', 'O', 'O', 'O', 'O'], pool: ['H', 'S', 'O', 'N', 'C', 'Cl'] },
  // 19 additional compounds
  { name: 'Natri hidroxit (NaOH)', hint: '1 Natri + 1 Oxi + 1 Hidro', atoms: ['Na', 'O', 'H'], pool: ['Na', 'O', 'H', 'K', 'Cl', 'C'] },
  { name: 'Kali hidroxit (KOH)', hint: '1 Kali + 1 Oxi + 1 Hidro', atoms: ['K', 'O', 'H'], pool: ['K', 'O', 'H', 'Na', 'S', 'Cl'] },
  { name: 'Nước vôi trong (Ca(OH)₂)', hint: '1 Canxi + 2 Oxi + 2 Hidro', atoms: ['Ca', 'O', 'O', 'H', 'H'], pool: ['Ca', 'O', 'H', 'Mg', 'C', 'Cl'] },
  { name: 'Axit Nitric (HNO₃)', hint: '1 Hidro + 1 Nito + 3 Oxi', atoms: ['H', 'N', 'O', 'O', 'O'], pool: ['H', 'N', 'O', 'S', 'C', 'Cl'] },
  { name: 'Axit Photphoric (H₃PO₄)', hint: '3 Hidro + 1 Photpho + 4 Oxi', atoms: ['H', 'H', 'H', 'P', 'O', 'O', 'O', 'O'], pool: ['H', 'P', 'O', 'S', 'N', 'C'] },
  { name: 'Đá vôi (CaCO₃)', hint: '1 Canxi + 1 Cacbon + 3 Oxi', atoms: ['Ca', 'C', 'O', 'O', 'O'], pool: ['Ca', 'C', 'O', 'Na', 'S', 'H'] },
  { name: 'Natri cacbonat (Na₂CO₃)', hint: '2 Natri + 1 Cacbon + 3 Oxi', atoms: ['Na', 'Na', 'C', 'O', 'O', 'O'], pool: ['Na', 'C', 'O', 'K', 'Ca', 'H'] },
  { name: 'Natri sunfat (Na₂SO₄)', hint: '2 Natri + 1 Lưu huỳnh + 4 Oxi', atoms: ['Na', 'Na', 'S', 'O', 'O', 'O', 'O'], pool: ['Na', 'S', 'O', 'C', 'K', 'Cl'] },
  { name: 'Đồng(II) oxit (CuO)', hint: '1 Đồng + 1 Oxi', atoms: ['Cu', 'O'], pool: ['Cu', 'O', 'Fe', 'Zn', 'S', 'Cl'] },
  { name: 'Magie oxit (MgO)', hint: '1 Magie + 1 Oxi', atoms: ['Mg', 'O'], pool: ['Mg', 'O', 'Ca', 'Al', 'Na', 'C'] },
  { name: 'Nhôm oxit (Al₂O₃)', hint: '2 Nhôm + 3 Oxi', atoms: ['Al', 'Al', 'O', 'O', 'O'], pool: ['Al', 'O', 'Fe', 'Mg', 'S', 'Cl'] },
  { name: 'Sắt(III) oxit (Fe₂O₃)', hint: '2 Sắt + 3 Oxi', atoms: ['Fe', 'Fe', 'O', 'O', 'O'], pool: ['Fe', 'O', 'Cu', 'Al', 'S', 'C'] },
  { name: 'Oxit sắt từ (Fe₃O₄)', hint: '3 Sắt + 4 Oxi', atoms: ['Fe', 'Fe', 'Fe', 'O', 'O', 'O', 'O'], pool: ['Fe', 'O', 'Cu', 'Mn', 'S', 'Cl'] },
  { name: 'Đồng(II) sunfat (CuSO₄)', hint: '1 Đồng + 1 Lưu huỳnh + 4 Oxi', atoms: ['Cu', 'S', 'O', 'O', 'O', 'O'], pool: ['Cu', 'S', 'O', 'Fe', 'Zn', 'N'] },
  { name: 'Bạc nitrat (AgNO₃)', hint: '1 Bạc + 1 Nito + 3 Oxi', atoms: ['Ag', 'N', 'O', 'O', 'O'], pool: ['Ag', 'N', 'O', 'Cu', 'Na', 'Cl'] },
  { name: 'Bari clorua (BaCl₂)', hint: '1 Bari + 2 Clo', atoms: ['Ba', 'Cl', 'Cl'], pool: ['Ba', 'Cl', 'Ca', 'Na', 'S', 'O'] },
  { name: 'Kali pemanganat (KMnO₄)', hint: '1 Kali + 1 Mangan + 4 Oxi', atoms: ['K', 'Mn', 'O', 'O', 'O', 'O'], pool: ['K', 'Mn', 'O', 'Na', 'Cr', 'Cl'] },
  { name: 'Khí Etilen (C₂H₄)', hint: '2 Cacbon + 4 Hidro', atoms: ['C', 'C', 'H', 'H', 'H', 'H'], pool: ['C', 'H', 'O', 'N', 'Cl', 'S'] },
  { name: 'Ancol Etylic (C₂H₅OH)', hint: '2 Cacbon + 6 Hidro + 1 Oxi', atoms: ['C', 'C', 'H', 'H', 'H', 'H', 'H', 'H', 'O'], pool: ['C', 'H', 'O', 'N', 'Na', 'Cl'] },
];

export interface MineRoundItem {
  title: string;
  targets: string[];
  decoys: string[];
}

export const MINE_ROUNDS: MineRoundItem[] = [
  {
    title: 'Khai thác các KIM LOẠI KIỀM (nhóm IA)',
    targets: ['Li', 'Na', 'K', 'Rb'],
    decoys: ['Mg', 'Ca', 'Fe', 'Cu', 'Al', 'Cl', 'O', 'Ne'],
  },
  {
    title: 'Khai thác các KHÍ HIẾM (nhóm VIIIA)',
    targets: ['He', 'Ne', 'Ar', 'Kr'],
    decoys: ['H', 'N', 'O', 'Cl', 'F', 'Na', 'C', 'S'],
  },
  {
    title: 'Khai thác các nguyên tố HALOGEN (nhóm VIIA)',
    targets: ['F', 'Cl', 'Br', 'I'],
    decoys: ['O', 'S', 'N', 'P', 'Na', 'K', 'He', 'Zn'],
  },
  {
    title: 'Khai thác các KIM LOẠI KIỀM THỔ (nhóm IIA)',
    targets: ['Be', 'Mg', 'Ca', 'Ba'],
    decoys: ['Na', 'K', 'Al', 'Fe', 'Ag', 'Au', 'Si', 'Br'],
  },
  // 8 additional rounds
  {
    title: 'Khai thác các KIM LOẠI ĐỨNG SAU HIDRO (không tan trong HCl)',
    targets: ['Cu', 'Ag', 'Au', 'Pt'],
    decoys: ['Fe', 'Zn', 'Mg', 'Al', 'Na', 'Ca', 'K', 'Ba'],
  },
  {
    title: 'Khai thác các PHI KIM thuộc CHU KÌ 2',
    targets: ['C', 'N', 'O', 'F'],
    decoys: ['Li', 'Be', 'Na', 'Mg', 'Al', 'Fe', 'Cu', 'Ca'],
  },
  {
    title: 'Khai thác các PHI KIM thuộc CHU KÌ 3',
    targets: ['Si', 'P', 'S', 'Cl'],
    decoys: ['Na', 'Mg', 'Al', 'C', 'N', 'O', 'Fe', 'Cu'],
  },
  {
    title: 'Khai thác các KIM LOẠI TÁC DỤNG VỚI NƯỚC ở nhiệt độ thường',
    targets: ['Na', 'K', 'Ca', 'Ba'],
    decoys: ['Fe', 'Cu', 'Ag', 'Au', 'Zn', 'Pb', 'Ni', 'Hg'],
  },
  {
    title: 'Khai thác các nguyên tố ở THỂ KHÍ tại điều kiện thường',
    targets: ['H', 'N', 'O', 'Cl'],
    decoys: ['Na', 'Fe', 'Cu', 'C', 'S', 'P', 'Si', 'Hg'],
  },
  {
    title: 'Khai thác các KIM LOẠI NHẸ (khối lượng riêng D < 5 g/cm³)',
    targets: ['Li', 'Na', 'Mg', 'Al'],
    decoys: ['Fe', 'Cu', 'Zn', 'Ag', 'Au', 'Pb', 'Hg', 'Pt'],
  },
  {
    title: 'Khai thác các nguyên tố NHÓM VIA (nhóm Oxi - Lưu huỳnh)',
    targets: ['O', 'S', 'Se', 'Te'],
    decoys: ['N', 'P', 'F', 'Cl', 'Br', 'C', 'Si', 'Na'],
  },
  {
    title: 'Khai thác các KIM LOẠI tạo HIĐROXIT KHÔNG TAN trong nước',
    targets: ['Mg', 'Al', 'Fe', 'Cu'],
    decoys: ['Na', 'K', 'Ba', 'Li', 'C', 'S', 'N', 'Cl'],
  },
];

export interface ReflexQuestionItem {
  q: string;
  options: string[];
  answer: number;
}

export const REFLEX_QUESTIONS: ReflexQuestionItem[] = [
  {
    q: 'Kim loại nào tác dụng mãnh liệt với nước ở nhiệt độ thường tạo dung dịch kiềm và khí H₂?',
    options: ['Đồng (Cu)', 'Natri (Na)', 'Bạc (Ag)', 'Sắt (Fe)'],
    answer: 1,
  },
  {
    q: 'Khí nào làm đục nước vôi trong dư?',
    options: ['O₂', 'N₂', 'CO₂', 'H₂'],
    answer: 2,
  },
  {
    q: 'Quỳ tím chuyển sang màu gì khi nhúng vào dung dịch HCl?',
    options: ['Xanh', 'Đỏ', 'Vàng', 'Không đổi màu'],
    answer: 1,
  },
  {
    q: 'Nguyên tố nào phổ biến nhất trong vỏ Trái Đất?',
    options: ['Sắt (Fe)', 'Silic (Si)', 'Oxi (O)', 'Nhôm (Al)'],
    answer: 2,
  },
  {
    q: 'Công thức hóa học của đá vôi là gì?',
    options: ['CaO', 'Ca(OH)₂', 'CaCO₃', 'CaCl₂'],
    answer: 2,
  },
  {
    q: 'Phản ứng giữa axit và bazơ tạo thành muối và nước gọi là phản ứng gì?',
    options: ['Phản ứng phân hủy', 'Phản ứng trung hòa', 'Phản ứng thế', 'Phản ứng trùng hợp'],
    answer: 1,
  },
  {
    q: 'Kim loại nào ở thể lỏng tại điều kiện thường?',
    options: ['Thủy ngân (Hg)', 'Chì (Pb)', 'Kẽm (Zn)', 'Magie (Mg)'],
    answer: 0,
  },
  {
    q: 'Chất nào dùng để nhận biết hồ tinh bột tạo màu xanh tím đặc trưng?',
    options: ['Nước brom', 'Dung dịch iot (I₂)', 'Quỳ tím', 'Phenolphtalein'],
    answer: 1,
  },
  {
    q: 'Số hiệu nguyên tử của Cacbon (C) là bao nhiêu?',
    options: ['4', '6', '8', '12'],
    answer: 1,
  },
  {
    q: 'Khí nào nhẹ nhất trong tất cả các chất khí?',
    options: ['Heli (He)', 'Hidro (H₂)', 'Metan (CH₄)', 'Amoniac (NH₃)'],
    answer: 1,
  },
];
