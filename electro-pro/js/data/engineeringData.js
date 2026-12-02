// js/data/engineeringData.js

export const CABLE_AMPACITY = [
  {
    section: 1.5,
    cuAir1Phase: 19,
    cuAir3Phase: 16,
    cuGround: 27,
    alAir1Phase: null,
    alAir3Phase: null,
    recommendedBreaker: '10 А (освещение)',
    note: 'Минимальное сечение для групповых осветительных сетей по ПУЭ'
  },
  {
    section: 2.5,
    cuAir1Phase: 27,
    cuAir3Phase: 25,
    cuGround: 38,
    alAir1Phase: 21,
    alAir3Phase: 19,
    recommendedBreaker: '16 А (розеточные группы)',
    note: 'Стандарт для розеток 230 В (до 3.5 кВт)'
  },
  {
    section: 4,
    cuAir1Phase: 38,
    cuAir3Phase: 34,
    cuGround: 49,
    alAir1Phase: 28,
    alAir3Phase: 26,
    recommendedBreaker: '25 А',
    note: 'Силовые линии, варочные панели, ввод в квартиры'
  },
  {
    section: 6,
    cuAir1Phase: 46,
    cuAir3Phase: 42,
    cuGround: 60,
    alAir1Phase: 36,
    alAir3Phase: 32,
    recommendedBreaker: '32 А',
    note: 'Мощные однофазные потребители (до 7 кВт) и распредсети'
  },
  {
    section: 10,
    cuAir1Phase: 70,
    cuAir3Phase: 60,
    cuGround: 90,
    alAir1Phase: 50,
    alAir3Phase: 42,
    recommendedBreaker: '40 А / 50 А',
    note: 'Минимальное сечение PEN-проводника для меди по ПУЭ'
  },
  {
    section: 16,
    cuAir1Phase: 85,
    cuAir3Phase: 75,
    cuGround: 115,
    alAir1Phase: 60,
    alAir3Phase: 55,
    recommendedBreaker: '63 А',
    note: 'Минимальное сечение PEN для алюминия; мин. сечение ПЗ до 1000 В'
  },
  {
    section: 25,
    cuAir1Phase: 115,
    cuAir3Phase: 100,
    cuGround: 150,
    alAir1Phase: 85,
    alAir3Phase: 75,
    recommendedBreaker: '80 А',
    note: 'Минимальное сечение переносного заземления (ПЗ) выше 1000 В'
  },
  {
    section: 35,
    cuAir1Phase: 135,
    cuAir3Phase: 120,
    cuGround: 180,
    alAir1Phase: 100,
    alAir3Phase: 90,
    recommendedBreaker: '100 А',
    note: 'Магистральные распределительные линии'
  },
  {
    section: 50,
    cuAir1Phase: 175,
    cuAir3Phase: 150,
    cuGround: 225,
    alAir1Phase: 135,
    alAir3Phase: 115,
    recommendedBreaker: '125 А',
    note: 'Вводные кабели РУ-0.4 кВ'
  },
  {
    section: 70,
    cuAir1Phase: 215,
    cuAir3Phase: 185,
    cuGround: 275,
    alAir1Phase: 165,
    alAir3Phase: 145,
    recommendedBreaker: '160 А',
    note: 'Питающие линии ТП и силовых сборок'
  },
  {
    section: 95,
    cuAir1Phase: 260,
    cuAir3Phase: 225,
    cuGround: 330,
    alAir1Phase: 200,
    alAir3Phase: 175,
    recommendedBreaker: '200 А',
    note: 'Крупные распределительные магистрали'
  },
  {
    section: 120,
    cuAir1Phase: 300,
    cuAir3Phase: 260,
    cuGround: 385,
    alAir1Phase: 230,
    alAir3Phase: 200,
    recommendedBreaker: '250 А',
    note: 'Шинопроводы и кабельные линии высокой мощности'
  }
];

export const CLEARANCE_DISTANCES = [
  {
    voltage: 'До 1 кВ (на ВЛ)',
    toPeopleAndTools: '0.6 м',
    toVehiclesAndCranes: '1.0 м',
    temporaryBarrier: '—',
    note: 'В остальных электроустановках до 1 кВ — не нормируется (без прикосновения)'
  },
  {
    voltage: '6 – 10 кВ',
    toPeopleAndTools: '0.6 м',
    toVehiclesAndCranes: '1.0 м',
    temporaryBarrier: '0.35 м',
    note: 'Основной класс распределительных сетей и ячеек КРУ/КСО'
  },
  {
    voltage: '35 кВ',
    toPeopleAndTools: '1.0 м',
    toVehiclesAndCranes: '1.0 м',
    temporaryBarrier: '0.6 м',
    note: 'ОРУ и закрытые подстанции 35 кВ'
  },
  {
    voltage: '110 кВ',
    toPeopleAndTools: '1.5 м',
    toVehiclesAndCranes: '1.5 м',
    temporaryBarrier: '1.1 м',
    note: 'Приближение ближе 1.5 м без ограждения запрещено'
  },
  {
    voltage: '220 кВ',
    toPeopleAndTools: '2.5 м',
    toVehiclesAndCranes: '2.5 м',
    temporaryBarrier: '2.0 м',
    note: 'Магистральные ПС и ВЛ 220 кВ'
  },
  {
    voltage: '330 кВ',
    toPeopleAndTools: '3.0 м',
    toVehiclesAndCranes: '3.5 м',
    temporaryBarrier: '2.5 м',
    note: 'Системообразующие сети 330 кВ'
  }
];

