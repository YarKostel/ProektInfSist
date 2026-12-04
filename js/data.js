/* Данные прототипа. Правки в сессии живут в этих объектах. */
const APP_DATA = {
  user: "Иванов И.И., Технолог",
  specs: [
    {
      id: "mb210",
      code: "MB-210.00.000",
      name: "Мост ведущий задний",
      version: 4,
      status: "действует",
      author: "Петров П.П.",
      date: "12.03.2026",
      reason: "замена стали 20ХГНМ на 20ХН3А (заказ 245/26)",
      order: "245/26",
      stockAt: "14.03.2026 09:15",
      tree: [
        {
          id: "mb210-root",
          label: "Мост ведущий задний",
          open: true,
          children: [
            {
              id: "reductor",
              label: "Редуктор главной передачи MB-210.10.000",
              open: true,
              children: [
                {
                  id: "gear",
                  label: "Шестерня ведущая MB-210.10.011",
                  open: true,
                  children: [
                    { id: "steel", kind: "mat", label: "Сталь 20ХГНМ, 4,2 кг" },
                    { id: "cutter", kind: "tool", label: "Резец проходной T15K6, 0,05 шт." },
                    { id: "wheel", kind: "tool", label: "Круг шлифовальный 25А, 0,02 шт." }
                  ]
                },
                { id: "cog", label: "Колесо зубчатое MB-210.10.012", open: false, children: [
                  { id: "cog-steel", kind: "mat", label: "Сталь 20ХН3А, 6,1 кг" }
                ] }
              ]
            },
            { id: "carter", label: "Картер моста MB-210.20.000", open: false, children: [
              { id: "carter-iron", kind: "mat", label: "Чугун ВЧ50, 18 кг" }
            ] },
            { id: "axle", label: "Полуось MB-210.30.000", open: false, children: [
              { id: "axle-steel", kind: "mat", label: "Сталь 40Х, 3,4 кг" }
            ] }
          ]
        }
      ]
    },
    {
      id: "mb210f",
      code: "MB-210.01.000",
      name: "Мост ведущий передний",
      version: 2,
      status: "действует",
      author: "Петров П.П.",
      date: "02.02.2026",
      reason: "первичный импорт из САПР",
      order: "188/26",
      stockAt: "14.03.2026 09:15",
      tree: [
        {
          id: "front-root",
          label: "Мост ведущий передний",
          open: true,
          children: [
            { id: "beam", label: "Балка MB-210.01.100", open: false, children: [
              { id: "beam-steel", kind: "mat", label: "Сталь 40Х, 12 кг" }
            ] },
            { id: "front-shaft", kind: "part", label: "Вал привода MB-210.01.210" }
          ]
        }
      ]
    },
    {
      id: "rm45",
      code: "РМ-45.00.000",
      name: "Механизм рулевой",
      version: 7,
      status: "действует",
      author: "Сидоров С.С.",
      date: "20.01.2026",
      reason: "уточнение нормы на вал",
      order: "090/26",
      stockAt: "14.03.2026 09:15",
      tree: [
        {
          id: "rm-root",
          label: "Механизм рулевой",
          open: true,
          children: [
            { id: "rm-shaft", kind: "part", label: "Вал РМ-45.00.011" },
            { id: "rm-house", kind: "part", label: "Картер РМ-45.00.020" }
          ]
        }
      ]
    },
    {
      id: "ep12",
      code: "ЭП-12.00.000",
      name: "Электропривод",
      version: 1,
      status: "действует",
      author: "Петров П.П.",
      date: "11.12.2025",
      reason: "первичный импорт из САПР",
      order: "044/26",
      stockAt: "14.03.2026 09:15",
      tree: [
        {
          id: "ep-root",
          label: "Электропривод",
          open: true,
          children: [
            { id: "ep-motor", kind: "part", label: "Двигатель ЭП-12.01.000" },
            { id: "ep-coup", kind: "part", label: "Муфта ЭП-12.02.000" }
          ]
        }
      ]
    },
    {
      id: "rm40",
      code: "РМ-40.00.000",
      name: "Механизм рулевой",
      version: 3,
      status: "недействующая",
      author: "Сидоров С.С.",
      date: "05.11.2025",
      reason: "версия заменена изделием РМ-45.00.000",
      order: "012/25",
      stockAt: "14.03.2026 09:15",
      tree: [
        {
          id: "rm40-root",
          label: "Механизм рулевой",
          open: true,
          children: [
            { id: "rm40-shaft", kind: "part", label: "Вал РМ-40.00.011" }
          ]
        }
      ]
    }
  ],

  history: {
    mb210: [
      {
        version: 4, date: "12.03.2026", author: "Петров П.П.", status: "действует", type: "спецификация",
        reason: "замена стали 20ХГНМ на 20ХН3А (заказ 245/26)",
        positions: ["Шестерня MB-210.10.011: сталь 20ХГНМ → 20ХН3А"],
        norms: ["Резец T15K6: 0,05 → 0,056 шт."],
        rules: ["Правило № 118, коэфф. износа 1,12"],
        composition: ["Мост ведущий задний", "Редуктор MB-210.10.000", "Шестерня MB-210.10.011 — сталь 20ХН3А, 4,2 кг", "Резец T14K8, 0,056 шт.", "Круг 25А, 0,02 шт."]
      },
      {
        version: 3, date: "28.01.2026", author: "Петров П.П.", status: "архив", type: "импорт",
        reason: "импорт ревизии САПР",
        positions: ["Добавлена полуось MB-210.30.000"],
        norms: [],
        rules: ["Правила неизменённых позиций сохранены"],
        composition: ["Мост ведущий задний", "Редуктор MB-210.10.000", "Шестерня MB-210.10.011 — сталь 20ХГНМ, 4,2 кг", "Полуось MB-210.30.000"]
      },
      {
        version: 2, date: "14.11.2025", author: "Сидоров С.С.", status: "архив", type: "правила",
        reason: "норма на резец T15K6",
        positions: [],
        norms: ["Резец T15K6: норма 0,05 шт. на шестерню"],
        rules: ["Допущен аналог T14K8 на операции 010"],
        composition: ["Мост ведущий задний", "Редуктор MB-210.10.000", "Шестерня MB-210.10.011 — сталь 20ХГНМ, 4,2 кг", "Резец T15K6, 0,05 шт."]
      },
      {
        version: 1, date: "02.09.2025", author: "Петров П.П.", status: "архив", type: "импорт",
        reason: "первичный импорт",
        positions: ["Первичный состав из САПР"],
        norms: ["Нормы по конструкторской спецификации"],
        rules: [],
        composition: ["Мост ведущий задний", "Редуктор MB-210.10.000", "Шестерня MB-210.10.011 — сталь 20ХГНМ, 4,2 кг"]
      }
    ],
    mb210f: [
      {
        version: 2, date: "02.02.2026", author: "Петров П.П.", status: "действует", type: "импорт",
        reason: "первичный импорт из САПР",
        positions: ["Балка MB-210.01.100", "Вал привода MB-210.01.210"],
        norms: ["Сталь 40Х, 12 кг"],
        rules: [],
        composition: ["Мост ведущий передний", "Балка MB-210.01.100 — сталь 40Х, 12 кг", "Вал привода MB-210.01.210"]
      },
      {
        version: 1, date: "18.12.2025", author: "Петров П.П.", status: "архив", type: "спецификация",
        reason: "черновик конструктора",
        positions: ["Балка без вала привода"],
        norms: [],
        rules: [],
        composition: ["Мост ведущий передний", "Балка MB-210.01.100"]
      }
    ],
    rm45: [
      {
        version: 7, date: "20.01.2026", author: "Сидоров С.С.", status: "действует", type: "спецификация",
        reason: "уточнение нормы на вал",
        positions: [],
        norms: ["Вал РМ-45.00.011: норма уточнена"],
        rules: [],
        composition: ["Механизм рулевой", "Вал РМ-45.00.011", "Картер РМ-45.00.020"]
      }
    ],
    ep12: [
      {
        version: 1, date: "11.12.2025", author: "Петров П.П.", status: "действует", type: "импорт",
        reason: "первичный импорт из САПР",
        positions: ["Двигатель ЭП-12.01.000", "Муфта ЭП-12.02.000"],
        norms: [],
        rules: [],
        composition: ["Электропривод", "Двигатель ЭП-12.01.000", "Муфта ЭП-12.02.000"]
      }
    ],
    rm40: [
      {
        version: 3, date: "05.11.2025", author: "Сидоров С.С.", status: "недействующая", type: "спецификация",
        reason: "версия заменена изделием РМ-45.00.000",
        positions: ["Вал РМ-40.00.011 снят с применения"],
        norms: [],
        rules: [],
        composition: ["Механизм рулевой", "Вал РМ-40.00.011"]
      }
    ]
  },

  audit: [
    { date: "14.03.2026 09:10", user: "Иванов И.И.", action: "вход в систему", object: "учётная запись", result: "успех" },
    { date: "14.03.2026 09:12", user: "Петров П.П.", action: "вход в систему", object: "учётная запись", result: "успех" },
    { date: "13.03.2026 16:40", user: "Орлов А.А.", action: "отказ в доступе", object: "MB-210.00.000", result: "нет прав на просмотр" },
    { date: "12.03.2026 11:05", user: "Петров П.П.", action: "выгрузка истории", object: "MB-210.00.000", result: "файл записан" }
  ],

  /* База расчёта на 50 изделий, как на макете. */
  demand: {
    mb210: [
      { position: "Сталь 20ХГНМ, кг", detail: "Шестерня MB-210.10.011", per50: 210, stock: 64, supply: "нет данных" },
      { position: "Резец T15K6, шт.", detail: "оп. 010 Токарная", per50: 3, stock: 1, supply: "10 дней" },
      { position: "Круг 25А 300×40, шт.", detail: "оп. 060 Шлифовальная", per50: 1, stock: 0, supply: "25 дней" }
    ],
    mb210f: [
      { position: "Сталь 40Х, кг", detail: "Балка MB-210.01.100", per50: 600, stock: 240, supply: "20 дней" },
      { position: "Вал привода, шт.", detail: "MB-210.01.210", per50: 50, stock: 12, supply: "15 дней" }
    ],
    rm45: [
      { position: "Сталь 40Х, кг", detail: "Вал РМ-45.00.011", per50: 80, stock: 80, supply: "в наличии" }
    ],
    ep12: [
      { position: "Двигатель, шт.", detail: "ЭП-12.01.000", per50: 50, stock: 6, supply: "45 дней" }
    ],
    rm40: [
      { position: "Сталь 40Х, кг", detail: "Вал РМ-40.00.011", per50: 70, stock: 10, supply: "нет данных" }
    ]
  }
};

