export const WEDDING_PIN = '17122026';

export interface PhotoAsset {
  id: string;
  src: string;
  caption: string;
  tag: string;
  rotation: number;
  focalPoint: string; // exact CSS object-position so faces are always centered
}

export interface StudentLetter {
  id: string;
  pageNum: string;
  sender: string;
  signature: string;
  role: string;
  photo: string;
  photoCaption: string;
  photoFocal: string;
  stampPhoto: string;
  body: string;
}

export const HOME_AKAD_PHOTOS = {
  primary: './photos/akad_02.jpg',
  secondary: './photos/akad_01.jpg',
  portrait: './photos/drive_01.jpg',
};

export const BU_YULI_STAMPS = [
  './photos/drive_02.jpg',
  './photos/drive_03.jpg',
  './photos/drive_04.jpg',
];

export const SCRAPBOOK_PHOTOS: PhotoAsset[] = [
  {
    id: 'akad-2',
    src: './photos/akad_02.jpg',
    caption: 'Sah! Dya & Nanda — 17 Des 2026',
    tag: 'Akad Nikah',
    rotation: -3.2,
    focalPoint: '50% 60%',
  },
  {
    id: 'akad-1',
    src: './photos/akad_01.jpg',
    caption: 'Senyum Bahagia Bu Yuli & Mas Nanda',
    tag: 'Hari Bahagia',
    rotation: 2.6,
    focalPoint: '50% 60%',
  },
  {
    id: 'tjkt-1',
    src: './photos/drive_06.jpg',
    caption: 'Keluarga Besar XI TJKT 1',
    tag: '11 TJKT 1',
    rotation: -2.1,
    focalPoint: '50% 66%',
  },
  {
    id: 'tjkt-2',
    src: './photos/drive_08.jpg',
    caption: 'Hari Kartini di Depan Gedung B',
    tag: 'Kebaya & Beskap',
    rotation: 3.4,
    focalPoint: '50% 68%',
  },
  {
    id: 'tjkt-3',
    src: './photos/drive_05.jpg',
    caption: 'Kompak Bareng Wali Kelas Terbaik',
    tag: 'Lapangan Basket',
    rotation: -2.8,
    focalPoint: '50% 35%',
  },
  {
    id: 'tjkt-4',
    src: './photos/drive_07.jpg',
    caption: 'Formasi Lengkap Anak Wali Bu Yuli',
    tag: 'Kenangan Kelas XI',
    rotation: 2.2,
    focalPoint: '50% 66%',
  },
  {
    id: 'tjkt-5',
    src: './photos/drive_09.jpg',
    caption: 'Pose Paling Rapi Sebarisan Gedung B',
    tag: 'Memori Sekolah',
    rotation: -1.9,
    focalPoint: '50% 68%',
  },
  {
    id: 'akad-3',
    src: './photos/drive_01.jpg',
    caption: 'Dua Buku Nikah, Satu Tujuan Baru',
    tag: 'Dya & Nanda',
    rotation: 2.9,
    focalPoint: '50% 56%',
  },
];

