(function () {
  const data = APP_DATA;

  const state = {
    screen: "main",
    back: "main",
    specId: "mb210",
    query: "",
    menu: null,
    qty: 50,
    orderNo: "245/26",
    reason: "нет стали 20ХГНМ на складе, заказ 245/26",
    variant: 0,
    nodeId: "steel",
    tab: "position",
    pickRule: 0,
    pickReq: 0,
    pickGeneral: 0,
    pickEquip: 0
  };

  const app = document.getElementById("app");
  const modal = document.getElementById("modal");
  const toastEl = document.getElementById("toast");
  let toastTimer = 0;

  function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function spec() {
    return data.specs.find(function (s) { return s.id === state.specId; }) || data.specs[0];
  }

  function toast(text) {
    toastEl.hidden = false;
    toastEl.textContent = text;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, 3200);
  }

  function findNode(nodes, id) {
    for (let i = 0; i < nodes.length; i++) {
      if (nodes[i].id === id) return nodes[i];
      if (nodes[i].children) {
        const hit = findNode(nodes[i].children, id);
        if (hit) return hit;
      }
    }
    return null;
  }

  function num(n) {
    const r = Math.round(n * 100) / 100;
    const text = Number.isInteger(r) ? String(r) : r.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
    return text.replace(".", ",");
  }

  function demandRows() {
    const qty = Number(state.qty);
    const base = data.demand[state.specId] || [];
    return base.map(function (row) {
      const need = row.per50 * qty / 50;
      const deficit = Math.max(0, Math.round((need - row.stock) * 100) / 100);
      return {
        position: row.position,
        detail: row.detail,
        need: need,
        stock: row.stock,
        deficit: deficit,
        supply: row.supply
      };
    });
  }

  function conflicts(pack) {
    const banned = {};
    pack.general.forEach(function (rule) {
      if (rule.status === "запрещён") banned[rule.analog] = rule;
    });
    const found = [];
    Object.keys(pack.positions).forEach(function (id) {
      const pos = pack.positions[id];
      pos.rules.forEach(function (rule) {
        if (rule.status === "разрешён" && banned[rule.analog]) {
          found.push({ analog: rule.analog, title: pos.title });
        }
      });
    });
    return found;
  }

  function openScreen(name) {
    if (name !== "main") state.back = state.screen === name ? state.back : state.screen;
    state.screen = name;
    state.menu = null;
    render();
  }

  function openReconfig() {
    const current = spec();
    if (current.status !== "действует") {
      toast("Версия " + current.version + " недействующая. Расчёт откроется для просмотра.");
    }
    state.qty = 50;
    state.orderNo = current.order;
    state.reason = "нет стали 20ХГНМ на складе, заказ " + current.order;
    state.variant = 0;
    openScreen("reconfig");
  }

  function openRules() {
    const current = spec();
    const pack = data.rules[current.id];
    const ids = Object.keys(pack.positions);
    state.nodeId = ids.indexOf("steel") >= 0 ? "steel" : (ids[0] || "");
    state.tab = "position";
    state.pickRule = 0;
    state.pickReq = 0;
    openScreen("rules");
  }

  function title() {
    const current = spec();
    if (state.screen === "reconfig") {
      return "Реконфигурация спецификации " + current.code + ", версия " + current.version;
    }
    if (state.screen === "rules") {
      return "Правила взаимозаменяемости — " + current.code + " (" + current.name + ")";
    }
    return "ИС реконфигурации спецификаций — База спецификаций [" + data.user + "]";
  }

  function chrome(body) {
    const child = state.screen !== "main";
    return (
      '<header class="titlebar">' +
        "<h1>" + esc(title()) + "</h1>" +
        '<div class="winbtns">' +
          '<button type="button" data-action="min" aria-label="Свернуть">—</button>' +
          '<button type="button" data-action="max" aria-label="Развернуть">□</button>' +
          '<button type="button" class="close" data-action="close" aria-label="Закрыть">✕</button>' +
        "</div>" +
      "</header>" +
      (child ? "" : menuBar()) +
      body +
      (state.screen === "main"
        ? '<footer class="statusbar">Подключение: сервер приложений — в сети; ИС склада — в сети; САПР — в сети</footer>'
        : "")
    );
  }

  function menuBar() {
    const items = [
      ["Файл", [["about", "О программе"], ["noop", "Выход"]]],
      ["Спецификации", [["import", "Импорт из САПР"], ["reconfig", "Реконфигурировать"]]],
      ["Справочник", [["catalog", "Номенклатура"]]],
      ["Правила", [["rules", "Правила замены"]]],
      ["История", [["history", "История версий"]]],
      ["Отчёты", [["report", "Сводка по выбранной спецификации"]]],
      ["Справка", [["about", "Справка"]]]
    ];
    return (
      '<nav class="menubar">' +
      items.map(function (item, index) {
        const open = state.menu === index ? " open" : "";
        const pop = item[1].map(function (cmd) {
          return '<li><button type="button" data-action="' + cmd[0] + '">' + esc(cmd[1]) + "</button></li>";
        }).join("");
        return (
          '<div class="menu' + open + '">' +
            '<button type="button" data-action="menu" data-menu="' + index + '">' + esc(item[0]) + "</button>" +
            '<ul class="menu-pop">' + pop + "</ul>" +
          "</div>"
        );
      }).join("") +
      "</nav>"
    );
  }

  function renderTree(nodes, selectable) {
    return (
      '<ul class="tree">' +
      nodes.map(function (node) {
        const kids = node.children || [];
        const mark = kids.length ? (node.open ? "[−]" : "[+]") : (node.kind === "mat" ? "■" : "•");
        const selected = selectable && node.id === state.nodeId ? " selected" : "";
        return (
          "<li>" +
            '<button type="button" class="node' + selected + '" data-action="node" data-id="' + esc(node.id) + '">' +
              '<span class="twist" data-action="twist" data-id="' + esc(node.id) + '">' + mark + "</span>" +
              "<span>" + esc(node.label) + "</span>" +
            "</button>" +
            (kids.length && node.open ? renderTree(kids, selectable) : "") +
          "</li>"
        );
      }).join("") +
      "</ul>"
    );
  }

  function renderMain() {
    const q = state.query.trim().toLowerCase();
    const rows = data.specs.filter(function (item) {
      if (!q) return true;
      return (item.code + " " + item.name + " " + item.order).toLowerCase().indexOf(q) >= 0;
    });
    const current = spec();
    const table = rows.length
      ? "<table><thead><tr><th>Обозначение</th><th>Изделие</th><th>Версия</th><th>Статус</th></tr></thead><tbody>" +
        rows.map(function (item) {
          return (
            '<tr data-action="select" data-id="' + item.id + '" class="' + (item.id === state.specId ? "selected" : "") + '">' +
              "<td>" + esc(item.code) + "</td><td>" + esc(item.name) + "</td><td>" + item.version + "</td><td>" + esc(item.status) + "</td>" +
            "</tr>"
          );
        }).join("") +
        "</tbody></table>"
      : '<div class="empty">Ничего не найдено.</div>';

    return (
      '<div class="screen">' +
        '<div class="toolbar">' +
          '<button type="button" class="btn" data-action="import">Импорт из САПР</button>' +
          '<button type="button" class="btn primary" data-action="reconfig">Реконфигурировать</button>' +
          '<button type="button" class="btn" data-action="rules">Правила замены</button>' +
          '<button type="button" class="btn" data-action="history">История версий</button>' +
          '<button type="button" class="btn" data-action="plan">Передать в планирование</button>' +
        "</div>" +
        '<form class="searchrow" data-action="search">' +
          "<label>Поиск: <input type=\"text\" name=\"q\" value=\"" + esc(state.query) + "\" placeholder=\"обозначение изделия или № заказа\"></label>" +
          '<button type="submit" class="btn">Найти</button>' +
        "</form>" +
        '<div class="workspace">' +
          '<fieldset class="grow"><legend>Спецификации</legend><div class="table-wrap">' + table + "</div></fieldset>" +
          '<div class="col">' +
            '<fieldset class="grow"><legend>Состав версии ' + current.version + " (" + esc(current.code) + ")</legend>" +
              renderTree(current.tree, false) +
            "</fieldset>" +
            '<div class="version-card">' +
              "<div>Версия " + current.version + " от " + esc(current.date) + ", автор: " + esc(current.author) + "</div>" +
              "<div>Причина: " + esc(current.reason) + "</div>" +
              '<button type="button" class="link" data-action="stock">Остатки ИС склада: по данным на ' + esc(current.stockAt) + "</button>" +
            "</div>" +
          "</div>" +
        "</div>" +
      "</div>"
    );
  }

  function variantTexts(rows) {
    const steel = rows[0];
    const wheel = rows[2];
    const steelLeft = steel ? num(steel.deficit) + " кг" : "—";
    const wheelLeft = wheel ? num(wheel.deficit) + " шт." : "—";
    const both = [];
    if (steel && steel.deficit > 0) both.push("сталь " + steelLeft);
    if (wheel && wheel.deficit > 0) both.push("круг " + wheelLeft);
    return [
      {
        name: "Сталь 20ХГНМ → 20ХН3А; Резец T15K6 → T14K8",
        cover: "100 %",
        tool: "+12 % (в норме)",
        left: "—",
        lines: [
          "шестерня MB-210.10.011: материал 20ХГНМ → 20ХН3А, норма 4,2 → 4,2 кг, термообработка без изменений;",
          "операция 010: резец T15K6 → T14K8, норма 0,05 → 0,056 шт. (коэфф. износа 1,12);",
          "основание: правило замены № 118 (утв. Сидоров С.С.)."
        ]
      },
      {
        name: "Сталь 20ХГНМ → 18ХГТ (цементация по реж. Б)",
        cover: "100 %",
        tool: "+18 % (перерасход)",
        left: wheel && wheel.deficit > 0 ? "круг 25А — " + wheelLeft : "—",
        lines: [
          "шестерня MB-210.10.011: материал 20ХГНМ → 18ХГТ, норма 4,2 кг, требуется цементация по режиму Б;",
          "резец и круг остаются по действующей норме;",
          "основание: правило замены № 121 (утв. Сидоров С.С.)."
        ]
      },
      {
        name: "Резец T15K6 → T14K8",
        cover: "35 %",
        tool: "в норме",
        left: both.length ? both.join(", ") : "—",
        lines: [
          "закрывается только дефицит инструмента на операции 010;",
          "сталь 20ХГНМ и круг 25А остаются без замены;",
          "основание: правило замены № 118, частичное применение."
        ]
      }
    ];
  }

  function renderReconfig() {
    const current = spec();
    const rows = demandRows();
    const variants = state.specId === "mb210" ? variantTexts(rows) : [{
      name: "Без замены, передача нехватки",
      cover: rows.some(function (r) { return r.deficit > 0; }) ? "0 %" : "100 %",
      tool: "в норме",
      left: rows.filter(function (r) { return r.deficit > 0; }).map(function (r) {
        return r.position + " — " + num(r.deficit);
      }).join("; ") || "—",
      lines: ["Для этой спецификации в прототипе нет утверждённых аналогов.", "Можно передать нехватку в снабжение или ввести правило замены."]
    }];
    const chosen = variants[Math.min(state.variant, variants.length - 1)];
    return (
      '<div class="screen"><div class="stack">' +
        '<form class="fields" data-action="calc">' +
          '<label>Количество изделий по заказу: <input type="number" name="qty" min="1" step="1" value="' + esc(state.qty) + '"></label>' +
          '<label>Заказ: <input class="order" type="text" name="order" value="' + esc(state.orderNo) + '"></label>' +
          '<button type="submit" class="btn">Рассчитать</button>' +
        "</form>" +
        "<fieldset><legend>Дефицитные позиции</legend><div class=\"table-wrap\"><table><thead><tr>" +
          "<th>Позиция</th><th>Деталь / операция</th><th>Потребность</th><th>На складе</th><th>Дефицит</th><th>Поставка</th>" +
        "</tr></thead><tbody>" +
        rows.map(function (row) {
          return "<tr><td>" + esc(row.position) + "</td><td>" + esc(row.detail) + "</td><td>" + num(row.need) +
            "</td><td>" + num(row.stock) + "</td><td>" + num(row.deficit) + "</td><td>" + esc(row.supply) + "</td></tr>";
        }).join("") +
        "</tbody></table></div></fieldset>" +
        "<fieldset><legend>Допустимые варианты реконфигурации</legend><div class=\"table-wrap\"><table><thead><tr>" +
          "<th>№</th><th>Заменяемые позиции — аналоги</th><th>Закрытие дефицита</th><th>Расход инструмента</th><th>Остаётся нехватка</th>" +
        "</tr></thead><tbody>" +
        variants.map(function (item, index) {
          return '<tr data-action="variant" data-index="' + index + '" class="' + (index === state.variant ? "selected" : "") + '">' +
            "<td>" + (index + 1) + "</td><td>" + esc(item.name) + "</td><td>" + esc(item.cover) +
            "</td><td>" + esc(item.tool) + "</td><td>" + esc(item.left) + "</td></tr>";
        }).join("") +
        "</tbody></table></div>" +
        '<div class="note"><strong>Выбран вариант ' + (state.variant + 1) + ". Изменения:</strong><ul>" +
          chosen.lines.map(function (line) { return "<li>" + esc(line) + "</li>"; }).join("") +
        "</ul>(!) Остатки ИС склада получены " + esc(current.stockAt) + "</div></fieldset>" +
        '<form class="fields" data-action="apply">' +
          '<label class="reason">Причина изменения: <input type="text" name="reason" value="' + esc(state.reason) + '"></label>' +
        "</form>" +
        '<div class="actions">' +
          '<button type="button" class="btn" data-action="apply-btn">Применить вариант</button>' +
          '<button type="button" class="btn" data-action="supply">Передать нехватку в снабжение</button>' +
          '<button type="button" class="btn" data-action="rules">Ввести правило замены</button>' +
          '<button type="button" class="btn" data-action="back">Отмена</button>' +
        "</div>" +
      "</div></div>"
    );
  }

  function rulesPack() {
    return data.rules[state.specId];
  }

  function renderRules() {
    const current = spec();
    const pack = rulesPack();
    const pos = pack.positions[state.nodeId];
    const tabs = [
      ["position", "Правила к позиции"],
      ["general", "Общие правила к изделию"],
      ["equipment", "Требования к оборудованию"]
    ];
    const issues = conflicts(pack);
    let panel = "";
    if (state.tab === "position") {
      if (!pos) {
        panel = '<div class="empty">Выберите в дереве позицию: материал, инструмент или деталь.</div>';
      } else {
        panel =
          '<div class="pos-title">Позиция: ' + esc(pos.title) + "</div>" +
          ruleTable(pos.rules, state.pickRule, "pick-rule") +
          "<fieldset><legend>Требования к свойствам позиции</legend>" +
            reqTable(pos.reqs, state.pickReq) +
          "</fieldset>" +
          '<div class="actions">' +
            '<button type="button" class="btn" data-action="add-rule">Добавить правило</button>' +
            '<button type="button" class="btn" data-action="del-rule">Удалить правило</button>' +
            '<button type="button" class="btn" data-action="add-req">Добавить требование</button>' +
            '<button type="button" class="btn" data-action="del-req">Удалить требование</button>' +
          "</div>";
      }
    } else if (state.tab === "general") {
      panel =
        "<fieldset><legend>Общие правила к изделию " + esc(current.code) + "</legend>" +
        "<table><thead><tr><th>Аналог</th><th>Область</th><th>Статус</th></tr></thead><tbody>" +
        (pack.general.length ? pack.general.map(function (rule, index) {
          return '<tr data-action="pick-general" data-index="' + index + '" class="' + (index === state.pickGeneral ? "selected" : "") + '">' +
            "<td>" + esc(rule.analog) + "</td><td>" + esc(rule.scope) + "</td><td>" + esc(rule.status) + "</td></tr>";
        }).join("") : '<tr><td colspan="3">Общих правил нет.</td></tr>') +
        "</tbody></table></fieldset>" +
        '<div class="actions">' +
          '<button type="button" class="btn" data-action="add-general">Добавить правило</button>' +
          '<button type="button" class="btn" data-action="del-general">Удалить правило</button>' +
        "</div>";
    } else {
      panel =
        '<p>Требования задаёт технолог. Конструктор в этой операции их не меняет.</p>' +
        "<table><thead><tr><th>Операция</th><th>Оборудование</th><th>Требование</th></tr></thead><tbody>" +
        (pack.equipment.length ? pack.equipment.map(function (row, index) {
          return '<tr data-action="pick-equip" data-index="' + index + '" class="' + (index === state.pickEquip ? "selected" : "") + '">' +
            "<td>" + esc(row.operation) + "</td><td>" + esc(row.machine) + "</td><td>" + esc(row.requirement) + "</td></tr>";
        }).join("") : '<tr><td colspan="3">Требований к оборудованию нет.</td></tr>') +
        "</tbody></table>" +
        '<div class="actions">' +
          '<button type="button" class="btn" data-action="add-equip">Добавить требование</button>' +
          '<button type="button" class="btn" data-action="del-equip">Удалить требование</button>' +
        "</div>";
    }

    const banner = issues.length
      ? '<div class="warn"><strong>Проверка правил:</strong><br>× Аналог ' + esc(issues[0].analog) +
        " запрещён общим правилом к изделию, но разрешён правилом к позиции «" + esc(issues[0].title) +
        "» — устраните противоречие перед сохранением." +
        (issues.length > 1 ? "<br>Ещё противоречий: " + (issues.length - 1) + "." : "") +
        "</div>"
      : '<div class="ok"><strong>Проверка правил:</strong> противоречий нет, правила можно сохранить.</div>';

    return (
      '<div class="screen"><div class="rules">' +
        '<fieldset class="grow"><legend>Дерево разузлования</legend>' + renderTree(current.tree, true) + "</fieldset>" +
        '<div class="rules-main">' +
          '<div class="tabs" role="tablist">' +
            tabs.map(function (tab) {
              return '<button type="button" role="tab" data-action="tab" data-tab="' + tab[0] + '" aria-selected="' +
                (state.tab === tab[0] ? "true" : "false") + '">' + tab[1] + "</button>";
            }).join("") +
          "</div>" +
          '<div class="tabpanel" role="tabpanel">' + panel + "</div>" +
          banner +
        "</div>" +
      "</div>" +
      '<div class="footer-actions actions">' +
        '<button type="button" class="btn" data-action="save-rules">Сохранить правила</button>' +
        '<button type="button" class="btn" data-action="check-rules">Проверить</button>' +
        '<button type="button" class="btn" data-action="back">Закрыть</button>' +
      "</div></div>"
    );
  }

  function ruleTable(rules, picked, action) {
    if (!rules.length) return '<div class="empty">Правил к этой позиции нет.</div>';
    return (
      "<table><thead><tr><th>Аналог</th><th>Условие применения</th><th>Коэфф. нормы</th><th>Коэфф. износа</th><th>Статус</th></tr></thead><tbody>" +
      rules.map(function (rule, index) {
        return '<tr data-action="' + action + '" data-index="' + index + '" class="' + (index === picked ? "selected" : "") + '">' +
          "<td>" + esc(rule.analog) + "</td><td>" + esc(rule.condition) + "</td><td>" + esc(rule.norm) +
          "</td><td>" + esc(rule.wear) + "</td><td>" + esc(rule.status) + "</td></tr>";
      }).join("") +
      "</tbody></table>"
    );
  }

  function reqTable(reqs, picked) {
    if (!reqs.length) return '<div class="empty">Требований нет.</div>';
    return (
      "<table><thead><tr><th>Свойство</th><th>Ед. изм.</th><th>Мин.</th><th>Макс.</th><th>Источник</th></tr></thead><tbody>" +
      reqs.map(function (req, index) {
        return '<tr data-action="pick-req" data-index="' + index + '" class="' + (index === picked ? "selected" : "") + '">' +
          "<td>" + esc(req.property) + "</td><td>" + esc(req.unit) + "</td><td>" + esc(req.min) +
          "</td><td>" + esc(req.max) + "</td><td>" + esc(req.source) + "</td></tr>";
      }).join("") +
      "</tbody></table>"
    );
  }

  function render() {
    const body = state.screen === "reconfig" ? renderReconfig() : state.screen === "rules" ? renderRules() : renderMain();
    app.innerHTML = chrome(body);
  }

  function closeModal() {
    modal.hidden = true;
    modal.innerHTML = "";
  }

  function openModal(titleText, body, buttons) {
    modal.hidden = false;
    modal.innerHTML =
      '<div class="dialog" role="dialog" aria-modal="true">' +
        "<header>" + esc(titleText) + "</header>" +
        '<div class="body">' + body + "</div>" +
        "<footer>" + buttons.map(function (button) {
          return '<button type="button" class="btn" data-modal="' + button.id + '">' + esc(button.label) + "</button>";
        }).join("") + "</footer>" +
      "</div>";
    const first = modal.querySelector("input, select, button");
    if (first) first.focus();
  }

  function formFields(fields) {
    return fields.map(function (field) {
      if (field.type === "select") {
        return "<label>" + esc(field.label) +
          '<select name="' + field.name + '">' +
          field.options.map(function (option) {
            return '<option' + (option === field.value ? " selected" : "") + ">" + esc(option) + "</option>";
          }).join("") +
          "</select></label>";
      }
      return "<label>" + esc(field.label) +
        '<input name="' + field.name + '" value="' + esc(field.value || "") + '"></label>';
    }).join("");
  }

  function readForm() {
    const values = {};
    modal.querySelectorAll("input, select").forEach(function (el) { values[el.name] = el.value.trim(); });
    return values;
  }

  function showHistory() {
    const current = spec();
    const rows = data.history[current.id] || [];
    const table = "<table><thead><tr><th>Версия</th><th>Дата</th><th>Автор</th><th>Статус</th><th>Причина</th></tr></thead><tbody>" +
      rows.map(function (row) {
        return "<tr><td>" + row.version + "</td><td>" + esc(row.date) + "</td><td>" + esc(row.author) +
          "</td><td>" + esc(row.status) + "</td><td>" + esc(row.reason) + "</td></tr>";
      }).join("") + "</tbody></table>";
    openModal("История версий " + current.code, table, [{ id: "close", label: "Закрыть" }]);
  }

  function showCatalog() {
    openModal(
      "Справочник номенклатуры",
      "<table><thead><tr><th>Код</th><th>Наименование</th><th>Вид</th></tr></thead><tbody>" +
        "<tr><td>20ХГНМ</td><td>Сталь 20ХГНМ ГОСТ 4543-2016</td><td>материал</td></tr>" +
        "<tr><td>20ХН3А</td><td>Сталь 20ХН3А</td><td>материал</td></tr>" +
        "<tr><td>T15K6</td><td>Резец проходной T15K6</td><td>инструмент</td></tr>" +
        "<tr><td>T14K8</td><td>Резец T14K8</td><td>инструмент</td></tr>" +
        "<tr><td>25А</td><td>Круг шлифовальный 25А 300×40</td><td>инструмент</td></tr>" +
      "</tbody></table>",
      [{ id: "close", label: "Закрыть" }]
    );
  }

  function onAction(action, target) {
    const current = spec();
    if (action === "menu") {
      const index = Number(target.dataset.menu);
      state.menu = state.menu === index ? null : index;
      render();
      return;
    }
    state.menu = null;
    if (action === "min") {
      toast("Сворачивание окна в прототипе не выполняется.");
      return;
    }
    if (action === "max") {
      toast("Окно уже занимает всю страницу.");
      return;
    }
    if (action === "close" || action === "back" || action === "noop") {
      if (state.screen === "main" && action !== "back") {
        toast("Это главное окно прототипа.");
        return;
      }
      state.screen = state.screen === "rules" && state.back === "reconfig" ? "reconfig" : "main";
      state.back = "main";
      render();
      return;
    }
    if (action === "select") {
      state.specId = target.dataset.id;
      render();
      return;
    }
    if (action === "reconfig") { openReconfig(); return; }
    if (action === "rules") { openRules(); return; }
    if (action === "history") {
      location.href = "history.html?spec=" + encodeURIComponent(state.specId);
      return;
    }
    if (action === "catalog") { showCatalog(); return; }
    if (action === "about") {
      openModal(
        "Справка",
        "<p>Прототип интерфейса ИС реконфигурации спецификаций Муроммашзавода.</p>" +
          "<p>С главного окна открываются реконфигурация и правила взаимозаменяемости. Данные сессии хранятся в браузере до обновления страницы.</p>",
        [{ id: "close", label: "Закрыть" }]
      );
      return;
    }
    if (action === "import") {
      openModal(
        "Импорт из САПР",
        "<p>Из САПР получена спецификация <strong>" + esc(current.code) + "</strong>. Строки сопоставлены с номенклатурой, создана запись журнала.</p>",
        [{ id: "close", label: "Закрыть" }]
      );
      return;
    }
    if (action === "plan") {
      openModal(
        "Передача в планирование",
        "<p>Спецификация " + esc(current.code) + " версии " + current.version +
          " передана в планирование. Номер передачи: ПЛ-" + (1000 + current.version) + ".</p>",
        [{ id: "close", label: "Закрыть" }]
      );
      return;
    }
    if (action === "report") {
      const rows = demandRows();
      openModal(
        "Сводка " + current.code,
        "<p>" + esc(current.name) + ", версия " + current.version + ", статус «" + esc(current.status) + "».</p>" +
          "<p>Позиций с дефицитом на 50 изделий: " +
          (data.demand[current.id] || []).filter(function (row) { return row.per50 > row.stock; }).length + ".</p>",
        [{ id: "close", label: "Закрыть" }]
      );
      return;
    }
    if (action === "stock") {
      openModal(
        "Остатки ИС склада",
        "<p>Остатки по " + esc(current.code) + " получены " + esc(current.stockAt) + " и сохранены в системе.</p>",
        [{ id: "close", label: "Закрыть" }]
      );
      return;
    }
    if (action === "twist") {
      const node = findNode(current.tree, target.dataset.id);
      if (node && node.children && node.children.length) node.open = !node.open;
      render();
      return;
    }
    if (action === "node") {
      if (state.screen === "rules") {
        state.nodeId = target.dataset.id;
        state.pickRule = 0;
        state.pickReq = 0;
        if (state.tab !== "position") state.tab = "position";
      } else {
        const node = findNode(current.tree, target.dataset.id);
        if (node && node.children && node.children.length) node.open = !node.open;
      }
      render();
      return;
    }
    if (action === "variant") {
      state.variant = Number(target.dataset.index);
      render();
      return;
    }
    if (action === "tab") {
      state.tab = target.dataset.tab;
      render();
      return;
    }
    if (action === "pick-rule") { state.pickRule = Number(target.dataset.index); render(); return; }
    if (action === "pick-req") { state.pickReq = Number(target.dataset.index); render(); return; }
    if (action === "pick-general") { state.pickGeneral = Number(target.dataset.index); render(); return; }
    if (action === "pick-equip") { state.pickEquip = Number(target.dataset.index); render(); return; }
    if (action === "supply") {
      const short = demandRows().filter(function (row) { return row.deficit > 0; });
      const text = short.length
        ? short.map(function (row) { return esc(row.position) + " — " + num(row.deficit); }).join("<br>")
        : "Дефицита нет.";
      openModal(
        "Нехватка в снабжение",
        "<p>Заявка СН-" + (240 + current.version) + " принята по заказу " + esc(state.orderNo) + ".</p><p>" + text + "</p>",
        [{ id: "close", label: "Закрыть" }]
      );
      return;
    }
    if (action === "apply-btn") {
      const reasonInput = app.querySelector('input[name="reason"]');
      const reason = reasonInput ? reasonInput.value.trim() : state.reason;
      if (!reason) { toast("Укажите причину изменения."); return; }
      current.version += 1;
      current.reason = reason;
      current.author = "Иванов И.И.";
      current.date = "02.12.2026";
      current.status = "действует";
      const list = data.history[current.id] || [];
      list.unshift({ version: current.version, date: current.date, author: current.author, status: "действует", reason: reason });
      if (list[1]) list[1].status = "архив";
      data.history[current.id] = list;
      toast("Создана версия " + current.version + ". Запись журнала сохранена.");
      state.screen = "main";
      state.back = "main";
      render();
      return;
    }
    if (action === "add-rule" || action === "add-general") {
      openModal("Новое правило", formFields([
        { name: "analog", label: "Аналог" },
        { name: "condition", label: action === "add-general" ? "Область" : "Условие применения", value: "все операции" },
        { name: "norm", label: "Коэфф. нормы", value: "1,00" },
        { name: "wear", label: "Коэфф. износа", value: "1,00" },
        { name: "status", label: "Статус", type: "select", options: ["разрешён", "запрещён"], value: "разрешён" }
      ]), [
        { id: "ok-rule", label: "Добавить" },
        { id: "close", label: "Отмена" }
      ]);
      modal.dataset.kind = action;
      return;
    }
    if (action === "add-req" || action === "add-equip") {
      const equip = action === "add-equip";
      openModal(equip ? "Требование к оборудованию" : "Требование к свойству", formFields(equip
        ? [
          { name: "operation", label: "Операция" },
          { name: "machine", label: "Оборудование" },
          { name: "requirement", label: "Требование" }
        ]
        : [
          { name: "property", label: "Свойство" },
          { name: "unit", label: "Ед. изм." },
          { name: "min", label: "Мин." },
          { name: "max", label: "Макс.", value: "—" },
          { name: "source", label: "Источник", value: "технолог" }
        ]), [
        { id: "ok-req", label: "Добавить" },
        { id: "close", label: "Отмена" }
      ]);
      modal.dataset.kind = action;
      return;
    }
    if (action === "del-rule" || action === "del-req" || action === "del-general" || action === "del-equip") {
      const pack = rulesPack();
      if (action === "del-general") {
        if (!pack.general.length) { toast("Удалять нечего."); return; }
        pack.general.splice(state.pickGeneral, 1);
        state.pickGeneral = 0;
      } else if (action === "del-equip") {
        if (!pack.equipment.length) { toast("Удалять нечего."); return; }
        pack.equipment.splice(state.pickEquip, 1);
        state.pickEquip = 0;
      } else {
        const pos = pack.positions[state.nodeId];
        if (!pos) { toast("Сначала выберите позицию в дереве."); return; }
        const list = action === "del-rule" ? pos.rules : pos.reqs;
        if (!list.length) { toast("Удалять нечего."); return; }
        list.splice(action === "del-rule" ? state.pickRule : state.pickReq, 1);
        state.pickRule = 0;
        state.pickReq = 0;
      }
      render();
      return;
    }
    if (action === "check-rules") {
      const issues = conflicts(rulesPack());
      toast(issues.length ? "Найдены противоречия: " + issues.length + "." : "Противоречий нет.");
      render();
      return;
    }
    if (action === "save-rules") {
      const issues = conflicts(rulesPack());
      if (issues.length) {
        toast("Сохранение остановлено: устраните противоречие.");
        render();
        return;
      }
      toast("Правила сохранены. Запись журнала создана.");
    }
  }

  app.addEventListener("click", function (event) {
    const target = event.target.closest("[data-action]");
    if (!target || !app.contains(target)) return;
    if (target.dataset.action === "twist") event.stopPropagation();
    onAction(target.dataset.action, target);
  });

  app.addEventListener("dblclick", function (event) {
    const row = event.target.closest('tr[data-action="select"]');
    if (!row) return;
    state.specId = row.dataset.id;
    openReconfig();
  });

  app.addEventListener("submit", function (event) {
    const form = event.target.closest("form");
    if (!form) return;
    event.preventDefault();
    if (form.dataset.action === "search") {
      state.query = new FormData(form).get("q").trim();
      const visible = data.specs.filter(function (item) {
        const q = state.query.toLowerCase();
        return !q || (item.code + " " + item.name + " " + item.order).toLowerCase().indexOf(q) >= 0;
      });
      if (visible.length && !visible.some(function (item) { return item.id === state.specId; })) {
        state.specId = visible[0].id;
      }
      render();
      return;
    }
    if (form.dataset.action === "calc") {
      const qty = Number(new FormData(form).get("qty"));
      const orderNo = String(new FormData(form).get("order") || "").trim();
      if (!qty || qty < 1) { toast("Укажите количество больше нуля."); return; }
      state.qty = qty;
      state.orderNo = orderNo || state.orderNo;
      state.variant = 0;
      toast("Потребность пересчитана на " + qty + " изделий.");
      render();
    }
  });

  modal.addEventListener("click", function (event) {
    if (event.target === modal) { closeModal(); return; }
    const button = event.target.closest("[data-modal]");
    if (!button) return;
    const id = button.dataset.modal;
    if (id === "close") { closeModal(); return; }
    const values = readForm();
    const pack = rulesPack();
    if (id === "ok-rule") {
      if (!values.analog) { toast("Укажите аналог."); return; }
      if (modal.dataset.kind === "add-general") {
        pack.general.push({ analog: values.analog, scope: values.condition || "все позиции", status: values.status });
        state.tab = "general";
        state.pickGeneral = pack.general.length - 1;
      } else {
        const pos = pack.positions[state.nodeId];
        if (!pos) { toast("Выберите позицию."); return; }
        pos.rules.push({
          analog: values.analog,
          condition: values.condition || "—",
          norm: values.norm || "—",
          wear: values.wear || "—",
          status: values.status
        });
        state.pickRule = pos.rules.length - 1;
      }
      closeModal();
      render();
      return;
    }
    if (id === "ok-req") {
      if (modal.dataset.kind === "add-equip") {
        if (!values.operation || !values.requirement) { toast("Заполните операцию и требование."); return; }
        pack.equipment.push({ operation: values.operation, machine: values.machine || "—", requirement: values.requirement });
        state.tab = "equipment";
        state.pickEquip = pack.equipment.length - 1;
      } else {
        const pos = pack.positions[state.nodeId];
        if (!pos || !values.property) { toast("Укажите свойство."); return; }
        pos.reqs.push({
          property: values.property,
          unit: values.unit || "—",
          min: values.min || "—",
          max: values.max || "—",
          source: values.source || "технолог"
        });
        state.pickReq = pos.reqs.length - 1;
      }
      closeModal();
      render();
    }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      if (!modal.hidden) closeModal();
      else if (state.menu !== null) { state.menu = null; render(); }
    }
  });

  render();
})();