export const PORTABLE_GROUNDING_SPECS = [
  {
    parameter: 'Минимальное сечение ПЗ выше 1000 В',
    value: '25 мм²',
    standard: 'ПОТЭЭ / ТКП 427',
    critical: true,
    details: 'Гибкий неизолированный медный многожильный провод (например, ПЗ-10, ПЗ-35). Сечение проверяется по термической стойкости к токам КЗ.'
  },
  {
    parameter: 'Минимальное сечение ПЗ до 1000 В',
    value: '16 мм²',
    standard: 'ПОТЭЭ / ТКП 427',
    critical: true,
    details: 'Допускается использование медных проводов в прозрачной защитной оболочке.'
  },
  {
    parameter: 'Формула термической стойкости ПЗ',
    value: 'S ≥ (Iкз × √tоткл) / C',
    standard: 'ПУЭ / Расчёт КЗ',
    critical: false,
    details: 'Для медных проводов коэффициент C = 175–200 А·√с/мм². При Iкз = 10 кА и tоткл = 0.2 с: S ≥ (10000 × 0.447)/180 ≈ 24.8 мм² → выбираем 25 мм².'
  },
  {
    parameter: 'Периодичность осмотра ПЗ',
    value: 'Перед каждым применением и 1 раз в 3 мес.',
    standard: 'Инструкция по применению СЗ',
    critical: true,
    details: 'Также обязателен внеочередной осмотр после воздействия тока короткого замыкания. При обрыве >5% жил или оплавлении ПЗ изымается.'
  },
  {
    parameter: 'Маркировка на бирке ПЗ',
    value: 'Номер, сечение (мм²), номинальное напряжение',
    standard: 'Инструкция по применению СЗ',
    critical: false,
    details: 'Бирка крепится на каждом переносном заземлении; электрические испытания самих медных проводов ПЗ в эксплуатации не проводятся (испытываются только изолирующие штанги).'
  }
];

export const BREAKER_CURVES = [
  {
    curve: 'B',
    thermalTrip: '1.13 × In (≥ 1 ч) / 1.45 × In (< 1 ч)',
    magneticTrip: '3 × In – 5 × In',
    application: 'Освещение, протяжённые линии с низким током КЗ, бытовые розетки без мощных двигателей'
  },
  {
    curve: 'C',
    thermalTrip: '1.13 × In (≥ 1 ч) / 1.45 × In (< 1 ч)',
    magneticTrip: '5 × In – 10 × In',
    application: 'Универсальное применение: смешанная нагрузка, розеточные группы, бытовая техника, насосы'
  },
  {
    curve: 'D',
    thermalTrip: '1.13 × In (≥ 1 ч) / 1.45 × In (< 1 ч)',
    magneticTrip: '10 × In – 20 × In',
    application: 'Электродвигатели с тяжёлым пуском, сварочные трансформаторы, компрессоры'
  }
];

export const RCD_PARAMETERS = [
  {
    rating: '10 мА',
    purpose: 'Влажные помещения, ванные комнаты, детские зоны, индивидуальные потребители',
    tripTime1x: '≤ 300 мс (0.3 с)',
    tripTime5x: '≤ 40 мс (0.04 с)',
    note: 'Неотключающий ток 0.5 × IΔn = 5 мА'
  },
  {
    rating: '30 мА',
    purpose: 'Защита человека от поражения электрическим током на групповых розеточных линиях',
    tripTime1x: '≤ 300 мс (0.3 с)',
    tripTime5x: '≤ 40 мс (0.04 с)',
    note: 'Обязательный стандарт для розеток по ПУЭ'
  },
  {
    rating: '100 мА / 300 мА (S)',
    purpose: 'Противопожарная защита на вводе в здание/щит (селективное исполнение S)',
    tripTime1x: '130–500 мс (селективное)',
    tripTime5x: '50–150 мс',
    note: 'Обеспечивает селективность с нижестоящими УЗО 30 мА'
  }
];

export const WIRE_MARKING = [
  {
    conductor: 'Фаза A (L1)',
    colorName: 'Жёлтый',
    colorHex: '#eab308',
    system: '3-фазный переменный ток'
  },
  {
    conductor: 'Фаза B (L2)',
    colorName: 'Зелёный',
    colorHex: '#22c55e',
    system: '3-фазный переменный ток'
  },
  {
    conductor: 'Фаза C (L3)',
    colorName: 'Красный',
    colorHex: '#ef4444',
    system: '3-фазный переменный ток'
  },
  {
    conductor: 'Нулевой рабочий (N)',
    colorName: 'Синий (голубой)',
    colorHex: '#3b82f6',
    system: 'Рабочая нейтраль'
  },
  {
    conductor: 'Защитный заземляющий (PE)',
    colorName: 'Жёлто-зелёный (продольные/поперечные полосы)',
    colorHex: '#84cc16',
    system: 'Защитное заземление'
  },
  {
    conductor: 'Совмещённый (PEN)',
    colorName: 'Синий по всей длине с жёлто-зелёными полосами на концах',
    colorHex: '#06b6d4',
    system: 'Система TN-C / точка разделения'
  },
  {
    conductor: 'Положительный полюс (+)',
    colorName: 'Красный',
    colorHex: '#dc2626',
    system: 'Постоянный ток (ОПУ, цепи РЗА)'
  },
  {
    conductor: 'Отрицательный полюс (-)',
    colorName: 'Синий',
    colorHex: '#2563eb',
    system: 'Постоянный ток (ОПУ, цепи РЗА)'
  }
];