export const STUDENT_LETTERS: StudentLetter[] = [
  {
    id: 'fendy',
    pageNum: '01',
    sender: 'Fendy',
    signature: '~~ fendyyy',
    role: '11 TJKT 1',
    photo: './photos/drive_05.jpg',
    photoCaption: 'Bareng Bu Yuli di lapangan',
    photoFocal: '50% 34%',
    stampPhoto: './photos/drive_02.jpg',
    body: `Happy wedding, Bu Yuli! 💐

Semoga pernikahannya selalu diberkahi, jadi keluarga yang sakinah, mawaddah, warahmah, dan selalu bahagia dunia akhirat bareng pasangan. Semoga semua urusan dan langkah baik Ibu ke depannya juga selalu dilancarkan terus ya, Bu.

Di momen bahagia ini, saya juga mau ngucapin terima kasih banyak atas semua ilmu, waktu, dan kesabaran Ibu selama mengajar kami. Apalagi dulu waktu jadi wali kelas kami di kelas 11, berasa banget perhatian dan bimbingan Ibu, plus sabarnya ngadepin tingkah kami sekelas yang kadang ada-ada aja. Semua kebaikan dan nasihat Ibu waktu itu pasti bakal selalu kami ingat.

Semoga setelah menikah hidupnya makin bahagia, makin penuh cerita baik, dan selalu sehat. Oh iya, semoga ke depannya kalau ngasih ulangan nggak dadakan mulu ya, Bu 😅😁 Sekali lagi selamat menempuh hidup baru, Bu Yuli!`,
  },
  {
    id: 'dias',
    pageNum: '02',
    sender: 'Dias',
    signature: '~ Dias',
    role: '11 TJKT 1 • Tim Lomba MTK',
    photo: './photos/drive_06.jpg',
    photoCaption: 'Keluarga 11 TJKT 1',
    photoFocal: '50% 67%',
    stampPhoto: './photos/drive_03.jpg',
    body: `Happy wedding, Bu Yulii! 🤍

Terima kasih sudah menjadi guru MTK yang baik untuk kami. Kami sangat berterima kasih atas segala jasa Bu Yuli selama ini. Khususnya saya sendiri, saya juga sangat berterima kasih kepada Ibu yang sudah sabar mengajari kami dan mau meluangkan waktunya untuk membimbing saya mengikuti perlombaan MTK sebelumnya. Maaf ya, Bu, waktu itu kami belum bisa memberikan hasil yang memuaskan.

Terima kasih juga sudah sabar menghadapi segala cobaan di kelas kami, hehe. Saya mewakili teman-teman juga mau meminta maaf kalau selama di kelas masih ada yang tidak memperhatikan saat Ibu menjelaskan, sering berisik sendiri, atau mungkin ada perkataan dan perbuatan kami yang kurang berkenan di hati Ibu.

Di kesempatan ini, kami juga ingin mengucapkan terima kasih kepada Bu Yuli yang selama ini sudah menjadi guru MTK sekaligus wali kelas 11 TJKT 1. Terima kasih sudah mau membimbing dan menghadapi kami dengan segala tingkah laku kami di kelas.

Sekali lagi, selamat menempuh hidup baru, Bu Yulii! Semoga Ibu dan suami selalu diberi kebahagiaan, dilancarkan segala urusannya, dan menjadi keluarga yang sakinah, mawaddah, warahmah. Aamiin. 🤍`,
  },
  {
    id: 'bayu',
    pageNum: '03',
    sender: 'Bayu',
    signature: '~ BAYUUUU',
    role: '11 TJKT 1 • Organisasi',
    photo: './photos/drive_08.jpg',
    photoCaption: 'Kenangan manis depan Gedung B',
    photoFocal: '50% 68%',
    stampPhoto: './photos/drive_04.jpg',
    body: `Kesan dan Pesan untuk Bu Yuli dari Bayuu

Terima kasih banyak ya, Buuu, sudah sabar ngajarin saya matematika sampai akhirnya mudeng, walaupun yaa belum seberapa, hehe. Terima kasih juga karena Ibu selalu memberikan saya kesempatan untuk belajar, mencoba, dan memperbaiki diri.

Bukan cuma di pelajaran matematika, saya juga banyak belajar dari Ibu selama di organisasi, terutama tentang keuangan, tanggung jawab, dan bagaimana menjaga kepercayaan. Mungkin nanti ada beberapa rumus matematika yang saya lupa, tapi semoga nasihat-nasihat Ibu selalu saya ingat dan bisa saya terapkan ke depannya.

Maaf ya, Bu, kalau selama ini ada perkataan atau tingkah laku saya yang kurang berkenan, baik disengaja maupun tidak.

Semoga Ibu selalu diberikan kesehatan, kebahagiaan, kelancaran rezeki, dan kemudahan dalam segala urusan. Semoga keluarga Ibu selalu menjadi keluarga yang sakinah, mawaddah, warahmah, dan senantiasa dalam lindungan Allah.

Semoga segala kebaikan yang Ibu berikan kepada murid-murid Ibu kembali kepada Ibu dalam bentuk kebahagiaan yang jauh lebih besar.

Terima kasih sudah menjadi bagian dari perjalanan saya selama di sekolah. Jangan lupa sama murid Ibu yang satu ini ya, Buuu! 🤍`,
  },
  {
    id: 'apri',
    pageNum: '04',
    sender: 'Apri',
    signature: '~ Apri',
    role: '11 TJKT 1 • Tim Lomba MTK',
    photo: './photos/drive_09.jpg',
    photoCaption: 'Wali kelas kebanggaan kami',
    photoFocal: '50% 68%',
    stampPhoto: './photos/drive_02.jpg',
    body: `Happy wedding, Bu Yulii! 🤍

Terima kasih sudah mengajari kami tentang arti kehidupan dalam matematika dan sudah sabar menghadapi segala tingkah laku kami yang terkadang kurang mengenakkan.

Khususnya saya sendiri, saya sangat berterima kasih kepada Bu Yuli waktu saya dan Dias mengikuti perlombaan matematika sebelumnya. Walaupun waktu persiapannya sudah mepet, Bu Yuli masih mau meluangkan waktunya dan sabar mengajari kami materi perlombaan sampai sore.

Terima kasih juga sudah menjadi wali kelas yang baik untuk kami, khususnya untuk saya sendiri. Selama Bu Yuli menjadi wali kelas kami, Bu Yuli sudah banyak membantu dan memberikan arahan serta teguran kepada saya dan teman-teman setiap kali kami berbuat salah.

Makasih banyak ya, Bu, atas semuanya selama ini. Makasih sudah menjadi salah satu warna dalam perjalanan hidup saya, Bu.

Sekali lagi, selamat menempuh hidup baru, Bu Yulii! Semoga Ibu dan suami selalu diberikan kebahagiaan dan menjadi keluarga yang sakinah, mawaddah, warahmah. Aamiin. 🤍`,
  },
];

export const SUMMIT_BLESSINGS: string[] = [
  'Sakinah, mawaddah, warahmah selalu untuk Bu Yuli & Mas Nanda.',
  'Semoga langkah mendaki kehidupan baru selalu seirama sampai puncak.',
  'Terima kasih sudah sabar jadi wali kelas 11 TJKT 1 yang paling hangat.',
  'Dari rumus trigonometri sampai nasihat hidup, semuanya selalu kami ingat.',
  'Sehat terus Bu Yuli, semoga selalu semangat lari trail & berkarya.',
  'Doa terbaik dari Fendy, Dias, Bayu, Apri, dan keluarga besar 11 TJKT 1.',
];
