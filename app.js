(() => {
  'use strict';

  const APP_VERSION = 'V6.9';
  const STORAGE_KEY = 'riz_studio_v6_0_pos';
  const AUTOSAVE_DB_NAME = 'riz-studio-projects';
  const AUTOSAVE_DB_VERSION = 1;
  const AUTOSAVE_STORE_NAME = 'snapshots';
  const AUTOSAVE_RECORD_ID = 'latest';
  const AUTOSAVE_MEDIA_ID = 'media';
  const AUTOSAVE_DISMISSED_KEY = 'riz_studio_v6_7_recovery_dismissed';
  let autosaveTimer = null;
  let autosaveDbPromise = null;
  let autosaveDirty = false;
  let autosaveRevision = 0;
  let pendingRecoveryRecord = null;
  let mp4MuxerLoadPromise = null;
  const mp4ConfigCache = new Map();
  const LEGACY_STORAGE_KEY = 'riz_studio_v5_9_pos';
  const LEGACY_STORAGE_KEY_V58 = 'riz_studio_v5_8_pos';
  const LEGACY_STORAGE_KEY_V57 = 'riz_studio_v5_7_pos';
  const LEGACY_STORAGE_KEY_OLD = 'riz_studio_v5_6_pos';

  const DURATION_OPTIONS = [
    { value: 5, label: '5 Detik · Hook Cepat' },
    { value: 10, label: '10 Detik · Standar TikTok/Reels' },
    { value: 15, label: '15 Detik · Cerita Menengah' },
    { value: 20, label: '20 Detik · Monolog Panjang' },
    { value: 30, label: '30 Detik · Narasi Mendalam' }
  ];

  const ENGINES = [
    {
      id: 'customImageScribble',
      name: 'Gambar Sendiri (Pensil)',
      desc: 'Ubah foto/ilustrasi menjadi arsir pensil tajam & terbaca'
    },
    {
      id: 'hollowScribble',
      name: 'Hollow House Scribble',
      desc: 'Siluet menunduk dengan rumah hampa & tetesan hitam'
    },
    {
      id: 'shatteredFacade',
      name: 'Shattered Facade',
      desc: 'Wajah profil arsir retak dengan serpihan kaca melayang'
    },
    {
      id: 'heavyBurden',
      name: 'Heavy Burden',
      desc: 'Sosok tertunduk menahan gulungan beban berat di pundak'
    },
    {
      id: 'dissolvingEcho',
      name: 'Dissolving Echo',
      desc: 'Siluet kepala menunduk dengan gema bayangan memudar'
    },
    {
      id: 'pencilSketch',
      name: 'Broken Silhouette',
      desc: 'Sketsa figur minimalis dengan retakan batin di dada'
    },
    // === 4 ADEGAN POSE SKETSA PENSIL ARSIR BARU ===
    {
      id: 'kneelingSolitude',
      name: 'Memeluk Lutut (Arsir)',
      desc: 'Figur duduk memeluk lutut menunduk dalam diam dengan arsir pensil'
    },
    {
      id: 'skywardGaze',
      name: 'Menatap Langit (Arsir)',
      desc: 'Siluet menengadah menatap langit dengan partikel cahaya melayang'
    },
    {
      id: 'wearyStride',
      name: 'Langkah Berat (Arsir)',
      desc: 'Figur berjalan pelan membungkuk melawan angin dan debu sketsa'
    },
    {
      id: 'ledgeContemplation',
      name: 'Duduk di Tepi (Arsir)',
      desc: 'Figur duduk melamun di tepi tebing/langkan malam sunyi'
    },
    // === 8 TEMPLATE GARIS BERGERAK UTAMA ===
    {
      id: 'kiteRunner',
      name: 'Kejar Layangan',
      desc: 'Figur anak berlari sambil menarik benang layangan di angin'
    },
    {
      id: 'rainWalk',
      name: 'Langkah di Tengah Hujan',
      desc: 'Figur berjalan pelan memakai payung di bawah rintik hujan'
    },
    {
      id: 'parkBench',
      name: 'Bangku Taman Berdua',
      desc: 'Dua figur duduk berdampingan di bawah lampu & daun jatuh'
    },
    {
      id: 'trainWait',
      name: 'Menunggu Kereta',
      desc: 'Figur berdiri di tepi peron saat siluet kereta melintas'
    },
    {
      id: 'midnightDesk',
      name: 'Meja Kerja Tengah Malam',
      desc: 'Figur di depan laptop dengan cahaya lampu & asap kopi'
    },
    {
      id: 'nightWindow',
      name: 'Menatap Jendela Malam',
      desc: 'Figur menatap bulan sabit dari balik tirai jendela'
    },
    {
      id: 'eveningBike',
      name: 'Menyusuri Sepeda Sore',
      desc: 'Figur mengayuh sepeda santai ditemani burung di kejauhan'
    },
    {
      id: 'climbStairs',
      name: 'Mendaki Tangga Pelan',
      desc: 'Figur melangkah naik satu per satu di tangga tanpa ujung'
    },
    // === 12 TAMBAHAN TEMPLATE GARIS BERGERAK ===
    {
      id: 'treeSwing',
      name: 'Ayunan di Bawah Pohon',
      desc: 'Figur berayun pelan di dahan pohon dengan angin sepoi'
    },
    {
      id: 'pierFishing',
      name: 'Memancing di Dermaga',
      desc: 'Figur duduk tenang memancing di tepi dermaga beriak'
    },
    {
      id: 'cafeReader',
      name: 'Membaca di Kafe Sudut',
      desc: 'Figur duduk membaca buku ditemani secangkir kopi hangat'
    },
    {
      id: 'morningPlants',
      name: 'Menyiram Tanaman Pagi',
      desc: 'Figur merawat tanaman dengan tetesan air segar di pagi hari'
    },
    {
      id: 'dogWalk',
      name: 'Berjalan dengan Anjing',
      desc: 'Figur berjalan santai menemani anjing kecil berlari riang'
    },
    {
      id: 'paperPlane',
      name: 'Menerbangkan Pesawat Kertas',
      desc: 'Figur melempar pesawat kertas yang melayang meliuk di udara'
    },
    {
      id: 'canvasPainter',
      name: 'Melukis di Kanvas',
      desc: 'Figur berdiri mengayunkan kuas di depan penyangga kanvas'
    },
    {
      id: 'porchGuitar',
      name: 'Gitar di Teras Sore',
      desc: 'Figur duduk memetik gitar dengan nada tipis melayang'
    },
    {
      id: 'morningJog',
      name: 'Berlari Pagi di Taman',
      desc: 'Figur berlari ringan melewati pepohonan di pagi hari'
    },
    {
      id: 'lakeRowing',
      name: 'Perahu Dayung di Danau',
      desc: 'Figur mendayung perahu kecil di atas riak air tenang'
    },
    {
      id: 'busStop',
      name: 'Menunggu di Halte Bus',
      desc: 'Figur duduk menunggu di halte saat kendaraan melintas'
    },
    {
      id: 'fireworksGaze',
      name: 'Melihat Kembang Api',
      desc: 'Figur mendongak menatap percikan garis kembang api malam'
    },
    // === 3 ADEGAN BARU V5.7 ===
    {
      id: 'candleMelt',
      name: 'Lilin yang Meleleh',
      desc: 'Lilin menyala pelan, lelehan menetes dan api bergoyang tipis'
    },
    {
      id: 'emptyChair',
      name: 'Kursi Kosong',
      desc: 'Kursi kosong dengan syal tertiup dan bayangan yang memanjang'
    },
    {
      id: 'openDoor',
      name: 'Pintu yang Terbuka',
      desc: 'Pintu terbuka perlahan, cahaya tumpah ke lantai di depan sosok'
    },
    {
      id: 'growingPlant',
      name: 'Tanaman Tumbuh',
      desc: 'Biji di dalam tanah merekah, akar turun, batang naik, lalu bunga mekar'
    },
    // === 5 ADEGAN CERITA V6.5 ===
    {
      id: 'nightRide',
      name: 'Motor Pulang Malam',
      desc: 'Menyusuri jalan sepi, lalu berhenti saat lampu rumah menyala'
    },
    {
      id: 'mirrorSelf',
      name: 'Cermin',
      desc: 'Bayangan tersenyum duluan, lalu sosok ikut menegakkan diri'
    },
    {
      id: 'forkedPath',
      name: 'Dua Jalan Berpisah',
      desc: 'Berjalan berdua, berhenti di persimpangan, lalu saling menoleh'
    },
    {
      id: 'unsentChat',
      name: 'Chat Tak Terkirim',
      desc: 'Mengetik rindu, menghapusnya, lalu layar ponsel padam'
    },
    {
      id: 'sharedUmbrella',
      name: 'Payung Dibagi',
      desc: 'Sendirian kehujanan sampai seseorang datang berbagi payung'
    },
    // === 2 ADEGAN V6.6 ===
    {
      id: 'lanternRelease',
      name: 'Lentera Dilepas',
      desc: 'Lentera dinyalakan, dilepas ke langit, lalu disusul lentera-lentera kecil'
    },
    {
      id: 'paperBoat',
      name: 'Kapal Kertas',
      desc: 'Hujan jatuh ke genangan, kapal kertas didorong pelan lalu hanyut'
    }
  ];

  const THEMES = [
    {
      id: 'noir',
      name: 'Hitam Pekat',
      isLight: false,
      bgTop: '#06070a',
      bgMid: '#0d0f14',
      bgBottom: '#030406',
      glow: 'rgba(226, 232, 240, 0.25)',
      secondaryGlow: 'rgba(148, 163, 184, 0.14)',
      accent: '#e2e8f0',
      inkPrimary: '#f8fafc',
      inkSecondary: 'rgba(226, 232, 240, 0.56)'
    },
    {
      id: 'paperWhite',
      name: 'Kertas Putih',
      isLight: true,
      bgTop: '#fbfaf7',
      bgMid: '#f5f3ee',
      bgBottom: '#eeebe3',
      glow: 'rgba(24, 24, 27, 0.12)',
      secondaryGlow: 'rgba(63, 63, 70, 0.08)',
      accent: '#18181b',
      inkPrimary: '#111114',
      inkSecondary: 'rgba(39, 39, 42, 0.62)'
    },
    {
      id: 'midnight',
      name: 'Midnight Rain',
      isLight: false,
      bgTop: '#070b14',
      bgMid: '#0f172a',
      bgBottom: '#04060b',
      glow: 'rgba(56, 189, 248, 0.42)',
      secondaryGlow: 'rgba(99, 102, 241, 0.28)',
      accent: '#7dd3fc',
      inkPrimary: '#f8fafc',
      inkSecondary: 'rgba(203, 213, 225, 0.54)'
    },
    {
      id: 'amber',
      name: 'Warm Dusk',
      isLight: false,
      bgTop: '#140c08',
      bgMid: '#27150c',
      bgBottom: '#080504',
      glow: 'rgba(251, 146, 60, 0.45)',
      secondaryGlow: 'rgba(245, 158, 11, 0.26)',
      accent: '#fdba74',
      inkPrimary: '#fff7ed',
      inkSecondary: 'rgba(254, 215, 170, 0.54)'
    },
    {
      id: 'emerald',
      name: 'Quiet Forest',
      isLight: false,
      bgTop: '#05110e',
      bgMid: '#0b221c',
      bgBottom: '#030806',
      glow: 'rgba(52, 211, 153, 0.38)',
      secondaryGlow: 'rgba(16, 185, 129, 0.22)',
      accent: '#6ee7b7',
      inkPrimary: '#ecfdf5',
      inkSecondary: 'rgba(167, 243, 208, 0.54)'
    },
    {
      id: 'rose',
      name: 'Velvet Rose',
      isLight: false,
      bgTop: '#14070d',
      bgMid: '#260d18',
      bgBottom: '#080306',
      glow: 'rgba(244, 114, 182, 0.40)',
      secondaryGlow: 'rgba(192, 132, 252, 0.24)',
      accent: '#f9a8d4',
      inkPrimary: '#fdf2f8',
      inkSecondary: 'rgba(251, 207, 232, 0.54)'
    }
  ];

  // =========================================================================
  // V5.9: GENERATOR MOOD. Tiap mood memuat kata-kata (3 nada), struktur seri 3 kutipan,
  // caption, hashtag, dan "resep tampilan" (adegan, tema, cuaca) yang cocok.
  // =========================================================================
  const TONE_LABEL = { lembut: 'Lembut', tegas: 'Tegas', puitis: 'Puitis' };

  const CTA_POOL = [
    'Simpan kalau kamu butuh ini nanti.',
    'Kirim ke orang yang sedang berjuang diam-diam.',
    'Menurutmu bagian mana yang paling kena?',
    'Tulis satu kata yang menggambarkan harimu di komentar.',
    'Bagikan kalau kamu pernah merasakannya.',
    'Ingat, kamu tidak sendirian.',
    'Tag seseorang yang perlu membaca ini hari ini.',
    'Baca pelan-pelan, lalu tarik napas.'
  ];

  const CONTENT_TOPICS = [
    {
      id: 'healing',
      label: 'Healing & Ketenangan',
      kicker: 'PROGRES PELAN',
      sub: '— pengingat untuk diri sendiri',
      font: 'sans',
      textAnim: 'blurFocus',
      transition: 'fade',
      scenes: ['mirrorSelf', 'sharedUmbrella', 'rainWalk', 'morningPlants', 'lakeRowing', 'treeSwing', 'kiteRunner'],
      themes: ['paperWhite', 'emerald'],
      weather: ['leaves', 'none'],
      keywords: ['pelan', 'napas', 'ruang', 'istirahat', 'bertahan'],
      hooks: {
        lembut: [
          'Tidak apa-apa berjalan *pelan*, asal kamu tidak berhenti melangkah.',
          'Terkadang yang kamu butuhkan bukan jawaban, tapi *ruang* untuk bernapas.',
          'Kamu boleh istirahat. Dunia tidak akan *runtuh* hanya karena kamu berhenti sebentar.',
          'Hari ini cukup jadi manusia biasa yang *bertahan*. Itu sudah banyak.'
        ],
        tegas: [
          'Berhenti membandingkan *prosesmu* dengan hasil orang lain.',
          'Kamu tidak harus *kuat* setiap hari. Tapi kamu harus jujur pada dirimu sendiri.',
          'Istirahat bukan kemalasan. Itu cara tubuhmu *menyelamatkanmu*.',
          'Jangan tunggu benar-benar hancur untuk mengakui bahwa kamu sedang *lelah*.'
        ],
        puitis: [
          'Hatiku seperti rumah tua di sore hari: sepi, tapi masih *hangat* oleh cahaya.',
          'Ada luka yang tidak sembuh, ia hanya belajar *berdamai* dengan pagi.',
          'Pelan-pelan, seperti embun yang tahu cara *turun* tanpa suara.',
          'Napasmu adalah *pulang* yang paling dekat, jadi pulanglah sebentar.'
        ]
      },
      stages: {
        luka: [
          'Akhir-akhir ini aku terlalu sering bilang *baik-baik saja*.',
          'Ada hari ketika bangun pagi pun terasa seperti *pekerjaan*.',
          'Aku terlalu lama menahan, sampai lupa rasanya *lega*.'
        ],
        sudut: [
          'Baik-baik saja bukan kewajiban. Kamu boleh *tidak*.',
          'Lelah itu tanda kamu sudah *berusaha*, bukan tanda kamu gagal.',
          'Yang kamu butuhkan bukan lebih keras, tapi lebih *lembut*.'
        ],
        harapan: [
          'Pelan-pelan saja. Kamu masih *di sini*, dan itu cukup.',
          'Besok mungkin belum ringan, tapi kamu akan lebih *siap*.',
          'Tarik napas. Satu langkah kecil hari ini sudah *berarti*.'
        ]
      },
      closers: ['Dan itu *tidak apa-apa*.', 'Pelan-pelan saja, kamu masih *di sini*.', 'Kamu berhak untuk *beristirahat*.'],
      captions: [
        'Ambil jeda sejenak hari ini. Kamu sudah bertahan sejauh ini, dan itu sudah lebih dari cukup.',
        'Kalau hari ini terasa berat, kamu tidak sendirian. Istirahat sebentar, lalu lanjut dengan caramu sendiri.'
      ],
      tags: ['#healing', '#selfreminder', '#ketenangan', '#quotesindonesia', '#katakata', '#selfhealing', '#mentalhealthindonesia']
    },
    {
      id: 'hollow',
      label: 'Lelah Mental & Hampa',
      kicker: 'YANG TAK TERUCAP',
      sub: '— yang jarang diceritakan',
      font: 'serif',
      textAnim: 'blurFocus',
      transition: 'erase',
      scenes: ['kneelingSolitude', 'heavyBurden', 'wearyStride', 'emptyChair', 'hollowScribble', 'rainWalk'],
      themes: ['noir', 'paperWhite', 'midnight'],
      weather: ['rain', 'none'],
      keywords: ['lelah', 'diam', 'pura-pura', 'bertahan', 'utuh'],
      hooks: {
        lembut: [
          'Ada fase di mana kita hanya butuh *diam*, bukan karena marah, tapi karena terlalu lelah.',
          'Kalau hari ini kamu hanya mampu *bertahan*, itu pun sudah perjuangan.',
          'Tidak semua yang terlihat tenang itu *baik-baik* saja di dalam.',
          'Kamu boleh tidak punya *semangat* hari ini. Besok kita coba lagi.'
        ],
        tegas: [
          'Yang paling melelahkan bukan pekerjaannya, tapi *pura-pura* tidak merasakan apa-apa.',
          'Berhenti menyebut dirimu *lemah* hanya karena kamu sudah terlalu lama kuat.',
          'Kamu tidak berutang *senyuman* pada siapa pun.',
          'Lelah itu nyata. Jangan biarkan siapa pun menyebutnya *berlebihan*.'
        ],
        puitis: [
          'Di luar terlihat *utuh*, padahal di dalam sedang merapikan serpihan sendirian.',
          'Hatiku seperti ruangan lama yang lampunya *padam*, dan tak ada yang menanyakan kabarnya.',
          'Ada sunyi yang bukan kosong, ia hanya penuh oleh hal yang tak sempat *diucapkan*.',
          'Aku tertawa paling keras di ruangan, lalu pulang membawa *keheningan* paling panjang.'
        ]
      },
      stages: {
        luka: [
          'Aku tersenyum seharian, lalu *menangis* diam-diam di kamar.',
          'Rasanya seperti berlari, padahal tubuh sudah lama *berhenti*.',
          'Capeknya bukan di badan, tapi di *hati* yang terlalu lama kuat.'
        ],
        sudut: [
          'Kuat bukan berarti tidak pernah *runtuh*.',
          'Menyembunyikan lelah tidak membuatmu kuat, hanya membuatmu *sendirian*.',
          'Kamu tidak rusak. Kamu hanya terlalu lama *menahan*.'
        ],
        harapan: [
          'Mulai dari satu hal kecil: *jujur* pada dirimu hari ini.',
          'Ceritakan pada satu orang yang aman. Bebanmu bisa jadi lebih *ringan*.',
          'Pelan-pelan. Kamu akan pulih dengan *waktumu* sendiri.'
        ]
      },
      closers: ['Kamu *tidak sendirian* dalam hal ini.', 'Lelah bukan akhir, ia hanya *jeda*.', 'Dan kamu masih *boleh* meminta tolong.'],
      captions: [
        'Tidak semua luka mengeluarkan darah, beberapa hanya membuat kita kehilangan kata-kata.',
        'Kalau kamu sedang lelah tanpa alasan yang jelas, itu juga alasan yang cukup untuk beristirahat.'
      ],
      tags: ['#mentalhealth', '#lelah', '#overthinking', '#quotesgalau', '#katakata', '#selfreminder', '#healingjourney']
    },
    {
      id: 'midnight',
      label: 'Overthinking Tengah Malam',
      kicker: 'TENGAH MALAM',
      sub: '— catatan tengah malam',
      font: 'serif',
      textAnim: 'blurFocus',
      transition: 'fade',
      scenes: ['nightRide', 'unsentChat', 'midnightDesk', 'nightWindow', 'candleMelt', 'hollowScribble', 'emptyChair'],
      themes: ['midnight', 'noir', 'amber'],
      weather: ['stars', 'rain'],
      keywords: ['malam', 'pikiran', 'besok', 'tidur', 'selesai'],
      hooks: {
        lembut: [
          'Tenangkan pikiranmu. Tidak semua hal harus *selesai* malam ini juga.',
          'Malam ini cukup. Sisanya kita lanjutkan *besok*.',
          'Pikiranmu terlalu ramai karena kamu terlalu lama *peduli*. Biarkan ia istirahat.',
          'Tidurlah. Masalahmu akan menunggu, dan kamu akan lebih *kuat* menghadapinya pagi nanti.'
        ],
        tegas: [
          'Jam dua pagi bukan waktu untuk mengambil *keputusan* hidup.',
          'Berhenti memutar ulang hal yang tidak bisa kamu *ubah*.',
          'Overthinking itu bukan persiapan. Itu hanya *kecemasan* yang pakai seragam.',
          'Letakkan ponselmu. Yang kamu cari malam ini *bukan* di layar itu.'
        ],
        puitis: [
          'Malam selalu punya cara untuk mengingatkan hal-hal yang *sengaja* kita lupakan siang hari.',
          'Matanya terpejam, tapi *pikirannya* masih berlari ke mana-mana.',
          'Lampu kamar padam, tapi kenangan menyala satu per satu seperti *bintang* yang terlambat.',
          'Sunyi pukul tiga: tempat semua hal yang *tak terucap* akhirnya bicara.'
        ]
      },
      stages: {
        luka: [
          'Jam sudah lewat tengah malam, dan aku masih *memutar* percakapan tadi.',
          'Tubuh ingin tidur, tapi pikiranku belum mau *pulang*.',
          'Aku mengira-ngira semua kemungkinan yang bahkan belum *terjadi*.'
        ],
        sudut: [
          'Sebagian besar hal yang kamu cemaskan *tidak* akan terjadi.',
          'Pikiran malam hari sering lebih *gelap* dari kenyataannya.',
          'Tidak semua pertanyaan harus dijawab *sekarang*.'
        ],
        harapan: [
          'Tarik napas dalam-dalam. Besok adalah *halaman* baru.',
          'Pagi akan datang, dan semuanya akan terlihat lebih *kecil*.',
          'Tidurlah. Kamu sudah melakukan yang *terbaik* hari ini.'
        ]
      },
      closers: ['Besok adalah *halaman* baru.', 'Biarkan malam menyimpannya *sampai pagi*.', 'Kamu boleh *berhenti* memikirkannya malam ini.'],
      captions: [
        'Tarik napas dalam-dalam, lepaskan pelan. Besok adalah halaman baru.',
        'Kalau malam ini pikiranmu ramai, taruh di sini dulu. Kita bereskan besok pagi.'
      ],
      tags: ['#overthinking', '#midnightthoughts', '#insomnia', '#selfcare', '#katakata', '#quotesmalam', '#fyp']
    },
    {
      id: 'stoic',
      label: 'Dewasa & Fokus Diri',
      kicker: 'CATATAN DEWASA',
      sub: '— catatan bertumbuh',
      font: 'sans',
      textAnim: 'fadeLine',
      transition: 'tear',
      scenes: ['climbStairs', 'canvasPainter', 'pierFishing', 'cafeReader', 'ledgeContemplation', 'skywardGaze'],
      themes: ['noir', 'paperWhite'],
      weather: ['none', 'stars'],
      keywords: ['tenang', 'bertumbuh', 'disiplin', 'dirimu', 'mengerti'],
      hooks: {
        lembut: [
          'Dewasa adalah saat kamu memilih *tenang* daripada membalas semua hal.',
          'Tidak semua orang harus *mengerti* jalan yang sedang kamu tempuh.',
          'Kamu tidak perlu menjelaskan *dirimu* kepada orang yang memang tidak ingin paham.',
          'Bertumbuh itu sepi, tapi di situlah kamu belajar *mengenal* dirimu.'
        ],
        tegas: [
          'Fokuslah membangun *dirimu*, biarkan hasil yang berbicara nanti.',
          'Berhenti mencari *validasi*. Mulailah mencari kemajuan.',
          'Tidak semua pertengkaran layak *dimenangkan*.',
          'Disiplin akan membawamu ke tempat yang *motivasi* tidak sanggup.'
        ],
        puitis: [
          'Orang dewasa jarang menangis keras, mereka belajar *menghabiskan* malam dengan tenang.',
          'Akar tumbuh paling dalam saat tak seorang pun *melihatnya*.',
          'Diam bukan kalah. Kadang ia hanya cara samudra *menyimpan* kedalamannya.',
          'Aku memilih menjadi *sunyi*, agar langkahku yang berbicara.'
        ]
      },
      stages: {
        luka: [
          'Aku lelah menjelaskan diri kepada orang yang tidak ingin *paham*.',
          'Dulu aku ingin dianggap *hebat*. Sekarang aku hanya ingin tenang.',
          'Semakin dewasa, semakin sedikit orang yang *bertanya* kabar.'
        ],
        sudut: [
          'Tidak semua orang harus *mengerti*. Cukup kamu yang tahu arahmu.',
          'Tenang bukan berarti kalah. Itu tanda kamu sudah *memilih*.',
          'Yang bertumbuh dalam diam sering *sampai* lebih dulu.'
        ],
        harapan: [
          'Terus bangun dirimu. Hasilnya akan *berbicara* sendiri.',
          'Satu langkah disiplin hari ini lebih berarti dari seribu *rencana*.',
          'Suatu hari kamu akan menoleh dan *berterima kasih* pada dirimu hari ini.'
        ]
      },
      closers: ['Biarkan hasil yang *berbicara*.', 'Kamu sedang *bertumbuh*, bukan tertinggal.', 'Tenang adalah bentuk *kekuatan*.'],
      captions: [
        'Kurangi mengeluh, perbanyak bertumbuh dalam diam.',
        'Kamu tidak sedang tertinggal. Kamu sedang membangun sesuatu yang tidak perlu dipamerkan.'
      ],
      tags: ['#mindset', '#pengembangandiri', '#motivasi', '#stoicindonesia', '#dewasa', '#katakata', '#fyp']
    },
    {
      id: 'cinta',
      label: 'Rindu & Melepaskan',
      kicker: 'UNTUK YANG PERGI',
      sub: '— untuk yang pernah ada',
      font: 'serif',
      textAnim: 'blurFocus',
      transition: 'ink',
      scenes: ['forkedPath', 'unsentChat', 'sharedUmbrella', 'kiteRunner', 'emptyChair', 'parkBench', 'busStop', 'trainWait', 'dissolvingEcho'],
      themes: ['rose', 'amber', 'paperWhite'],
      weather: ['leaves', 'rain'],
      keywords: ['rindu', 'pergi', 'rumah', 'melepaskan', 'asing'],
      hooks: {
        lembut: [
          'Terima kasih pernah menjadi *rumah*, meski akhirnya hanya tempat singgah.',
          'Beberapa orang datang bukan untuk *tinggal*, tapi untuk mengajarkan kita cara bertahan.',
          'Aku tidak membencimu. Aku hanya sedang belajar *tidak* mencarimu.',
          'Rindu itu tidak salah. Ia hanya *datang* di waktu yang tidak tepat.'
        ],
        tegas: [
          'Yang pergi tidak perlu *dikejar*. Yang tinggal tidak perlu dipertanyakan.',
          'Berhenti menunggu orang yang tidak pernah *berniat* kembali.',
          'Kamu boleh merindukannya, tapi jangan *menghubunginya*.',
          'Melepaskan bukan kehilangan. Itu cara menyelamatkan *dirimu* sendiri.'
        ],
        puitis: [
          'Kita hanya dua orang yang pernah *dekat*, lalu kembali menjadi asing.',
          'Namamu sudah lama berhenti jadi doaku, tapi masih sering jadi *sunyi* yang kupeluk.',
          'Rindu itu seperti hujan di jendela: tidak diminta, tidak bisa *dihentikan*.',
          'Kenangan kita seperti layangan putus: indah dilihat, tapi tak lagi bisa *kutarik*.'
        ]
      },
      stages: {
        luka: [
          'Aku masih sering membuka percakapan lama yang *tak pernah* kuhapus.',
          'Kamu pergi, tapi kebiasaan mencarimu *tinggal*.',
          'Rindu datang justru saat aku sudah *berhenti* berharap.'
        ],
        sudut: [
          'Tidak semua yang indah harus *dimiliki*.',
          'Beberapa orang memang hanya *singgah* untuk mengajarkan sesuatu.',
          'Merindukan tidak sama dengan harus *kembali*.'
        ],
        harapan: [
          'Suatu hari namanya akan terdengar *biasa* lagi di telingamu.',
          'Kamu akan menemukan *rumah* yang tidak membuatmu merasa sementara.',
          'Dan pada akhirnya, kamu akan baik-baik saja *tanpa* dia.'
        ]
      },
      closers: ['Suatu hari rindu ini akan *ringan*.', 'Terima kasih sudah *pernah* ada.', 'Kamu akan baik-baik saja, *dengan atau tanpa* dia.'],
      captions: [
        'Beberapa pertemuan memang hanya ditakdirkan untuk memberi pelajaran, bukan untuk menetap.',
        'Merindukan seseorang yang sudah pergi itu wajar. Yang penting kamu tetap memilih dirimu sendiri.'
      ],
      tags: ['#quotescinta', '#melepaskan', '#patahhati', '#sajakrindu', '#rindu', '#katakata', '#fyp']
    },
    {
      id: 'berani',
      label: 'Berani Melangkah',
      kicker: 'LANGKAH PERTAMA',
      sub: '— untuk keberanian kecil',
      font: 'sans',
      textAnim: 'spotlight',
      transition: 'tear',
      scenes: ['mirrorSelf', 'openDoor', 'climbStairs', 'morningJog', 'skywardGaze', 'kiteRunner'],
      themes: ['paperWhite', 'emerald', 'midnight'],
      weather: ['none', 'stars', 'leaves'],
      keywords: ['melangkah', 'mulai', 'berani', 'takut', 'siap'],
      hooks: {
        lembut: [
          'Takut itu wajar. Yang penting kamu tetap *melangkah* meski gemetar.',
          'Kamu tidak harus merasa siap. Kamu hanya perlu *mulai*.',
          'Pintu itu tidak akan terbuka sendiri. Tapi kamu bisa mengetuknya *pelan-pelan*.',
          'Satu langkah kecil yang berani lebih baik dari seribu rencana yang *diam*.'
        ],
        tegas: [
          'Berhenti menunggu *siap*. Tidak ada yang pernah benar-benar siap.',
          'Rasa takutmu hanya akan mengecil kalau kamu *menghadapinya*.',
          'Yang kamu hindari hari ini akan jadi *beban* besok.',
          'Berani bukan tidak takut. Berani adalah *tetap jalan* meski takut.'
        ],
        puitis: [
          'Keberanian itu sederhana: *melangkah* masuk sebelum cahaya itu menutup.',
          'Tangga paling tinggi pun dimulai dari satu anak tangga yang *kamu pijak*.',
          'Aku gemetar, tapi *kakiku* sudah memilih arah.',
          'Di balik pintu yang kamu takuti, mungkin ada *versi dirimu* yang sedang menunggu.'
        ]
      },
      stages: {
        luka: [
          'Aku tahu apa yang harus kulakukan, tapi aku terus *menunda*.',
          'Aku terlalu lama berdiri di depan pintu yang *sama*.',
          'Aku takut gagal, jadi aku memilih tidak *mencoba*.'
        ],
        sudut: [
          'Gagal itu pelajaran. Tidak mencoba itu *penyesalan*.',
          'Tidak ada yang merasa siap. Mereka hanya *berani* lebih dulu.',
          'Yang kamu takutkan sering lebih kecil dari yang kamu *bayangkan*.'
        ],
        harapan: [
          'Hari ini, pilih satu langkah kecil. Itu sudah *cukup*.',
          'Melangkahlah. Kamu akan *terkejut* seberapa jauh kamu bisa pergi.',
          'Ketuk pintunya. Cahayanya *sudah* menunggumu.'
        ]
      },
      closers: ['Melangkahlah, meski *gemetar*.', 'Satu langkah kecil hari ini sudah *cukup*.', 'Pintunya *terbuka* untukmu.'],
      captions: [
        'Satu langkah kecil hari ini lebih berarti dari seribu rencana yang tidak pernah dimulai.',
        'Kalau kamu menunggu merasa siap, kamu mungkin tidak akan mulai. Mulailah sambil takut.'
      ],
      tags: ['#motivasi', '#berani', '#mulaisekarang', '#selfreminder', '#semangat', '#katakata', '#fyp']
    },
    {
      id: 'ikhlas',
      label: 'Ikhlas & Merelakan',
      kicker: 'MERELAKAN',
      sub: '— belajar merelakan',
      font: 'serif',
      textAnim: 'blurFocus',
      transition: 'ink',
      scenes: ['forkedPath', 'kiteRunner', 'candleMelt', 'paperPlane', 'lakeRowing', 'emptyChair', 'dissolvingEcho'],
      themes: ['amber', 'paperWhite', 'rose'],
      weather: ['fireflies', 'leaves', 'none'],
      keywords: ['ikhlas', 'melepaskan', 'merelakan', 'pergi', 'genggam'],
      hooks: {
        lembut: [
          'Ikhlas bukan berarti tidak sakit. Ikhlas adalah *berhenti* menggenggam yang sudah pergi.',
          'Yang pergi tidak pernah benar-benar *hilang*. Ia hanya berpindah ke dalam doa.',
          'Tidak apa-apa kalau belum bisa merelakan. *Waktu* akan membantumu.',
          'Melepaskan itu bukan menyerah. Itu cara *mempercayai* bahwa kamu akan baik-baik saja.'
        ],
        tegas: [
          'Berhenti menggenggam sesuatu yang *melukai* tanganmu.',
          'Kamu tidak bisa memperbaiki masa lalu. Tapi kamu bisa *berhenti* memeliharanya.',
          'Yang sudah selesai tidak perlu *diperpanjang* hanya karena kamu belum siap.',
          'Merelakan adalah keputusan, bukan perasaan yang menunggu *datang*.'
        ],
        puitis: [
          'Seperti layangan yang kuserahkan pada angin: aku berhenti menarik, dan *langit* tetap luas.',
          'Lilin tidak kehilangan cahaya saat padam. Ia hanya *beristirahat* dari terang.',
          'Daun yang jatuh tidak menyesal. Ia tahu musim memang harus *berganti*.',
          'Aku melepas genggaman, dan ternyata tanganku *masih* utuh.'
        ]
      },
      stages: {
        luka: [
          'Aku masih menggenggam sesuatu yang sudah lama *pergi*.',
          'Aku sudah tahu harus melepaskan, tapi hatiku belum *setuju*.',
          'Ada yang hilang dari hidupku, dan aku belum tahu cara *merelakannya*.'
        ],
        sudut: [
          'Melepaskan bukan melupakan. Itu hanya berhenti *menyakiti* diri.',
          'Yang pergi memang sudah selesai *tugasnya* dalam hidupmu.',
          'Ikhlas itu proses, bukan *momen* sekali jadi.'
        ],
        harapan: [
          'Suatu hari kamu akan mengingatnya tanpa *sakit*.',
          'Ruang yang kosong itu akan terisi hal yang *lebih* sesuai.',
          'Tanganmu sudah lebih *ringan* dari yang kamu kira.'
        ]
      },
      closers: ['Biarkan ia *pergi* dengan tenang.', 'Dan kamu tetap *utuh*.', 'Langit tetap *luas* untukmu.'],
      captions: [
        'Melepaskan bukan berarti kalah. Kadang itu satu-satunya cara untuk bisa bergerak lagi.',
        'Kalau kamu belum bisa ikhlas hari ini, tidak apa-apa. Pelan-pelan saja, waktu akan membantu.'
      ],
      tags: ['#ikhlas', '#merelakan', '#melepaskan', '#selfhealing', '#quotesindonesia', '#katakata', '#fyp']
    },
    {
      id: 'mulai',
      label: 'Mulai Lagi dari Kecil',
      kicker: 'HARI BARU',
      sub: '— catatan hari baru',
      font: 'sans',
      textAnim: 'fadeLine',
      transition: 'fade',
      scenes: ['morningPlants', 'morningJog', 'openDoor', 'eveningBike', 'climbStairs', 'treeSwing'],
      themes: ['paperWhite', 'emerald'],
      weather: ['leaves', 'none'],
      keywords: ['mulai', 'kecil', 'hari ini', 'pelan', 'bergerak'],
      hooks: {
        lembut: [
          'Mulai dari yang *kecil* tidak membuatmu lambat. Itu membuatmu bertahan.',
          'Hari baru tidak meminta kamu sempurna. Ia hanya meminta kamu *hadir*.',
          'Kamu boleh mulai lagi sebanyak yang kamu *butuhkan*.',
          'Tanaman tidak tumbuh dalam semalam, dan itu *tidak apa-apa*.'
        ],
        tegas: [
          'Berhenti menunggu Senin, bulan baru, atau tahun baru. Mulai *sekarang*.',
          'Yang kamu butuhkan bukan motivasi besar, tapi *kebiasaan* kecil yang konsisten.',
          'Gagal kemarin bukan alasan untuk tidak *mencoba* hari ini.',
          'Satu persen lebih baik setiap hari sudah *cukup* mengubah hidupmu.'
        ],
        puitis: [
          'Pagi selalu datang tanpa menanyakan *kemarin* kita seperti apa.',
          'Benih paling kecil pun percaya pada *tanah* yang gelap.',
          'Setiap fajar adalah surat dari semesta: *mulailah* lagi, pelan saja.',
          'Aku menata ulang hidupku seperti menata *meja* pagi hari: satu per satu.'
        ]
      },
      stages: {
        luka: [
          'Rasanya aku sudah terlalu jauh *tertinggal*.',
          'Aku sudah mencoba berkali-kali dan *gagal*.',
          'Aku tidak tahu harus mulai dari *mana*.'
        ],
        sudut: [
          'Tidak ada kata terlambat untuk *mulai* lagi.',
          'Yang penting bukan seberapa cepat, tapi kamu *tidak* berhenti.',
          'Mulai dari hal paling kecil yang bisa kamu *selesaikan* hari ini.'
        ],
        harapan: [
          'Setahun lagi, kamu akan bersyukur karena *hari ini* kamu mulai.',
          'Pelan tapi pasti, kamu sedang *menuju* ke arah yang benar.',
          'Hari ini, mulai dari satu hal. Itu *cukup*.'
        ]
      },
      closers: ['Hari ini, mulai dari *satu* hal.', 'Kamu belum *terlambat*.', 'Pelan saja, yang penting *bergerak*.'],
      captions: [
        'Kamu tidak perlu mengubah seluruh hidupmu hari ini. Cukup mulai dari satu hal kecil.',
        'Awal yang kecil tetaplah awal. Dan awal selalu lebih baik daripada menunggu.'
      ],
      tags: ['#mulailagi', '#motivasi', '#progres', '#selfreminder', '#semangatpagi', '#katakata', '#fyp']
    },
    {
      id: 'sendiri',
      label: 'Sendiri, tapi Utuh',
      kicker: 'SENDIRI, TAPI UTUH',
      sub: '— catatan sunyi',
      font: 'serif',
      textAnim: 'blurFocus',
      transition: 'erase',
      scenes: ['nightRide', 'unsentChat', 'parkBench', 'cafeReader', 'ledgeContemplation', 'porchGuitar', 'busStop', 'skywardGaze'],
      themes: ['midnight', 'noir', 'paperWhite'],
      weather: ['stars', 'none'],
      keywords: ['sendiri', 'sunyi', 'utuh', 'cukup', 'kesepian'],
      hooks: {
        lembut: [
          'Sendiri bukan berarti kesepian. Kadang itu satu-satunya cara *mendengar* dirimu sendiri.',
          'Kamu boleh berjalan sendirian, asal tidak *meninggalkan* dirimu di belakang.',
          'Tidak apa-apa tidak punya banyak teman. Yang penting *kamu* ada untuk dirimu.',
          'Ada kedamaian yang hanya bisa ditemukan saat kamu berhenti *mencari* keramaian.'
        ],
        tegas: [
          'Lebih baik sendiri dan *utuh* daripada ramai tapi pura-pura.',
          'Berhenti memaksa masuk ke tempat yang tidak *menginginkan* kamu.',
          'Kamu tidak kurang. Mereka saja yang belum cukup *dewasa* untuk memahami.',
          'Jangan takut sendirian. Takutlah kehilangan *dirimu* demi diterima.'
        ],
        puitis: [
          'Aku duduk di bangku kosong itu, dan ternyata *kesepian* pun bisa menjadi teman.',
          'Bulan tak pernah meminta ditemani. Ia tetap *bersinar* sendirian.',
          'Sunyi bukan musuhku. Ia hanya tamu lama yang *belajar* kukenal.',
          'Di kedai kopi ini, aku bercakap dengan *diriku* sendiri, dan akhirnya akur.'
        ]
      },
      stages: {
        luka: [
          'Aku merasa semua orang punya *tempat*, kecuali aku.',
          'Ramai di sekelilingku, tapi aku tetap merasa *sendirian*.',
          'Aku mulai terbiasa tidak ditanya *kabar*.'
        ],
        sudut: [
          'Sendiri itu bukan hukuman. Kadang itu *ruang* untuk bertumbuh.',
          'Tidak semua orang pantas diberi *akses* ke hatimu.',
          'Kamu lebih lengkap dari yang kamu *kira*.'
        ],
        harapan: [
          'Orang yang tepat akan datang saat kamu sudah *utuh*.',
          'Kamu akan menemukan *tempatmu*. Tidak harus hari ini.',
          'Sampai saat itu, kamu *cukup* untuk dirimu sendiri.'
        ]
      },
      closers: ['Kamu sudah *cukup* untuk dirimu.', 'Sendiri, tapi *utuh*.', 'Dan kamu tetap *berharga*.'],
      captions: [
        'Tidak semua yang sendirian itu kesepian. Beberapa hanya sedang mengenal dirinya lebih dalam.',
        'Kalau hari ini kamu merasa sendirian, ingat: kamu masih punya dirimu, dan itu bukan hal kecil.'
      ],
      tags: ['#sendiri', '#selflove', '#selfreminder', '#quotesindonesia', '#healing', '#katakata', '#fyp']
    }
  ];

  // V6.0: pembuka video & jeda dramatis per mood
  const MOOD_EXTRAS = {
    healing: { delay: 0.8, intro: 'fade' },
    hollow: { delay: 1.5, intro: 'fade' },
    midnight: { delay: 1.3, intro: 'fade' },
    stoic: { delay: 0.7, intro: 'wipe' },
    cinta: { delay: 1.2, intro: 'fade' },
    berani: { delay: 0.6, intro: 'wipe' },
    ikhlas: { delay: 1.2, intro: 'fade' },
    mulai: { delay: 0.5, intro: 'wipe' },
    sendiri: { delay: 1.2, intro: 'fade' }
  };

  // olah satu kalimat pengalaman pengguna menjadi kutipan (pola sudut pandang "aku")
  const STORY_FRAMES = {
    tegas: [
      'Tapi aku *memilih* untuk tidak berhenti di sini.',
      'Dan mulai hari ini aku berhenti *menyalahkan* diriku.',
      'Dan aku *tidak* akan membiarkannya menentukan segalanya.'
    ],
    puitis: [
      'Mungkin begitulah cara *hati* belajar pulang.',
      'Seperti hujan yang akhirnya *reda* tanpa diminta.',
      'Tapi pagi selalu tahu cara *kembali*.'
    ]
  };

  const ACCENT_STOPWORDS = new Set([
    'dengan', 'karena', 'supaya', 'sebuah', 'bahwa', 'tetapi', 'walaupun', 'semua', 'sedang', 'sering',
    'selalu', 'ketika', 'seperti', 'sekarang', 'dirimu', 'bukan', 'hanya', 'tidak', 'tetap', 'harus',
    'dalam', 'untuk', 'akan', 'sudah', 'masih', 'belum', 'pernah', 'orang', 'sendiri', 'sendirian',
    'sekali', 'banyak', 'semoga', 'seperti', 'padahal', 'memang'
  ]);

  const PRESETS = [
    {
      name: 'Memeluk Lutut Kertas Putih',
      desc: 'Pose duduk memeluk lutut dengan arsiran pensil hangat',
      config: {
        engine: 'kneelingSolitude',
        theme: 'paperWhite',
        animPosX: 0,
        animPosY: 2,
        animScale: 100,
        fontFamily: 'serif',
        textAnim: 'blurFocus',
        textAlign: 'center',
        textPosX: 0,
        textPosY: 20,
        marginX: 12,
        fontSize: 32,
        lineHeight: 1.32,
        letterSpacing: 0.2,
        blockGap: 14,
        overlayDim: 6,
        showGlassCard: false,
        showDivider: true,
        topKicker: 'RUANG SUNYI',
        mainQuote: 'Ada fase di mana kita hanya butuh *diam*, bukan karena marah, tapi karena terlalu lelah.',
        subQuote: '— catatan harian'
      }
    },
    {
      name: 'Menatap Langit Noir',
      desc: 'Siluet menengadah menatap langit di atas latar gelap',
      config: {
        engine: 'skywardGaze',
        theme: 'noir',
        animPosX: 0,
        animPosY: 2,
        animScale: 100,
        fontFamily: 'sans',
        textAnim: 'blurFocus',
        textAlign: 'center',
        textPosX: 0,
        textPosY: 20,
        marginX: 12,
        fontSize: 32,
        lineHeight: 1.32,
        letterSpacing: 0.2,
        blockGap: 14,
        overlayDim: 16,
        showGlassCard: false,
        showDivider: true,
        topKicker: 'HARAPAN BARU',
        mainQuote: 'Terkadang yang kamu butuhkan bukan jawaban, tapi *ruang* untuk bernapas.',
        subQuote: '— menatap ke atas'
      }
    },
    {
      name: 'Duduk di Tepi Dusk',
      desc: 'Pose duduk melamun di tepi langkan dengan nuansa senja',
      config: {
        engine: 'ledgeContemplation',
        theme: 'amber',
        animPosX: -4,
        animPosY: 3,
        animScale: 100,
        fontFamily: 'serif',
        textAnim: 'fadeLine',
        textAlign: 'left',
        textPosX: 0,
        textPosY: 19,
        marginX: 12,
        fontSize: 33,
        lineHeight: 1.34,
        letterSpacing: 0.2,
        blockGap: 14,
        overlayDim: 20,
        showGlassCard: false,
        showDivider: true,
        topKicker: 'SENJA & JEDA',
        mainQuote: 'Tenangkan pikiranmu. Tidak semua hal harus *selesai* malam ini juga.',
        subQuote: '— midnight journal'
      }
    },
    {
      name: 'Kejar Layangan Kertas Putih',
      desc: 'Figur anak berlari mengejar layangan di atas kertas bersih',
      config: {
        engine: 'kiteRunner',
        theme: 'paperWhite',
        animPosX: 0,
        animPosY: 0,
        animScale: 100,
        fontFamily: 'sans',
        textAnim: 'blurFocus',
        textAlign: 'center',
        textPosX: 0,
        textPosY: 20,
        marginX: 12,
        fontSize: 32,
        lineHeight: 1.32,
        letterSpacing: 0.2,
        blockGap: 14,
        overlayDim: 6,
        showGlassCard: false,
        showDivider: true,
        topKicker: 'PROGRES PELAN',
        mainQuote: 'Tidak apa-apa berjalan *pelan*, asal kamu tidak berhenti melangkah.',
        subQuote: '— catatan harian'
      }
    },
    {
      name: 'Hollow House Noir',
      desc: 'Siluet menunduk & rumah hampa di latar hitam',
      config: {
        engine: 'hollowScribble',
        theme: 'noir',
        animPosX: 0,
        animPosY: 0,
        animScale: 100,
        fontFamily: 'sans',
        textAnim: 'blurFocus',
        textAlign: 'center',
        textPosX: 0,
        textPosY: 22,
        marginX: 12,
        fontSize: 32,
        lineHeight: 1.32,
        letterSpacing: 0.2,
        blockGap: 14,
        overlayDim: 18,
        showGlassCard: false,
        showDivider: true,
        topKicker: 'SILENT THOUGHTS',
        mainQuote: 'Di luar terlihat *utuh*, padahal di dalam sedang merapikan serpihan sendirian.',
        subQuote: '— catatan yang tak terucap'
      }
    },
    {
      name: 'Langkah di Tengah Hujan',
      desc: 'Figur payung berjalan di tengah rintik hujan tenang',
      config: {
        engine: 'rainWalk',
        theme: 'midnight',
        animPosX: 0,
        animPosY: 0,
        animScale: 100,
        fontFamily: 'sans',
        textAnim: 'fadeLine',
        textAlign: 'center',
        textPosX: 0,
        textPosY: 21,
        marginX: 12,
        fontSize: 33,
        lineHeight: 1.32,
        letterSpacing: 0.2,
        blockGap: 16,
        overlayDim: 20,
        showGlassCard: false,
        showDivider: true,
        topKicker: 'JEDA & LELAH',
        mainQuote: 'Terkadang yang kamu butuhkan bukan jawaban, tapi *ruang* untuk bernapas.',
        subQuote: '— catatan tengah malam'
      }
    },
    {
      name: 'Lilin Tulisan Tangan',
      desc: 'Lilin meleleh, teks ditulis pensil dengan garis bawah aksen',
      config: {
        engine: 'candleMelt',
        theme: 'amber',
        weather: 'fireflies',
        weatherIntensity: 45,
        wobble: 40,
        storyMode: true,
        underlineAccent: true,
        animPosX: 0,
        animPosY: 2,
        animScale: 100,
        fontFamily: 'hand',
        textAnim: 'handwrite',
        textAlign: 'center',
        textPosX: 0,
        textPosY: 19,
        marginX: 12,
        fontSize: 34,
        lineHeight: 1.28,
        letterSpacing: 0.2,
        blockGap: 14,
        overlayDim: 18,
        showGlassCard: false,
        showDivider: false,
        topKicker: 'SATU CAHAYA KECIL',
        mainQuote: 'Tidak semua yang padam itu *selesai*, ada yang hanya sedang beristirahat.',
        subQuote: '— catatan malam'
      }
    },
    {
      name: 'Pintu Terbuka Senja',
      desc: 'Pintu terbuka dengan cahaya hangat dan daun berguguran',
      config: {
        engine: 'openDoor',
        theme: 'paperWhite',
        weather: 'leaves',
        weatherIntensity: 40,
        wobble: 35,
        storyMode: true,
        underlineAccent: true,
        animPosX: 0,
        animPosY: 2,
        animScale: 100,
        fontFamily: 'serif',
        textAnim: 'blurFocus',
        textAlign: 'center',
        textPosX: 0,
        textPosY: 19,
        marginX: 12,
        fontSize: 32,
        lineHeight: 1.32,
        letterSpacing: 0.2,
        blockGap: 14,
        overlayDim: 8,
        showGlassCard: false,
        showDivider: true,
        topKicker: 'JALAN BARU',
        mainQuote: 'Kadang yang kamu tunggu bukan *kesempatan*, tapi keberanian untuk melangkah masuk.',
        subQuote: '— untuk diri sendiri'
      }
    },
    {
      name: 'Berseri: Lilin 3 Kutipan',
      desc: 'Tiga kutipan beruntun, transisi kertas disobek, lilin padam di akhir',
      config: {
        engine: 'candleMelt',
        theme: 'amber',
        weather: 'fireflies',
        weatherIntensity: 40,
        wobble: 40,
        storyMode: true,
        underlineAccent: true,
        loopDuration: 20,
        multiQuote: true,
        quoteTransition: 'tear',
        extraQuotes: [
          { text: 'Kamu tidak harus *kuat* setiap hari.', sub: '', engine: 'same' },
          { text: 'Pelan-pelan saja, kamu masih *di sini*.', sub: '— catatan malam', engine: 'same' }
        ],
        animPosX: 0,
        animPosY: 2,
        animScale: 100,
        fontFamily: 'hand',
        textAnim: 'handwrite',
        textAlign: 'center',
        textPosX: 0,
        textPosY: 19,
        marginX: 12,
        fontSize: 34,
        lineHeight: 1.28,
        letterSpacing: 0.2,
        blockGap: 14,
        overlayDim: 18,
        showGlassCard: false,
        showDivider: false,
        topKicker: 'TIGA CAHAYA KECIL',
        mainQuote: 'Tidak semua orang harus *mengerti* jalanmu.',
        subQuote: ''
      }
    },
    {
      name: 'Berseri: Layangan Putus',
      desc: 'Kejar layangan, benang putus, lalu menatap langit. Tinta menyebar antar kutipan',
      config: {
        engine: 'kiteRunner',
        theme: 'paperWhite',
        weather: 'none',
        wobble: 40,
        storyMode: true,
        underlineAccent: true,
        loopDuration: 20,
        multiQuote: true,
        quoteTransition: 'ink',
        extraQuotes: [
          { text: 'Ada yang *pergi* supaya kamu belajar berdiri sendiri.', sub: '', engine: 'same' },
          { text: 'Dan langit tetap *luas* untuk yang mau menengok.', sub: '— setelah semuanya', engine: 'same' }
        ],
        animPosX: 0,
        animPosY: 2,
        animScale: 100,
        fontFamily: 'serif',
        textAnim: 'blurFocus',
        textAlign: 'center',
        textPosX: 0,
        textPosY: 19,
        marginX: 12,
        fontSize: 32,
        lineHeight: 1.32,
        letterSpacing: 0.2,
        blockGap: 14,
        overlayDim: 8,
        showGlassCard: false,
        showDivider: true,
        topKicker: 'YANG TERLEPAS',
        mainQuote: 'Kamu pernah berlari sekuat tenaga mengejar *sesuatu*.',
        subQuote: ''
      }
    },
    {
      name: 'Bunga yang Mekar',
      desc: 'Biji jadi bunga. Hitam putih, lalu warna tumpah saat mekar dan hari bergeser ke senja',
      config: {
        engine: 'growingPlant',
        theme: 'paperWhite',
        weather: 'none',
        wobble: 35,
        storyMode: true,
        underlineAccent: true,
        loopDuration: 15,
        multiQuote: false,
        timeJourney: 'pagiSenja',
        emoMode: 'object',
        emoAt: 72,
        emoColor: '#e5484d',
        animPosX: 0,
        animPosY: 2,
        animScale: 105,
        fontFamily: 'serif',
        textAnim: 'blurFocus',
        textAlign: 'center',
        textPosX: 0,
        textPosY: 19,
        marginX: 12,
        fontSize: 32,
        lineHeight: 1.32,
        letterSpacing: 0.2,
        blockGap: 14,
        overlayDim: 8,
        showGlassCard: false,
        showDivider: true,
        topKicker: 'MEKAR PELAN',
        mainQuote: 'Kamu tidak terlambat, kamu sedang *tumbuh* dengan caramu sendiri.',
        subQuote: ''
      }
    }
  ];

  const DEFAULT_STATE = {
    aspectRatio: '9:16',
    loopDuration: 15,
    motionSpeed: 1.0,
    engine: 'kiteRunner',
    theme: 'paperWhite',
    animPosX: 0,
    animPosY: 0,
    animScale: 100,
    overlayDim: 8,
    enableAudio: false,
    audioVolume: 45,
    scribbleDensity: 75,
    scribbleThreshold: 68,
    scribbleInvert: false,
    topicId: 'healing',
    topKicker: 'PROGRES PELAN',
    mainQuote: 'Tidak apa-apa berjalan *pelan*, asal kamu tidak berhenti melangkah.',
    subQuote: '— catatan harian',
    fontFamily: 'sans',
    textAnim: 'blurFocus',
    textAlign: 'center',
    textPosX: 0,
    textPosY: 20,
    marginX: 12,
    fontSize: 32,
    lineHeight: 1.32,
    letterSpacing: 0.2,
    blockGap: 14,
    watermarkText: '@riz.studio',
    showText: true,
    showDivider: true,
    showGlassCard: false,
    showGrain: true,
    loopFadeOut: true,
    showSafeZone: false,
    wobble: 35,
    weather: 'none',
    weatherIntensity: 60,
    underlineAccent: true,
    audioMode: 'auto',
    storyMode: true,
    multiQuote: false,
    quoteTransition: 'tear',
    introFx: 'fade',
    introDur: 1,
    textDelay: 0,
    moodTone: 'campur',
    captionCta: true,
    captionHashtags: true,
    userStory: '',
    // V6.3: kamera sinematik, variasi adegan, kejutan kecil, tokoh tetap
    cameraMode: 'off',
    cameraStrength: 50,
    cameraShake: false,
    flipH: false,
    timeOfDay: 'asli',
    surprise: 'off',
    surpriseCount: 1,
    surpriseSeed: 7,
    surpriseAt: 40,
    variantAll: true,
    charOn: false,
    charScarf: true,
    charHat: 'none',
    charGlasses: false,
    charColor: '#e5484d',
    charBag: false,
    charTint: true,
    // V6.3: latar tambahan (auto mengikuti seed variasi)
    backdrop: 'auto',
    backdropSeed: 0,
    // V6.4: perjalanan waktu & warna emosi
    timeJourney: 'off',
    emoMode: 'off',
    emoAt: 70,
    emoColor: '#e5484d',
    // V6.5: teks menyatu dengan adegan & serial episode
    textFx: 'off',
    textFxAt: 72,
    episodeOn: false,
    episodeNo: 1,
    episodeTotal: 3,
    episodeLabel: 'Bagian',
    episodePos: 'topLeft',
    episodeNext: true,
    // V6.6: paket 7 hari
    weekTopic: 'campur',
    weekFx: true,
    weekEpisode: false,
    extraQuotes: [
      { text: 'Kamu tidak harus *kuat* setiap hari.', sub: '', engine: 'same' },
      { text: 'Pelan-pelan saja, kamu masih *di sini*.', sub: '', engine: 'same' }
    ],
    // V6.8: urutan adegan (slot 0 = kutipan utama) dan bobot durasi relatif.
    storyboardOrder: [0, 1, 2, 3],
    storyboardWeights: [3, 2, 2, 2],
    voiceOverVolume: 100,
    voiceOverOffset: 0,
    // V6.9: narasi ikut terdengar di pratinjau, warna teks, dan kualitas ekspor
    voiceOverSync: true,
    textColor: 'auto',
    accentColor: 'auto',
    exportMbps: 10
  };

  const BACKDROPS = ['auto', 'none', 'hills', 'clouds', 'moon', 'sun', 'wires', 'city', 'frames', 'clock', 'shelf'];

  let state = loadState();
  let dragTargetMode = 'text'; // 'text' | 'anim'

  const canvas = document.getElementById('studioCanvas');
  const ctx = canvas.getContext('2d');
  const canvasFrame = document.getElementById('canvasFrame');
  const safeZoneOverlay = document.getElementById('safeZoneOverlay');
  const snapGuideX = document.getElementById('snapGuideX');
  const snapGuideY = document.getElementById('snapGuideY');
  const previewMeta = document.getElementById('previewMeta');
  const recordStatus = document.getElementById('recordStatus');
  const recordProgress = document.getElementById('recordProgress');
  const recordLabel = document.getElementById('recordLabel');

  function onEl(id, event, handler) {
    const el = document.getElementById(id);
    if (el) el.addEventListener(event, handler);
    return el;
  }

  function setVal(id, prop, val) {
    const el = document.getElementById(id);
    if (el) el[prop] = val;
  }

  // V5.7: efek gambar tangan (wobble) & pembangkit angka acak deterministik
  let wobbleStep = 0;
  let wobbleAmt = 0;

  function hash2(a, b, c) {
    const x = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
    return x - Math.floor(x);
  }

  function clamp01(v) {
    return Math.min(1, Math.max(0, v));
  }

  // V5.8: easing & penanda babak untuk Mode Cerita
  function easeIO(t) {
    const x = clamp01(t);
    return x * x * (3 - 2 * x);
  }

  function seg(n, a, b) {
    return easeIO((n - a) / (b - a));
  }

  const STORY_ENGINES = new Set([
    'kiteRunner',
    'rainWalk',
    'candleMelt',
    'emptyChair',
    'openDoor',
    'parkBench',
    'busStop',
    'paperPlane',
    'fireworksGaze',
    'growingPlant',
    'nightRide',
    'mirrorSelf',
    'forkedPath',
    'unsentChat',
    'sharedUmbrella',
    'lanternRelease',
    'paperBoat'
  ]);

  function storyOn(engine) {
    return Boolean(state.storyMode) && STORY_ENGINES.has(engine);
  }

  // jarak tempuh latar: berhenti perlahan saat tokoh berhenti berlari
  function storyTravel(n) {
    if (n < 0.4) return n;
    const u = clamp01((n - 0.4) / 0.1);
    return 0.4 + 0.1 * (u - (u * u) / 2);
  }

  function normalizeExtraQuotes(list) {
    if (!Array.isArray(list)) return [];
    return list.slice(0, 3).map((q) => ({
      text: q && typeof q.text === 'string' ? q.text.slice(0, 220) : '',
      sub: q && typeof q.sub === 'string' ? q.sub.slice(0, 90) : '',
      engine: q && typeof q.engine === 'string' ? q.engine : 'same'
    }));
  }

  function normalizeStoryboardSettings(target) {
    const orderIn = Array.isArray(target.storyboardOrder) ? target.storyboardOrder : [];
    const order = [];
    orderIn.forEach((value) => {
      const n = Number(value);
      if (Number.isInteger(n) && n >= 0 && n <= 3 && !order.includes(n)) order.push(n);
    });
    [0, 1, 2, 3].forEach((n) => { if (!order.includes(n)) order.push(n); });
    target.storyboardOrder = order;

    const defaults = [3, 2, 2, 2];
    const input = Array.isArray(target.storyboardWeights) ? target.storyboardWeights : [];
    target.storyboardWeights = defaults.map((fallback, i) => {
      const n = Number(input[i]);
      return Number.isFinite(n) ? Math.max(1, Math.min(10, Math.round(n))) : fallback;
    });
    const volume = Number(target.voiceOverVolume);
    target.voiceOverVolume = Number.isFinite(volume) ? Math.max(0, Math.min(150, volume)) : 100;
    const offset = Number(target.voiceOverOffset);
    target.voiceOverOffset = Number.isFinite(offset) ? Math.max(0, Math.min(30, offset)) : 0;
    target.voiceOverSync = target.voiceOverSync !== false;
    const hexOk = (v) => /^#[0-9a-f]{6}$/i.test(String(v || ''));
    target.textColor = hexOk(target.textColor) ? String(target.textColor).toLowerCase() : 'auto';
    target.accentColor = hexOk(target.accentColor) ? String(target.accentColor).toLowerCase() : 'auto';
    target.exportMbps = [6, 10, 14].includes(Number(target.exportMbps)) ? Number(target.exportMbps) : 10;
    return target;
  }

  function ensureOwnExtraQuotes() {
    state.extraQuotes = normalizeExtraQuotes(state.extraQuotes);
    normalizeStoryboardSettings(state);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // V5.8: getaran per garis. Tiap goresan bergeser sendiri (seperti digambar ulang tiap 1/8 detik)
  const HATCH_ENGINES = new Set([
    'customImageScribble',
    'hollowScribble',
    'shatteredFacade',
    'heavyBurden',
    'dissolvingEcho',
    'pencilSketch',
    'kneelingSolitude',
    'skywardGaze',
    'wearyStride',
    'ledgeContemplation'
  ]);
  const LINE_WOBBLE_NAMES = [
    'beginPath',
    'moveTo',
    'lineTo',
    'bezierCurveTo',
    'quadraticCurveTo',
    'arc',
    'ellipse',
    'strokeRect'
  ];
  let lineWobbleOn = false;

  function installLineWobble(amp, step) {
    if (lineWobbleOn || !(amp > 0)) return;
    lineWobbleOn = true;
    const o = {};
    LINE_WOBBLE_NAMES.forEach((n) => {
      o[n] = ctx[n].bind(ctx);
    });
    let id = 0;
    let vi = 0;
    let ox = 0;
    let oy = 0;
    const fresh = () => {
      id += 1;
      vi = 0;
      ox = (hash2(id, 1.3, step) - 0.5) * 2 * amp;
      oy = (hash2(id, 2.7, step + 41) - 0.5) * 2 * amp;
    };
    const jx = () => {
      vi += 1;
      return ox + (hash2(id, vi, step + 11) - 0.5) * amp * 0.7;
    };
    const jy = () => oy + (hash2(vi, id, step + 23) - 0.5) * amp * 0.7;

    ctx.beginPath = () => {
      fresh();
      o.beginPath();
    };
    ctx.moveTo = (x, y) => o.moveTo(x + jx(), y + jy());
    ctx.lineTo = (x, y) => o.lineTo(x + jx(), y + jy());
    ctx.bezierCurveTo = (a, b, c, d, e, f) =>
      o.bezierCurveTo(a + ox, b + oy, c + ox, d + oy, e + jx(), f + jy());
    ctx.quadraticCurveTo = (a, b, c, d) => o.quadraticCurveTo(a + ox, b + oy, c + jx(), d + jy());
    ctx.arc = (x, y, r, a0, a1, ccw) => o.arc(x + ox, y + oy, r, a0, a1, ccw);
    ctx.ellipse = (x, y, rx, ry, rot, a0, a1, ccw) => o.ellipse(x + ox, y + oy, rx, ry, rot, a0, a1, ccw);
    ctx.strokeRect = (x, y, rw, rh) => {
      fresh();
      o.strokeRect(
        x + ox,
        y + oy,
        rw + (hash2(id, 5, step) - 0.5) * amp,
        rh + (hash2(id, 6, step) - 0.5) * amp
      );
    };
  }

  function removeLineWobble() {
    if (!lineWobbleOn) return;
    LINE_WOBBLE_NAMES.forEach((n) => {
      delete ctx[n];
    });
    lineWobbleOn = false;
  }

  function mulberry32(seed) {
    return function () {
      let t = (seed += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // =========================================================================
  // MESIN KONVERSI RASTER -> ARSIRAN PENSIL BERKUALITAS TINGGI (TERSTRUKTUR)
  // =========================================================================
  function convertCanvasToPencilStrokes(sourceCanvas, options = {}) {
    const sw = sourceCanvas.width;
    const sh = sourceCanvas.height;
    const sctx = sourceCanvas.getContext('2d');
    const imgData = sctx.getImageData(0, 0, sw, sh).data;

    const luma = new Float32Array(sw * sh);
    for (let i = 0; i < sw * sh; i++) {
      const r = imgData[i * 4];
      const g = imgData[i * 4 + 1];
      const b = imgData[i * 4 + 2];
      const a = imgData[i * 4 + 3] / 255;
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      luma[i] = lum * a + (1 - a);
    }

    const density = options.density ?? 0.75;
    const threshold = options.threshold ?? 0.68;
    const invert = Boolean(options.invert);
    const maxStrokes = options.maxStrokes ?? 950;
    const rand = mulberry32(options.seed ?? 202611);

    const getDarkness = (x, y) => {
      const ix = Math.min(sw - 1, Math.max(0, Math.floor(x)));
      const iy = Math.min(sh - 1, Math.max(0, Math.floor(y)));
      const v = luma[iy * sw + ix];
      return invert ? v : 1 - v;
    };

    const getSobel = (x, y) => {
      const ix = Math.min(sw - 2, Math.max(1, Math.floor(x)));
      const iy = Math.min(sh - 2, Math.max(1, Math.floor(y)));
      const tl = luma[(iy - 1) * sw + (ix - 1)];
      const tc = luma[(iy - 1) * sw + ix];
      const tr = luma[(iy - 1) * sw + (ix + 1)];
      const ml = luma[iy * sw + (ix - 1)];
      const mr = luma[iy * sw + (ix + 1)];
      const bl = luma[(iy + 1) * sw + (ix - 1)];
      const bc = luma[(iy + 1) * sw + ix];
      const br = luma[(iy + 1) * sw + (ix + 1)];

      const gx = -tl - 2 * ml - bl + tr + 2 * mr + br;
      const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
      return {
        mag: Math.min(1, Math.hypot(gx, gy) * 0.65),
        dir: Math.atan2(gy, gx) + Math.PI / 2
      };
    };

    const contourStrokes = [];
    const hatchStrokes = [];
    const crossStrokes = [];

    const edgeStep = Math.max(2, Math.round(3.6 - density * 1.4));
    for (let gy = 2; gy < sh - 2; gy += edgeStep) {
      for (let gx = 2; gx < sw - 2; gx += edgeStep) {
        const sob = getSobel(gx, gy);
        const dark = getDarkness(gx, gy);
        if (sob.mag < 0.16 && dark < 0.25) continue;
        if (sob.mag < 0.14) continue;

        const pts = [];
        let cx = gx;
        let cy = gy;
        let angle = sob.dir;
        const steps = 18;
        const stepLen = 1.35;

        for (let s = 0; s < steps; s++) {
          pts.push([(cx / sw - 0.5) * 2, (cy / sh - 0.5) * 2]);
          const nextSob = getSobel(cx, cy);
          if (nextSob.mag < 0.11) break;

          let targetAngle = nextSob.dir;
          const diff = Math.atan2(Math.sin(targetAngle - angle), Math.cos(targetAngle - angle));
          if (Math.abs(diff) > Math.PI / 2) {
            targetAngle += Math.PI;
          }
          angle = angle * 0.45 + targetAngle * 0.55 + (rand() - 0.5) * 0.15;
          cx += Math.cos(angle) * stepLen;
          cy += Math.sin(angle) * stepLen;
          if (cx < 1 || cx >= sw - 1 || cy < 1 || cy >= sh - 1) break;
        }

        if (pts.length >= 4) {
          const avgY = pts.reduce((acc, p) => acc + p[1], 0) / pts.length;
          contourStrokes.push({ pts, layer: 'outline', avgY });
        }
      }
    }

    const shadeStep = Math.max(2, Math.round(4.4 - density * 2.1));
    const minDarkThreshold = Math.max(0.14, 0.72 - threshold * 0.68);

    for (let gy = 2; gy < sh - 2; gy += shadeStep) {
      for (let gx = 2; gx < sw - 2; gx += shadeStep) {
        const sx = gx + (rand() - 0.5) * shadeStep * 0.7;
        const sy = gy + (rand() - 0.5) * shadeStep * 0.7;
        const dark = getDarkness(sx, sy);
        if (dark < minDarkThreshold) continue;

        const pts = [];
        let cx = sx;
        let cy = sy;
        const baseAngle = -0.78 + (rand() - 0.5) * 0.16;
        const maxLen = Math.round(7 + dark * 13);

        for (let s = 0; s < maxLen; s++) {
          pts.push([(cx / sw - 0.5) * 2, (cy / sh - 0.5) * 2]);
          const nx = cx + Math.cos(baseAngle) * 1.45;
          const ny = cy + Math.sin(baseAngle) * 1.45;
          if (nx < 1 || nx >= sw - 1 || ny < 1 || ny >= sh - 1) break;
          if (getDarkness(nx, ny) < minDarkThreshold * 0.85) break;
          cx = nx;
          cy = ny;
        }

        if (pts.length >= 3) {
          const avgY = pts.reduce((acc, p) => acc + p[1], 0) / pts.length;
          hatchStrokes.push({ pts, layer: 'hatch', avgY });
        }
      }
    }

    const deepThreshold = Math.max(0.45, minDarkThreshold + 0.24);
    for (let gy = 3; gy < sh - 3; gy += shadeStep + 1) {
      for (let gx = 3; gx < sw - 3; gx += shadeStep + 1) {
        const sx = gx + (rand() - 0.5) * 1.5;
        const sy = gy + (rand() - 0.5) * 1.5;
        const dark = getDarkness(sx, sy);
        if (dark < deepThreshold) continue;

        const pts = [];
        let cx = sx;
        let cy = sy;
        const crossAngle = 0.78 + (rand() - 0.5) * 0.16;
        const maxLen = Math.round(6 + dark * 10);

        for (let s = 0; s < maxLen; s++) {
          pts.push([(cx / sw - 0.5) * 2, (cy / sh - 0.5) * 2]);
          const nx = cx + Math.cos(crossAngle) * 1.45;
          const ny = cy + Math.sin(crossAngle) * 1.45;
          if (nx < 1 || nx >= sw - 1 || ny < 1 || ny >= sh - 1) break;
          if (getDarkness(nx, ny) < deepThreshold * 0.88) break;
          cx = nx;
          cy = ny;
        }

        if (pts.length >= 3) {
          const avgY = pts.reduce((acc, p) => acc + p[1], 0) / pts.length;
          crossStrokes.push({ pts, layer: 'deep', avgY });
        }
      }
    }

    contourStrokes.sort((a, b) => a.avgY - b.avgY);
    hatchStrokes.sort((a, b) => a.avgY - b.avgY);
    crossStrokes.sort((a, b) => a.avgY - b.avgY);

    const cLimit = Math.round(maxStrokes * 0.42);
    const hLimit = Math.round(maxStrokes * 0.36);
    const dLimit = Math.round(maxStrokes * 0.22);

    const selectedContours = contourStrokes.slice(0, cLimit);
    const selectedHatches = hatchStrokes.slice(0, hLimit);
    const selectedCross = crossStrokes.slice(0, dLimit);

    return {
      strokes: [...selectedContours, ...selectedHatches, ...selectedCross],
      aspect: sw / sh
    };
  }

  // =========================================================================
  // GENERATOR 9 TEMPLATE ILUSTRASI FIGUR PENSIL ARSIR
  // =========================================================================
  function buildBuiltinTemplateSketch(templateId) {
    const w = 220;
    const h = 240;
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const c = off.getContext('2d');

    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, w, h);

    if (templateId === 'hollowScribble') {
      const bodyGrad = c.createLinearGradient(0, 105, 0, 235);
      bodyGrad.addColorStop(0, '#18181b');
      bodyGrad.addColorStop(1, '#52525b');
      c.fillStyle = bodyGrad;
      c.beginPath();
      c.moveTo(32, 236);
      c.bezierCurveTo(34, 155, 58, 128, 92, 120);
      c.lineTo(128, 120);
      c.bezierCurveTo(162, 128, 186, 155, 188, 236);
      c.closePath();
      c.fill();

      c.strokeStyle = '#ffffff';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(68, 175);
      c.quadraticCurveTo(64, 205, 66, 236);
      c.moveTo(152, 175);
      c.quadraticCurveTo(156, 205, 154, 236);
      c.stroke();

      c.fillStyle = '#09090b';
      c.beginPath();
      c.ellipse(110, 74, 34, 42, 0, 0, Math.PI * 2);
      c.fill();

      c.fillStyle = '#ffffff';
      c.beginPath();
      c.moveTo(92, 68);
      c.lineTo(110, 50);
      c.lineTo(128, 68);
      c.lineTo(124, 68);
      c.lineTo(124, 88);
      c.lineTo(96, 88);
      c.lineTo(96, 68);
      c.closePath();
      c.fill();

      c.strokeStyle = '#09090b';
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(89, 70);
      c.lineTo(110, 48);
      c.lineTo(131, 70);
      c.moveTo(104, 88);
      c.lineTo(104, 134);
      c.moveTo(114, 88);
      c.lineTo(114, 146);
      c.stroke();
    } else if (templateId === 'shatteredFacade') {
      const shade = c.createLinearGradient(60, 30, 175, 220);
      shade.addColorStop(0, '#09090b');
      shade.addColorStop(0.55, '#3f3f46');
      shade.addColorStop(1, '#71717a');
      c.fillStyle = shade;

      c.beginPath();
      c.moveTo(45, 236);
      c.bezierCurveTo(48, 170, 65, 142, 84, 126);
      c.bezierCurveTo(64, 106, 60, 62, 86, 40);
      c.bezierCurveTo(108, 22, 138, 32, 146, 56);
      c.lineTo(148, 70);
      c.lineTo(162, 86);
      c.lineTo(149, 91);
      c.lineTo(154, 99);
      c.lineTo(149, 105);
      c.lineTo(151, 114);
      c.bezierCurveTo(146, 122, 132, 124, 122, 121);
      c.bezierCurveTo(124, 142, 154, 154, 172, 236);
      c.closePath();
      c.fill();

      c.strokeStyle = '#ffffff';
      c.lineWidth = 3.2;
      c.beginPath();
      c.moveTo(112, 30);
      c.lineTo(118, 64);
      c.lineTo(104, 88);
      c.lineTo(116, 116);
      c.lineTo(102, 152);
      c.lineTo(115, 198);
      c.moveTo(118, 64);
      c.lineTo(142, 74);
      c.moveTo(104, 88);
      c.lineTo(74, 98);
      c.stroke();
    } else if (templateId === 'heavyBurden') {
      c.fillStyle = '#18181b';
      c.beginPath();
      c.arc(86, 64, 26, 0, Math.PI * 2);
      c.arc(112, 56, 30, 0, Math.PI * 2);
      c.arc(136, 68, 24, 0, Math.PI * 2);
      c.arc(98, 76, 24, 0, Math.PI * 2);
      c.fill();

      const bodyGrad = c.createLinearGradient(50, 95, 170, 220);
      bodyGrad.addColorStop(0, '#27272a');
      bodyGrad.addColorStop(1, '#52525b');
      c.fillStyle = bodyGrad;
      c.beginPath();
      c.moveTo(52, 215);
      c.bezierCurveTo(44, 165, 64, 118, 102, 114);
      c.arc(124, 122, 20, -Math.PI * 0.8, Math.PI * 0.4);
      c.bezierCurveTo(156, 128, 174, 164, 164, 215);
      c.closePath();
      c.fill();

      c.strokeStyle = '#ffffff';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(92, 146);
      c.quadraticCurveTo(118, 172, 152, 168);
      c.stroke();

      c.strokeStyle = '#18181b';
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(36, 216);
      c.lineTo(184, 216);
      c.stroke();
    } else if (templateId === 'dissolvingEcho') {
      c.fillStyle = '#a1a1aa';
      c.beginPath();
      c.ellipse(92, 68, 22, 26, -0.1, 0, Math.PI * 2);
      c.moveTo(64, 236);
      c.bezierCurveTo(68, 152, 76, 108, 96, 104);
      c.lineTo(114, 104);
      c.lineTo(106, 236);
      c.fill();

      const mainGrad = c.createLinearGradient(85, 45, 145, 235);
      mainGrad.addColorStop(0, '#09090b');
      mainGrad.addColorStop(1, '#3f3f46');
      c.fillStyle = mainGrad;
      c.beginPath();
      c.ellipse(122, 66, 23, 27, 0.12, 0, Math.PI * 2);
      c.fill();

      c.beginPath();
      c.moveTo(86, 236);
      c.bezierCurveTo(92, 150, 102, 104, 122, 100);
      c.bezierCurveTo(142, 102, 152, 148, 148, 236);
      c.closePath();
      c.fill();

      c.strokeStyle = '#ffffff';
      c.lineWidth = 3.2;
      for (let y = 55; y <= 210; y += 16) {
        c.beginPath();
        c.moveTo(42, y);
        c.lineTo(96 + (y % 20), y - 4);
        c.stroke();
      }
    } else if (templateId === 'kneelingSolitude') {
      // Pose 1 Baru: Duduk Memeluk Lutut (Arsir Pensil)
      const grad = c.createLinearGradient(55, 80, 165, 220);
      grad.addColorStop(0, '#09090b');
      grad.addColorStop(0.55, '#27272a');
      grad.addColorStop(1, '#52525b');
      c.fillStyle = grad;

      // Punggung melengkung & kaki tertekuk
      c.beginPath();
      c.moveTo(56, 212);
      c.bezierCurveTo(44, 158, 66, 108, 102, 106);
      c.bezierCurveTo(132, 106, 154, 134, 162, 182);
      c.quadraticCurveTo(166, 206, 146, 212);
      c.closePath();
      c.fill();

      // Kepala menunduk bertumpu di lutut
      c.fillStyle = '#09090b';
      c.beginPath();
      c.ellipse(126, 98, 23, 25, 0.35, 0, Math.PI * 2);
      c.fill();

      // Garis lipatan lutut & lengan memeluk
      c.strokeStyle = '#ffffff';
      c.lineWidth = 3.2;
      c.beginPath();
      c.moveTo(116, 126);
      c.quadraticCurveTo(128, 162, 114, 208);
      c.moveTo(92, 148);
      c.quadraticCurveTo(124, 158, 146, 146);
      c.stroke();

      // Garis lantai tipis
      c.strokeStyle = '#18181b';
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(32, 214);
      c.lineTo(188, 214);
      c.stroke();
    } else if (templateId === 'skywardGaze') {
      // Pose 2 Baru: Menengadah Menatap Langit (Arsir Pensil)
      const bodyGrad = c.createLinearGradient(55, 95, 165, 236);
      bodyGrad.addColorStop(0, '#18181b');
      bodyGrad.addColorStop(1, '#52525b');
      c.fillStyle = bodyGrad;

      // Bahu & dada sedikit membusung
      c.beginPath();
      c.moveTo(42, 236);
      c.bezierCurveTo(46, 164, 70, 128, 104, 122);
      c.lineTo(132, 124);
      c.bezierCurveTo(162, 136, 178, 170, 182, 236);
      c.closePath();
      c.fill();

      // Leher & wajah profil mendongak ke atas kanan
      c.fillStyle = '#09090b';
      c.beginPath();
      c.moveTo(98, 126);
      c.lineTo(106, 92);
      c.lineTo(126, 96);
      c.lineTo(122, 128);
      c.closePath();
      c.fill();

      c.beginPath();
      c.ellipse(116, 72, 26, 32, -0.45, 0, Math.PI * 2);
      c.fill();

      // Sorot garis cahaya halus dari sudut kanan atas
      c.strokeStyle = '#3f3f46';
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(192, 24);
      c.lineTo(138, 62);
      c.moveTo(202, 48);
      c.lineTo(146, 80);
      c.stroke();
    } else if (templateId === 'wearyStride') {
      // Pose 3 Baru: Berjalan Membungkuk Pelan (Arsir Pensil)
      const coatGrad = c.createLinearGradient(50, 75, 165, 226);
      coatGrad.addColorStop(0, '#09090b');
      coatGrad.addColorStop(0.6, '#3f3f46');
      coatGrad.addColorStop(1, '#71717a');
      c.fillStyle = coatGrad;

      // Mantel panjang tertiup angin ke belakang
      c.beginPath();
      c.moveTo(94, 86);
      c.bezierCurveTo(128, 86, 144, 122, 148, 184);
      c.lineTo(126, 188);
      c.lineTo(134, 224);
      c.lineTo(120, 224);
      c.lineTo(108, 186);
      c.lineTo(88, 224);
      c.lineTo(74, 224);
      c.lineTo(86, 184);
      c.bezierCurveTo(64, 176, 52, 152, 58, 114);
      c.closePath();
      c.fill();

      // Kepala menunduk melangkah ke kanan
      c.fillStyle = '#09090b';
      c.beginPath();
      c.ellipse(126, 66, 21, 24, 0.32, 0, Math.PI * 2);
      c.fill();

      // Garis lipatan mantel
      c.strokeStyle = '#ffffff';
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(104, 108);
      c.quadraticCurveTo(96, 144, 82, 174);
      c.stroke();

      c.strokeStyle = '#18181b';
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(34, 225);
      c.lineTo(186, 225);
      c.stroke();
    } else if (templateId === 'ledgeContemplation') {
      // Pose 4 Baru: Duduk di Tepi Langkan / Tebing (Arsir Pensil)
      // Balok langkan di kiri bawah
      const ledgeGrad = c.createLinearGradient(25, 145, 125, 236);
      ledgeGrad.addColorStop(0, '#27272a');
      ledgeGrad.addColorStop(1, '#52525b');
      c.fillStyle = ledgeGrad;
      c.fillRect(24, 148, 96, 88);

      // Figur duduk di tepi menghadap kanan
      c.fillStyle = '#09090b';
      c.beginPath();
      c.ellipse(98, 72, 20, 23, 0.18, 0, Math.PI * 2);
      c.fill();

      // Tubuh & kaki menjuntai ke bawah
      c.beginPath();
      c.moveTo(76, 148);
      c.bezierCurveTo(74, 114, 84, 96, 102, 96);
      c.bezierCurveTo(116, 98, 118, 124, 116, 148);
      c.lineTo(148, 148);
      c.quadraticCurveTo(156, 150, 154, 166);
      c.lineTo(146, 214);
      c.lineTo(132, 214);
      c.lineTo(136, 166);
      c.lineTo(76, 166);
      c.closePath();
      c.fill();

      // Garis tepi langkan terang
      c.strokeStyle = '#ffffff';
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(24, 148);
      c.lineTo(116, 148);
      c.stroke();
    } else {
      // Broken Silhouette (Default Sketsa)
      const grad = c.createLinearGradient(0, 35, 0, 235);
      grad.addColorStop(0, '#18181b');
      grad.addColorStop(1, '#52525b');
      c.fillStyle = grad;

      c.beginPath();
      c.ellipse(112, 68, 30, 38, -0.08, 0, Math.PI * 2);
      c.fill();

      c.beginPath();
      c.moveTo(36, 236);
      c.bezierCurveTo(40, 152, 66, 124, 110, 122);
      c.bezierCurveTo(154, 124, 180, 152, 184, 236);
      c.closePath();
      c.fill();

      c.fillStyle = '#ffffff';
      c.beginPath();
      c.moveTo(110, 198);
      c.bezierCurveTo(84, 178, 84, 150, 100, 150);
      c.bezierCurveTo(106, 150, 110, 156, 110, 160);
      c.bezierCurveTo(110, 156, 114, 150, 120, 150);
      c.bezierCurveTo(136, 150, 136, 178, 110, 198);
      c.fill();

      c.strokeStyle = '#09090b';
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(110, 158);
      c.lineTo(106, 170);
      c.lineTo(114, 182);
      c.lineTo(109, 198);
      c.stroke();
    }

    return convertCanvasToPencilStrokes(off, {
      density: 0.82,
      threshold: 0.72,
      invert: false,
      maxStrokes: 880,
      seed: templateId.length * 911
    });
  }

  const BUILTIN_SKETCH_CACHE = {
    hollowScribble: buildBuiltinTemplateSketch('hollowScribble'),
    shatteredFacade: buildBuiltinTemplateSketch('shatteredFacade'),
    heavyBurden: buildBuiltinTemplateSketch('heavyBurden'),
    dissolvingEcho: buildBuiltinTemplateSketch('dissolvingEcho'),
    pencilSketch: buildBuiltinTemplateSketch('pencilSketch'),
    kneelingSolitude: buildBuiltinTemplateSketch('kneelingSolitude'),
    skywardGaze: buildBuiltinTemplateSketch('skywardGaze'),
    wearyStride: buildBuiltinTemplateSketch('wearyStride'),
    ledgeContemplation: buildBuiltinTemplateSketch('ledgeContemplation')
  };

  // =========================================================================
  // KONVERSI GAMBAR UNGGAHAN PENGGUNA
  // =========================================================================
  let uploadedImageEl = null;
  let customScribbleData = null;
  let projectImageBlob = null;
  let projectImageName = '';

  // Foto pucat/berkontras rendah tidak menghasilkan tepi dan arsiran, sehingga sketsa kosong.
  // Fungsi ini merentangkan kecerahan (persentil 2%-98%) sebelum sketsa dibuat.
  function stretchContrast(canvas) {
    const c = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const n = w * h;
    const img = c.getImageData(0, 0, w, h);
    const d = img.data;
    const lum = new Uint8Array(n);
    const hist = new Uint32Array(256);
    for (let i = 0; i < n; i++) {
      const a = d[i * 4 + 3] / 255;
      const l = (0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]) * a + 255 * (1 - a);
      const v = Math.max(0, Math.min(255, Math.round(l)));
      lum[i] = v;
      hist[v]++;
    }
    const percentile = (p) => {
      const target = p * n;
      let acc = 0;
      for (let v = 0; v < 256; v++) {
        acc += hist[v];
        if (acc >= target) return v;
      }
      return 255;
    };
    const lo = percentile(0.02);
    const hi = percentile(0.98);
    if (hi - lo < 16) return; // sudah kontras, atau gambar hampir satu warna: jangan diubah
    const scale = 255 / (hi - lo);
    for (let i = 0; i < n; i++) {
      const v = Math.max(0, Math.min(255, (lum[i] - lo) * scale));
      d[i * 4] = v;
      d[i * 4 + 1] = v;
      d[i * 4 + 2] = v;
      d[i * 4 + 3] = 255;
    }
    c.putImageData(img, 0, 0);
  }

  function processImageToScribble(img) {
    if (!img) return;
    const sampleSize = 210;
    const off = document.createElement('canvas');
    const aspect = img.width / img.height;
    let sw = sampleSize;
    let sh = sampleSize;
    if (aspect > 1) {
      sh = Math.max(60, Math.round(sampleSize / aspect));
    } else {
      sw = Math.max(60, Math.round(sampleSize * aspect));
    }
    off.width = sw;
    off.height = sh;
    const octx = off.getContext('2d');
    octx.drawImage(img, 0, 0, sw, sh);
    stretchContrast(off);

    const density = Number(state.scribbleDensity) / 100;
    const threshold = Number(state.scribbleThreshold) / 100;

    lastPausedSig = '';
    customScribbleData = convertCanvasToPencilStrokes(off, {
      density,
      threshold,
      invert: Boolean(state.scribbleInvert),
      maxStrokes: Math.round(520 + density * 580),
      seed: 202611
    });
    markMediaDirty();
  }

  // =========================================================================
  // HELPER POSISI & SKALA ANIMASI (BERLAKU DI SEMUA TEMPLATE)
  // =========================================================================
  function getAnimTransform(w, h, baseCenterXRatio = 0.5, baseCenterYRatio = 0.60) {
    const scaleFactor = Number(state.animScale || 100) / 100;
    const offsetX = w * (Number(state.animPosX || 0) / 100);
    const offsetY = h * (Number(state.animPosY || 0) / 100);
    return {
      cx: w * baseCenterXRatio + offsetX,
      cy: h * baseCenterYRatio + offsetY,
      scale: scaleFactor,
      offsetX,
      offsetY
    };
  }

  // =========================================================================
  // DESAIN PENSIL SATU GARIS (SINGLE-STROKE LINE PENCIL)
  // =========================================================================
  function drawSketchLinePencil(tipX, tipY, theme, alpha, lwScale) {
    if (tipX === null || tipY === null) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(tipX, tipY);
    ctx.rotate(-0.68);

    const s = lwScale * 0.56;
    const lineColor = theme.isLight ? '#18181b' : '#f8fafc';

    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 1.6 * lwScale;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(34 * s, -7.2 * s);
    ctx.lineTo(154 * s, -7.2 * s);
    ctx.arc(154 * s, 0, 7.2 * s, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(34 * s, 7.2 * s);
    ctx.closePath();

    ctx.moveTo(13 * s, -2.7 * s);
    ctx.lineTo(13 * s, 2.7 * s);

    ctx.moveTo(34 * s, 0);
    ctx.lineTo(142 * s, 0);

    ctx.moveTo(142 * s, -7.2 * s);
    ctx.lineTo(142 * s, 7.2 * s);

    ctx.moveTo(148 * s, -7.2 * s);
    ctx.lineTo(148 * s, 7.2 * s);

    ctx.stroke();
    ctx.restore();
  }

  // RENDERER SKETSA PENSIL TERPADU
  function renderPencilSketchData(sketchData, cx, cy, drawW, drawH, theme, phase, normT, lwScale, isCustomImage = false) {
    const strokes = sketchData.strokes;
    const total = strokes.length;
    if (total === 0) return;

    const revealP = Math.min(1, normT / 0.92);
    const loopFade = state.loopFadeOut && normT > 0.93 ? Math.max(0.2, 1 - (normT - 0.93) / 0.07) : 1;

    const exactStrokeIdx = revealP * total;
    const visibleStrokes = Math.min(total, Math.ceil(exactStrokeIdx));

    let activeTipX = null;
    let activeTipY = null;

    const colOutline = theme.isLight ? 'rgba(12, 12, 15, 0.88)' : 'rgba(248, 250, 252, 0.86)';
    const colHatch = theme.isLight ? 'rgba(24, 24, 28, 0.56)' : 'rgba(226, 232, 240, 0.50)';
    const colDeep = theme.isLight ? 'rgba(10, 10, 12, 0.78)' : 'rgba(248, 250, 252, 0.74)';

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const breathY = Math.sin(phase) * 0.008 * drawH;

    for (let s = 0; s < visibleStrokes; s++) {
      const st = strokes[s];
      const pts = st.pts;
      const isLastDrawing = s === visibleStrokes - 1 && revealP < 0.998;
      const subProgress = isLastDrawing ? exactStrokeIdx - Math.floor(exactStrokeIdx) : 1;
      const ptCount = Math.max(2, Math.ceil(pts.length * subProgress));

      if (st.layer === 'outline') {
        ctx.strokeStyle = colOutline;
        ctx.lineWidth = (isCustomImage ? 1.85 : 1.95) * lwScale;
        ctx.globalAlpha = loopFade;
      } else if (st.layer === 'deep') {
        ctx.strokeStyle = colDeep;
        ctx.lineWidth = (isCustomImage ? 1.65 : 1.75) * lwScale;
        ctx.globalAlpha = loopFade;
      } else {
        ctx.strokeStyle = colHatch;
        ctx.lineWidth = (isCustomImage ? 1.35 : 1.45) * lwScale;
        ctx.globalAlpha = loopFade;
      }

      ctx.beginPath();
      for (let i = 0; i < ptCount; i++) {
        const jAmt = wobbleAmt * drawW * 0.006;
        const jx = jAmt
          ? (hash2(s, 0.5, wobbleStep) - 0.5) * jAmt * 2 + (hash2(s, i + 1, wobbleStep) - 0.5) * jAmt * 0.6
          : 0;
        const jy = jAmt
          ? (hash2(s, 1.5, wobbleStep + 91) - 0.5) * jAmt * 2 + (hash2(i + 1, s, wobbleStep + 7) - 0.5) * jAmt * 0.6
          : 0;
        const px = cx + pts[i][0] * (drawW * 0.5) + jx;
        const py = cy + pts[i][1] * (drawH * 0.5) + breathY + jy;

        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);

        if (isLastDrawing && i === ptCount - 1) {
          activeTipX = px;
          activeTipY = py;
        }
      }
      ctx.stroke();
    }

    if (revealP < 0.998) {
      drawSketchLinePencil(activeTipX, activeTipY, theme, 0.95 * loopFade, lwScale);
    }

    ctx.restore();
  }

  function renderCustomImageScribble(w, h, theme, phase, normT) {
    drawBaseGradient(w, h, theme, phase);

    const tf = getAnimTransform(w, h, 0.5, 0.60);
    const lwScale = (w / 1080) * Math.max(0.65, Math.sqrt(tf.scale));

    if (!customScribbleData || customScribbleData.strokes.length === 0) {
      ctx.save();
      ctx.fillStyle = theme.inkSecondary;
      ctx.font = getFontString(500, Math.round(28 * (w / 1080)));
      ctx.textAlign = 'center';
      ctx.fillText('Unggah gambar di panel kiri untuk memulai sketsa pensil', tf.cx, tf.cy);
      ctx.restore();
      return;
    }

    const boxSize = Math.min(w * 0.86, h * 0.58) * tf.scale;
    const drawW = customScribbleData.aspect >= 1 ? boxSize : boxSize * customScribbleData.aspect;
    const drawH = customScribbleData.aspect >= 1 ? boxSize / customScribbleData.aspect : boxSize;

    renderPencilSketchData(customScribbleData, tf.cx, tf.cy, drawW, drawH, theme, phase, normT, lwScale, true);
  }

  // PARTICLE POOLS
  const pencilDustSeeds = Array.from({ length: 24 }, (_, i) => ({
    x: (((i * 47) % 100) / 100 - 0.5) * 0.60,
    y: (((i * 83) % 100) / 100 - 0.5) * 0.60,
    size: 1.2 + (i % 3) * 0.7,
    driftX: 0.03 + (i % 5) * 0.015,
    driftY: -0.04 - (i % 4) * 0.018,
    phase: (i * 1.13) % (Math.PI * 2)
  }));

  const shatterShardSeeds = Array.from({ length: 10 }, (_, i) => {
    const rand = mulberry32(550 + i);
    return {
      x: (rand() - 0.5) * 0.28,
      y: -0.18 + rand() * 0.28,
      vx: (rand() - 0.5) * 0.14,
      vy: 0.10 + rand() * 0.20,
      rot: (rand() - 0.5) * 1.2,
      size: 0.022 + rand() * 0.024,
      phase: rand() * Math.PI * 2
    };
  });

  // =========================================================================
  // HELPER MENGGAMBAR FIGUR GARIS MINIMALIS ESTETIK (ORGANIC LINE ART)
  // =========================================================================
  function drawGroundLine(cx, y, s, width = 165) {
    ctx.beginPath();
    ctx.moveTo(cx - width * s, y);
    ctx.quadraticCurveTo(cx, y - 2.5 * s, cx + width * s, y);
    ctx.stroke();

    ctx.save();
    ctx.globalAlpha *= 0.32;
    ctx.beginPath();
    ctx.moveTo(cx - width * 0.65 * s, y + 7 * s);
    ctx.lineTo(cx + width * 0.65 * s, y + 7 * s);
    ctx.stroke();
    ctx.restore();
  }

  function drawAtmosphericMotes(cx, cy, s, phase, normT, theme) {
    ctx.save();
    ctx.fillStyle = theme.accent;
    for (let i = 0; i < 8; i++) {
      const p = (normT + i * 0.13) % 1;
      const mx = cx + Math.sin(phase * 1.5 + i * 1.9) * (95 + i * 8) * s;
      const my = cy + (0.45 - p) * 190 * s;
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.35;
      ctx.beginPath();
      ctx.arc(mx, my, (1.1 + (i % 2) * 0.6) * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawLineHuman(x, y, s, opts = {}) {
    const {
      headR = 11.5,
      torsoLen = 36,
      lean = 0,
      headTilt = 0,
      leftLeg = 0.2,
      rightLeg = -0.2,
      leftKnee = 0.1,
      rightKnee = 0.1,
      leftArm = 0.3,
      rightArm = -0.3,
      leftElbow = 0.2,
      rightElbow = 0.2,
      scarfWave = null,
      hairWave = null,
      bag = false,
      shadowY = null
    } = opts;

    if (shadowY !== null) {
      ctx.save();
      ctx.globalAlpha *= 0.22;
      ctx.beginPath();
      ctx.ellipse(x, shadowY, 16 * s, 2.6 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const neckX = x + Math.sin(lean) * torsoLen * s;
    const neckY = y - Math.cos(lean) * torsoLen * s;
    const headX = neckX + Math.sin(lean + headTilt) * (headR + 3.5) * s;
    const headY = neckY - Math.cos(lean + headTilt) * (headR + 3.5) * s;

    ctx.beginPath();
    ctx.arc(headX, headY, headR * s, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.globalAlpha *= 0.32;
    ctx.beginPath();
    ctx.arc(headX + 0.8 * s, headY - 0.6 * s, headR * 1.04 * s, 0.2, Math.PI * 1.65);
    ctx.stroke();
    ctx.restore();

    if (hairWave !== null) {
      ctx.beginPath();
      ctx.moveTo(headX - headR * 0.7 * s, headY - headR * 0.4 * s);
      ctx.quadraticCurveTo(
        headX - (headR + 10) * s,
        headY + Math.sin(hairWave) * 4 * s,
        headX - (headR + 16) * s,
        headY + (4 + Math.cos(hairWave) * 5) * s
      );
      ctx.stroke();
    }

    const midSpineX = (x + neckX) * 0.5 - Math.sin(lean) * 2.5 * s;
    const midSpineY = (y + neckY) * 0.5;
    ctx.beginPath();
    ctx.moveTo(neckX, neckY);
    ctx.quadraticCurveTo(midSpineX, midSpineY, x, y);
    ctx.stroke();

    const thighL = 21 * s;
    const shinL = 21 * s;
    const drawOrganicLimb = (startX, startY, ang1, ang2, len1, len2) => {
      const jx = startX + Math.sin(ang1) * len1;
      const jy = startY + Math.cos(ang1) * len1;
      const ex = jx + Math.sin(ang1 + ang2) * len2;
      const ey = jy + Math.cos(ang1 + ang2) * len2;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.quadraticCurveTo(jx, jy, ex, ey);
      ctx.stroke();
      return { jx, jy, ex, ey };
    };

    drawOrganicLimb(x, y, leftLeg, leftKnee, thighL, shinL);
    drawOrganicLimb(x, y, rightLeg, rightKnee, thighL, shinL);

    const shoulderX = neckX + Math.sin(lean) * 4.5 * s;
    const shoulderY = neckY + Math.cos(lean) * 4.5 * s;
    const upperArm = 17 * s;
    const foreArm = 17 * s;

    const leftHand = drawOrganicLimb(shoulderX, shoulderY, leftArm, leftElbow, upperArm, foreArm);
    const rightHand = drawOrganicLimb(shoulderX, shoulderY, rightArm, rightElbow, upperArm, foreArm);

    if (scarfWave !== null) {
      ctx.beginPath();
      ctx.moveTo(neckX, neckY + 2 * s);
      ctx.bezierCurveTo(
        neckX - 12 * s,
        neckY + (3 + Math.sin(scarfWave) * 5) * s,
        neckX - 24 * s,
        neckY + (1 - Math.cos(scarfWave) * 6) * s,
        neckX - 36 * s,
        neckY + (4 + Math.sin(scarfWave + 1) * 7) * s
      );
      ctx.stroke();
    }

    // Tas: bawaan adegan, atau tas selempang tokoh (dari V6.3) yang berwarna ciri khas
    const heroBag = Boolean(state.charOn && state.charBag);
    if (bag || heroBag) {
      ctx.save();
      if (heroBag) {
        const bagCol = /^#[0-9a-f]{6}$/i.test(String(state.charColor)) ? state.charColor : '#e5484d';
        ctx.strokeStyle = bagCol;
        ctx.fillStyle = bagCol;
      }
      ctx.beginPath();
      ctx.moveTo(shoulderX, shoulderY);
      ctx.lineTo(x - 9 * s, y - 3 * s);
      ctx.stroke();
      if (heroBag) ctx.fillRect(x - 15 * s, y - 3 * s, 11 * s, 13 * s);
      ctx.strokeRect(x - 15 * s, y - 3 * s, 11 * s, 13 * s);
      ctx.restore();
    }

    if (state.charOn) drawCharacterMarks(headX, headY, neckX, neckY, s, headR, lean + headTilt, lean);

    return { headX, headY, neckX, neckY, hipX: x, hipY: y, leftHand, rightHand };
  }

  function setupLineScene(w, h, theme, normT, baseYRatio = 0.72) {
    const adjustedRatio = h > w ? baseYRatio : 0.62;
    const tf = getAnimTransform(w, h, 0.5, adjustedRatio);
    const s = (Math.min(w, h) / 450) * tf.scale;
    const lw = Math.max(1.35, 2.05 * (w / 1080) * Math.max(0.72, Math.sqrt(tf.scale)));
    const loopFade = state.loopFadeOut && normT > 0.93 ? Math.max(0.15, 1 - (normT - 0.93) / 0.07) : 1;

    ctx.save();
    ctx.strokeStyle = theme.inkPrimary;
    ctx.fillStyle = theme.inkPrimary;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = 0.9 * loopFade;

    drawAtmosphericMotes(tf.cx, tf.cy - 20 * s, s, normT * Math.PI * 2, normT, theme);

    return { tf, s, lw, loopFade };
  }

  // =========================================================================
  // 20 RENDERER ADEGAN GARIS BERGERAK
  // =========================================================================

  // 1. KEJAR LAYANGAN
  function renderKiteRunner(w, h, theme, phase, normT) {
    drawBaseGradient(w, h, theme, phase);
    const { tf, s } = setupLineScene(w, h, theme, normT, 0.72);

    // V5.8 Mode Cerita: berlari -> benang putus -> berhenti menatap layangan pergi
    const story = storyOn('kiteRunner');
    const snapT = 0.42;
    const runAmp = story ? 1 - seg(normT, 0.38, 0.5) : 1;
    const travel = story ? storyTravel(normT) : normT;
    const tension = story && normT < snapT ? seg(normT, 0.28, snapT) : 0;

    const groundY = tf.cy + 56 * s;
    const runCycle = phase * 3.5;
    const bobY = Math.abs(Math.sin(runCycle)) * 6.5 * s * runAmp;
    const strideShift = Math.sin(phase * 1.5) * 10 * s * runAmp;

    ctx.save();
    ctx.globalAlpha *= 0.25;
    for (let c = 0; c < 2; c++) {
      const cloudX = tf.cx - 120 * s + (((c * 165 - normT * 90) % 280 + 280) % 280) * s;
      const cloudY = tf.cy - 125 * s + c * 22 * s;
      ctx.beginPath();
      ctx.moveTo(cloudX - 24 * s, cloudY);
      ctx.quadraticCurveTo(cloudX - 10 * s, cloudY - 11 * s, cloudX + 4 * s, cloudY - 3 * s);
      ctx.quadraticCurveTo(cloudX + 16 * s, cloudY - 10 * s, cloudX + 28 * s, cloudY);
      ctx.stroke();
    }
    ctx.restore();

    drawGroundLine(tf.cx, groundY, s, 165);

    for (let i = 0; i < 7; i++) {
      const gx = tf.cx - 145 * s + (((i * 48 - travel * 260) % 290 + 290) % 290) * s;
      const sway = Math.sin(phase * 4 + i) * 4.5 * s;
      ctx.beginPath();
      ctx.moveTo(gx, groundY);
      ctx.quadraticCurveTo(gx - 2 * s, groundY - 5 * s, gx - 4 * s + sway, groundY - 9 * s);
      ctx.moveTo(gx, groundY);
      ctx.quadraticCurveTo(gx + 2 * s, groundY - 4 * s, gx + 5 * s + sway, groundY - 7 * s);
      ctx.stroke();
    }

    const runnerX = tf.cx - 38 * s + strideShift;
    const rs = Math.sin(runCycle) * runAmp;
    const person = drawLineHuman(runnerX, groundY - 39 * s - bobY, s * 0.9, {
      lean: 0.26 * runAmp + 0.03 * (1 - runAmp),
      headTilt: -0.18 - 0.42 * (1 - runAmp),
      hairWave: phase * 6,
      shadowY: groundY,
      leftLeg: rs * 0.68,
      rightLeg: -rs * 0.68,
      leftKnee: Math.max(0.05, -rs) * 0.85,
      rightKnee: Math.max(0.05, rs) * 0.85,
      leftArm: -0.9 * runAmp - 0.2 * (1 - runAmp) + rs * 0.22,
      rightArm: 0.55 * runAmp + 0.1 * (1 - runAmp) - rs * 0.38,
      leftElbow: -0.45,
      rightElbow: -0.65
    });

    const baseKX = tf.cx + 82 * s + Math.sin(phase * 2) * 15 * s;
    const baseKY = tf.cy - 118 * s + Math.cos(phase * 2.5) * 11 * s;
    let kiteX = baseKX;
    let kiteY = baseKY;
    let kiteTilt = 0.36 + Math.sin(phase * 2) * 0.16;
    let kiteScale = 1;
    let kiteAlpha = 1;
    const snapped = story && normT >= snapT;
    if (tension > 0) kiteX += Math.sin(normT * 520) * 2.4 * s * tension;
    if (snapped) {
      const u = (normT - snapT) / (1 - snapT);
      const ue = easeIO(u);
      kiteX = baseKX + ue * 88 * s + Math.sin(u * 9) * 8 * s * (1 - u);
      kiteY = baseKY - ue * 70 * s + Math.cos(u * 7) * 6 * s;
      kiteScale = 1 - ue * 0.58;
      kiteTilt = 0.36 + u * 1.9 + Math.sin(u * 11) * 0.25;
      kiteAlpha = 1 - ue * 0.35;
    }

    if (!snapped) {
      const sag = (20 + Math.sin(phase * 3.5) * 5) * (1 - 0.85 * tension);
      ctx.beginPath();
      ctx.moveTo(person.leftHand.ex, person.leftHand.ey);
      ctx.quadraticCurveTo(
        (person.leftHand.ex + kiteX) * 0.5,
        (person.leftHand.ey + kiteY) * 0.5 + sag * s,
        kiteX,
        kiteY
      );
      ctx.stroke();
    } else {
      // benang putus: ujung di tangan jatuh lemas, ekor benang ikut terbang
      const dropU = easeIO((normT - snapT) / 0.25);
      const hx = person.leftHand.ex;
      const hy = person.leftHand.ey;
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.quadraticCurveTo(
        hx + 22 * s,
        hy + (-14 + dropU * 22) * s,
        hx + (34 - dropU * 10) * s + Math.sin(phase * 5) * 3 * s * (1 - dropU),
        hy + (-40 + dropU * 70) * s
      );
      ctx.stroke();

      ctx.save();
      ctx.globalAlpha *= 0.8 * kiteAlpha;
      ctx.beginPath();
      ctx.moveTo(kiteX, kiteY);
      ctx.quadraticCurveTo(
        kiteX - 22 * s * kiteScale,
        kiteY + 46 * s * kiteScale,
        kiteX - 70 * s * kiteScale + Math.sin(phase * 4) * 6 * s,
        kiteY + 86 * s * kiteScale
      );
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.globalAlpha *= kiteAlpha;
    ctx.translate(kiteX, kiteY);
    ctx.rotate(kiteTilt);
    ctx.scale(kiteScale, kiteScale);
    ctx.lineWidth /= kiteScale;
    ctx.strokeStyle = theme.accent;
    ctx.beginPath();
    ctx.moveTo(0, -23 * s);
    ctx.lineTo(17 * s, 0);
    ctx.lineTo(0, 27 * s);
    ctx.lineTo(-17 * s, 0);
    ctx.closePath();
    ctx.moveTo(0, -23 * s);
    ctx.lineTo(0, 27 * s);
    ctx.moveTo(-17 * s, 0);
    ctx.lineTo(17 * s, 0);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, 27 * s);
    ctx.bezierCurveTo(
      Math.sin(phase * 5) * 13 * s,
      43 * s,
      -Math.sin(phase * 5) * 15 * s,
      58 * s,
      Math.cos(phase * 5) * 11 * s,
      74 * s
    );
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  // 2. LANGKAH DI TENGAH HUJAN
  function renderRainWalk(w, h, theme, phase, normT) {
    drawBaseGradient(w, h, theme, phase);
    const { tf, s } = setupLineScene(w, h, theme, normT, 0.72);

    // V5.8 Mode Cerita: hujan deras -> mereda & tokoh berhenti -> payung menutup, cahaya muncul
    const story = storyOn('rainWalk');
    const rainK = story ? 1 - seg(normT, 0.34, 0.66) : 1;
    const walkAmp = story ? 1 - seg(normT, 0.52, 0.64) : 1;
    const umb = story ? 1 - seg(normT, 0.62, 0.74) : 1;
    const rayK = story ? seg(normT, 0.7, 0.86) : 0;

    const groundY = tf.cy + 58 * s;
    const walkCycle = phase * 2;
    const ws = Math.sin(walkCycle) * walkAmp;
    const bobY = Math.abs(Math.sin(walkCycle)) * 3.2 * s * walkAmp;
    const swayX = Math.sin(phase) * 6 * s * walkAmp;

    drawGroundLine(tf.cx, groundY, s, 165);

    const person = drawLineHuman(tf.cx - 8 * s + swayX, groundY - 40 * s - bobY, s * 0.96, {
      lean: 0.08 * walkAmp + 0.01 * (1 - walkAmp),
      headTilt: 0.1 - 0.52 * (1 - walkAmp),
      scarfWave: phase * 3.5,
      shadowY: groundY,
      leftLeg: ws * 0.36,
      rightLeg: -ws * 0.36,
      leftKnee: Math.max(0, -ws) * 0.38,
      rightKnee: Math.max(0, ws) * 0.38,
      leftArm: -0.65 + (1 - umb) * 0.5,
      rightArm: 0.18 + ws * 0.16,
      leftElbow: -0.78,
      rightElbow: -0.2
    });

    const poleK = 0.38 + 0.62 * umb;
    const ux = person.leftHand.ex + 4 * s;
    const uy = person.leftHand.ey - 52 * s * poleK;
    ctx.beginPath();
    ctx.moveTo(person.leftHand.ex, person.leftHand.ey + 6 * s);
    ctx.lineTo(ux, uy);
    ctx.stroke();

    ctx.strokeStyle = theme.accent;
    ctx.beginPath();
    ctx.arc(
      ux,
      uy + 24 * s * umb,
      (12 + 33 * umb) * s,
      Math.PI * (1.5 - 0.06 - 0.32 * umb),
      Math.PI * (1.5 + 0.06 + 0.32 * umb)
    );
    ctx.stroke();

    ctx.strokeStyle = theme.inkPrimary;
    ctx.globalAlpha *= 0.42;
    const nDrops = Math.round(26 * rainK);
    for (let i = 0; i < nDrops; i++) {
      const p = (normT * 2.4 + i * 0.17) % 1;
      const rx = tf.cx - 145 * s + ((i * 37) % 290) * s - p * 24 * s;
      const ry = tf.cy - 135 * s + p * 193 * s;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 3.5 * s, ry + 11 * s);
      ctx.stroke();
    }

    for (let r = 0; r < 4; r++) {
      const rp = (normT * 1.6 + r * 0.25) % 1;
      const rpx = tf.cx + (r - 1.5) * 65 * s;
      ctx.globalAlpha = (1 - rp) * 0.45 * rainK;
      ctx.beginPath();
      ctx.ellipse(rpx, groundY + 3 * s, (5 + rp * 20) * s, (1.5 + rp * 5) * s, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (rayK > 0) {
      const ox = tf.cx + 105 * s;
      const oy = tf.cy - 150 * s;
      ctx.strokeStyle = theme.accent;
      ctx.globalAlpha = 0.8 * rayK;
      ctx.beginPath();
      ctx.arc(ox, oy, 18 * s, 0, Math.PI * 2);
      ctx.stroke();
      for (let r = 0; r < 6; r++) {
        const a = 1.95 + r * 0.17;
        ctx.globalAlpha = (0.6 - r * 0.06) * rayK;
        ctx.beginPath();
        ctx.moveTo(ox + Math.cos(a) * 30 * s, oy + Math.sin(a) * 30 * s);
        ctx.lineTo(ox + Math.cos(a) * (150 + r * 12) * s, oy + Math.sin(a) * (150 + r * 12) * s);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // 3. BANGKU TAMAN BERDUA
  function renderParkBench(w, h, theme, phase, normT) {
    drawBaseGradient(w, h, theme, phase);
    const { tf, s } = setupLineScene(w, h, theme, normT, 0.72);

    // V6.0 Mode Cerita: berdua -> satu berdiri lalu pergi -> tinggal sendiri menatap lampu
    const story = storyOn('parkBench');
    const rise = story ? seg(normT, 0.34, 0.44) : 0;
    const walkU = story ? seg(normT, 0.44, 0.88) : 0;
    const lonely = story ? seg(normT, 0.7, 0.86) : 0;

    const groundY = tf.cy + 58 * s;
    drawGroundLine(tf.cx, groundY, s, 170);

    const lampX = tf.cx + 112 * s;
    ctx.beginPath();
    ctx.moveTo(lampX, groundY);
    ctx.lineTo(lampX, groundY - 165 * s);
    ctx.quadraticCurveTo(lampX, groundY - 176 * s, lampX - 24 * s, groundY - 172 * s);
    ctx.stroke();

    ctx.strokeStyle = theme.accent;
    ctx.strokeRect(lampX - 31 * s, groundY - 172 * s, 14 * s, 17 * s);
    ctx.save();
    ctx.globalAlpha *= 0.25 + 0.15 * lonely;
    ctx.beginPath();
    ctx.arc(lampX - 24 * s, groundY - 163 * s, (22 + Math.sin(phase * 2) * 3 + lonely * 6) * s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = theme.inkPrimary;

    const bx = tf.cx - 18 * s;
    const seatY = groundY - 23 * s;
    ctx.beginPath();
    ctx.moveTo(bx - 54 * s, seatY);
    ctx.lineTo(bx + 54 * s, seatY);
    ctx.moveTo(bx - 54 * s, seatY - 22 * s);
    ctx.lineTo(bx + 54 * s, seatY - 22 * s);
    ctx.moveTo(bx - 44 * s, seatY - 22 * s);
    ctx.lineTo(bx - 44 * s, groundY);
    ctx.moveTo(bx + 44 * s, seatY - 22 * s);
    ctx.lineTo(bx + 44 * s, groundY);
    ctx.stroke();

    const nod = Math.sin(phase * 2) * 0.14;
    drawLineHuman(bx - 21 * s, seatY, s * 0.9, {
      lean: 0.06,
      headTilt: nod * (1 - lonely * 0.7) - 0.3 * lonely,
      leftLeg: -0.05,
      rightLeg: 0.05,
      leftKnee: 1.45,
      rightKnee: 1.45,
      leftArm: 0.25,
      rightArm: 0.35 + Math.sin(phase * 2) * 0.12,
      leftElbow: 0.8,
      rightElbow: 0.72
    });

    // orang kedua: duduk -> berdiri -> berjalan pergi
    const alpha2 = story ? 1 - seg(walkU, 0.62, 1) : 1;
    if (alpha2 > 0.02) {
      const walking = story && walkU > 0.001 && walkU < 0.999;
      const ws = walking ? Math.sin(normT * 60) : 0;
      ctx.save();
      ctx.globalAlpha *= alpha2;