APP_DATA.rules = {
  mb210: {
    general: [
      { analog: "40X", scope: "все позиции изделия", status: "запрещён" },
      { analog: "20ХН3А", scope: "шестерни редуктора", status: "разрешён" }
    ],
    equipment: [
      { operation: "010 Токарная", machine: "Токарный станок", requirement: "резец T15K6, коэфф. износа учитывается" },
      { operation: "060 Шлифовальная", machine: "Круглошлифовальный", requirement: "круг 25А 300×40" }
    ],
    positions: {
      steel: {
        title: "Сталь 20ХГНМ ГОСТ 4543-2016 (шестерня MB-210.10.011)",
        rules: [
          { analog: "20ХН3А", condition: "все операции", norm: "1,00", wear: "1,12", status: "разрешён" },
          { analog: "18ХГТ", condition: "цементация по режиму Б", norm: "1,00", wear: "1,18", status: "разрешён" },
          { analog: "40X", condition: "—", norm: "—", wear: "—", status: "запрещён" }
        ],
        reqs: [
          { property: "Твёрдость поверхности", unit: "HRC", min: "58", max: "63", source: "чертёж" },
          { property: "Предел прочности", unit: "МПа", min: "1080", max: "—", source: "ТУ заказчика" },
          { property: "Прокаливаемость", unit: "мм", min: "8", max: "—", source: "технолог" }
        ]
      },
      cutter: {
        title: "Резец проходной T15K6 (оп. 010, шестерня MB-210.10.011)",
        rules: [
          { analog: "T14K8", condition: "оп. 010 Токарная", norm: "1,12", wear: "1,12", status: "разрешён" }
        ],
        reqs: [
          { property: "Стойкость", unit: "мин", min: "30", max: "—", source: "технолог" }
        ]
      },
      wheel: {
        title: "Круг шлифовальный 25А (оп. 060)",
        rules: [
          { analog: "25А 300×40", condition: "оп. 060", norm: "1,00", wear: "1,00", status: "разрешён" }
        ],
        reqs: []
      },
      "cog-steel": {
        title: "Сталь 20ХН3А (колесо зубчатое MB-210.10.012)",
        rules: [
          { analog: "40X", condition: "все операции", norm: "1,00", wear: "1,05", status: "разрешён" }
        ],
        reqs: [
          { property: "Твёрдость поверхности", unit: "HRC", min: "56", max: "62", source: "чертёж" }
        ]
      },
      "carter-iron": {
        title: "Чугун ВЧ50 (картер моста MB-210.20.000)",
        rules: [
          { analog: "ВЧ40", condition: "ненагруженные стенки", norm: "1,00", wear: "1,00", status: "разрешён" }
        ],
        reqs: []
      },
      "axle-steel": {
        title: "Сталь 40Х (полуось MB-210.30.000)",
        rules: [
          { analog: "40ХН", condition: "все операции", norm: "1,00", wear: "1,08", status: "разрешён" }
        ],
        reqs: [
          { property: "Твёрдость", unit: "HB", min: "240", max: "280", source: "чертёж" }
        ]
      }
    }
  },
  mb210f: {
    general: [{ analog: "40ХН", scope: "балка", status: "разрешён" }],
    equipment: [{ operation: "020 Фрезерная", machine: "Фрезерный станок", requirement: "фреза концевая" }],
    positions: {
      "beam-steel": {
        title: "Сталь 40Х (балка MB-210.01.100)",
        rules: [{ analog: "40ХН", condition: "все операции", norm: "1,00", wear: "1,00", status: "разрешён" }],
        reqs: [{ property: "Предел прочности", unit: "МПа", min: "980", max: "—", source: "чертёж" }]
      }
    }
  },
  rm45: {
    general: [],
    equipment: [],
    positions: {
      "rm-shaft": {
        title: "Вал РМ-45.00.011",
        rules: [{ analog: "Сталь 40ХН", condition: "все операции", norm: "1,00", wear: "1,00", status: "разрешён" }],
        reqs: []
      }
    }
  },
  ep12: {
    general: [],
    equipment: [],
    positions: {
      "ep-motor": {
        title: "Двигатель ЭП-12.01.000",
        rules: [{ analog: "ЭП-12.01.100", condition: "та же мощность", norm: "1,00", wear: "1,00", status: "разрешён" }],
        reqs: []
      }
    }
  },
  rm40: {
    general: [],
    equipment: [],
    positions: {
      "rm40-shaft": {
        title: "Вал РМ-40.00.011",
        rules: [],
        reqs: []
      }
    }
  }
};
