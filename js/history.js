(function () {
  const data = APP_DATA;
  const params = new URLSearchParams(location.search);
  const state = {
    specId: params.get("spec") || "mb210",
    role: "technologist",
    author: "",
    type: "",
    from: "",
    to: "",
    fileName: "",
    picked: [],
    loaded: null,
    compare: null,
    denied: false
  };

  const app = document.getElementById("app");
  const toastEl = document.getElementById("toast");
  let toastTimer = 0;

  function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function toast(text) {
    toastEl.hidden = false;
    toastEl.textContent = text;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, 3400);
  }

  function specById(id) {
    return data.specs.find(function (item) { return item.id === id; });
  }

  function parseDate(text) {
    const parts = String(text).slice(0, 10).split(".");
    return new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]));
  }

  function rowsFor(specId) {
    return (data.history[specId] || []).map(function (row) {
      return Object.assign({ specId: specId }, row);
    });
  }

  function visibleRows() {
    if (state.role === "none") return [];
    const source = state.role === "security"
      ? data.specs.flatMap(function (item) { return rowsFor(item.id); })
      : rowsFor(state.specId);
    return source.filter(function (row) {
      if (state.author && row.author !== state.author) return false;
      if (state.type && row.type !== state.type) return false;
      const date = parseDate(row.date);
      if (state.from && date < parseDate(state.from.split("-").reverse().join("."))) return false;
      if (state.to && date > parseDate(state.to.split("-").reverse().join("."))) return false;
      return true;
    });
  }

  function authors() {
    const set = {};
    data.specs.forEach(function (item) {
      (data.history[item.id] || []).forEach(function (row) { set[row.author] = true; });
    });
    return Object.keys(set);
  }

  function keyOf(row) {
    return row.specId + ":" + row.version;
  }

  function spanChanges(list) {
    const ordered = list.slice().sort(function (a, b) { return a.version - b.version; });
    const lo = ordered[0].version;
    const hi = ordered[1].version;
    const specId = ordered[1].specId;
    const bag = { positions: [], norms: [], rules: [] };
    (data.history[specId] || []).forEach(function (row) {
      if (row.version <= lo || row.version > hi) return;
      ["positions", "norms", "rules"].forEach(function (kind) {
        (row[kind] || []).forEach(function (line) {
          bag[kind].push("версия " + row.version + ": " + line);
        });
      });
    });
    return { from: ordered[0], to: ordered[1], bag: bag };
  }

  function render() {
    const current = specById(state.specId) || data.specs[0];
    state.specId = current.id;
    if (!state.fileName) state.fileName = "история_" + current.code + ".txt";
    const ib = state.role === "security";
    const blocked = state.role === "none";
    const rows = visibleRows();
    const title = ib
      ? "История версий — все спецификации [Специалист ИБ]"
      : "История версий — " + current.code + " (" + current.name + ")";

    app.innerHTML =
      '<header class="titlebar"><h1>' + esc(title) + '</h1>' +
        '<a class="btn" href="index.html">К базе спецификаций</a></header>' +
      '<div class="stack">' +
        '<form class="fields" data-action="role">' +
          '<label>Роль <select name="role">' +
            option("technologist", "Технолог", state.role) +
            option("constructor", "Конструктор", state.role) +
            option("security", "Специалист ИБ", state.role) +
            option("none", "Нет прав на просмотр", state.role) +
          "</select></label>" +
          (ib ? "" :
            '<label>Спецификация <select name="spec">' +
              data.specs.map(function (item) {
                return '<option value="' + esc(item.id) + '"' + (item.id === state.specId ? " selected" : "") + ">" +
                  esc(item.code + " — " + item.name) + "</option>";
              }).join("") +
            "</select></label>") +
        "</form>" +
        (blocked ? deniedBlock() : filters() + table(rows, ib) + panels(rows, ib)) +
      "</div>";
  }

  function option(value, label, current) {
    return '<option value="' + value + '"' + (value === current ? " selected" : "") + ">" + esc(label) + "</option>";
  }

  function deniedBlock() {
    return '<div class="warn"><strong>Нет прав на просмотр спецификации.</strong><br>Попытка записана в журнал действий. Данные спецификации не изменились.</div>';
  }

  function filters() {
    return '<form class="fields" data-action="filter">' +
      '<label>Период с <input type="date" name="from" value="' + esc(state.from) + '"></label>' +
      '<label>по <input type="date" name="to" value="' + esc(state.to) + '"></label>' +
      '<label>Автор <select name="author"><option value="">все</option>' +
        authors().map(function (name) {
          return '<option' + (name === state.author ? " selected" : "") + ">" + esc(name) + "</option>";
        }).join("") +
      "</select></label>" +
      '<label>Тип изменения <select name="type">' +
        option("", "все", state.type) +
        option("спецификация", "спецификация", state.type) +
        option("правила", "правила", state.type) +
        option("импорт", "импорт", state.type) +
      "</select></label>" +
      '<button type="submit" class="btn">Отфильтровать</button>' +
      '<button type="button" class="btn" data-action="reset-filter">Сбросить</button>' +
    "</form>";
  }

  function table(rows, ib) {
    const head = "<tr><th></th>" + (ib ? "<th>Спецификация</th>" : "") +
      "<th>Версия</th><th>Дата</th><th>Автор</th><th>Тип</th><th>Причина</th><th>Статус</th></tr>";
    const body = rows.length ? rows.map(function (row) {
      const key = keyOf(row);
      const spec = specById(row.specId);
      return '<tr data-action="row" data-key="' + esc(key) + '" class="' + (state.picked.indexOf(key) >= 0 ? "selected" : "") + '">' +
        '<td><input type="checkbox" data-action="pick" data-key="' + esc(key) + '"' + (state.picked.indexOf(key) >= 0 ? " checked" : "") + "></td>" +
        (ib ? "<td>" + esc(spec.code) + "</td>" : "") +
        "<td>" + row.version + "</td><td>" + esc(row.date) + "</td><td>" + esc(row.author) + "</td><td>" + esc(row.type) +
        "</td><td>" + esc(row.reason) + "</td><td>" + esc(row.status) + "</td></tr>";
    }).join("") : '<tr><td colspan="8">Изменений по фильтру нет.</td></tr>';
    return '<fieldset><legend>Список версий</legend><div class="table-wrap"><table><thead>' + head + "</thead><tbody>" + body + "</tbody></table></div>" +
      '<div class="actions" style="margin-top:8px">' +
        '<button type="button" class="btn" data-action="compare">Сравнить</button>' +
        (state.role === "security" ? "" : '<button type="button" class="btn" data-action="load">Загрузить версию</button>') +
        (state.role === "security" ? '<button type="button" class="btn" data-action="journal">Показать журнал действий</button>' : "") +
      "</div></fieldset>";
  }

  function panels(rows, ib) {
    let html = "";
    if (state.compare) {
      const bag = state.compare.bag;
      html += '<fieldset><legend>Различия версии ' + state.compare.to.version + " относительно версии " + state.compare.from.version + "</legend>" +
        group("Заменённые позиции", bag.positions) +
        group("Изменённые нормы расхода", bag.norms) +
        group("Правила взаимозаменяемости", bag.rules) +
      "</fieldset>";
    }
    if (state.loaded && state.role !== "security") {
      html += '<fieldset><legend>Состав версии ' + state.loaded.version + "</legend><ul>" +
        (state.loaded.composition || []).map(function (line) { return "<li>" + esc(line) + "</li>"; }).join("") +
        "</ul><p>Действующая спецификация не изменена. Версия открыта только для просмотра.</p></fieldset>";
    }
    if (ib && state.showJournal) {
      html += '<fieldset><legend>Журнал действий пользователей</legend><div class="table-wrap"><table><thead><tr>' +
        "<th>Дата</th><th>Пользователь</th><th>Действие</th><th>Объект</th><th>Результат</th></tr></thead><tbody>" +
        data.audit.map(function (row) {
          return "<tr><td>" + esc(row.date) + "</td><td>" + esc(row.user) + "</td><td>" + esc(row.action) +
            "</td><td>" + esc(row.object) + "</td><td>" + esc(row.result) + "</td></tr>";
        }).join("") +
        "</tbody></table></div><p>Специалист ИБ просматривает журнал и не изменяет данные.</p></fieldset>";
    }
    html += '<form class="fields" data-action="export">' +
      '<label>Файл <input type="text" name="file" value="' + esc(state.fileName) + '"></label>' +
      '<button type="submit" class="btn">Выгрузить историю</button>' +
      "</form>";
    return html;
  }

  function group(title, lines) {
    if (!lines.length) return "<p><strong>" + esc(title) + ":</strong> нет</p>";
    return "<p><strong>" + esc(title) + "</strong></p><ul>" +
      lines.map(function (line) { return "<li>" + esc(line) + "</li>"; }).join("") + "</ul>";
  }

  function selectedRows() {
    const all = data.specs.flatMap(function (item) { return rowsFor(item.id); });
    return state.picked.map(function (key) {
      return all.find(function (row) { return keyOf(row) === key; });
    }).filter(Boolean);
  }

  function logExport(ok) {
    const current = specById(state.specId);
    data.audit.unshift({
      date: "04.12.2026 20:15",
      user: "Иванов И.И.",
      action: ok ? "выгрузка истории" : "ошибка выгрузки",
      object: state.role === "security" ? "все спецификации" : current.code,
      result: ok ? "файл записан" : "файл не записан"
    });
  }

  function badFileName(name) {
    return !name || /[\\/:*?"<>|]/.test(name) || name === "ошибка";
  }

  app.addEventListener("change", function (event) {
    const form = event.target.form;
    if (form && form.dataset.action === "role") {
      const nextRole = form.role.value;
      if (nextRole === "none" && state.role !== "none") {
        data.audit.unshift({
          date: "04.12.2026 20:16",
          user: "Орлов А.А.",
          action: "отказ в доступе",
          object: specById(state.specId).code,
          result: "нет прав на просмотр"
        });
        toast("Нет прав на просмотр. Попытка записана в журнал.");
      }
      state.role = nextRole;
      state.picked = [];
      state.compare = null;
      state.loaded = null;
      state.showJournal = nextRole === "security";
      if (form.spec) state.specId = form.spec.value;
      render();
      return;
    }
    if (form && form.dataset.action === "role" ) return;
    if (event.target.name === "spec" && event.target.form && event.target.form.dataset.action === "role") {
      state.specId = event.target.value;
      state.fileName = "";
      state.picked = [];
      state.compare = null;
      state.loaded = null;
      render();
    }
  });

  app.addEventListener("click", function (event) {
    const pick = event.target.closest("[data-action='pick']");
    if (pick) {
      const key = pick.dataset.key;
      const has = state.picked.indexOf(key);
      if (has >= 0) state.picked.splice(has, 1);
      else {
        if (state.picked.length === 2) state.picked.shift();
        state.picked.push(key);
      }
      render();
      return;
    }
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const action = button.dataset.action;
    if (action === "reset-filter") {
      state.author = "";
      state.type = "";
      state.from = "";
      state.to = "";
      render();
      return;
    }
    if (action === "compare") {
      const chosen = selectedRows();
      if (chosen.length !== 2) { toast("Отметьте две версии."); return; }
      if (chosen[0].specId !== chosen[1].specId) { toast("Сравнивать можно версии одной спецификации."); return; }
      state.compare = spanChanges(chosen);
      render();
      return;
    }
    if (action === "load") {
      const chosen = selectedRows();
      if (chosen.length !== 1) { toast("Для загрузки оставьте отмеченной одну версию."); return; }
      state.loaded = chosen[0];
      toast("Версия " + chosen[0].version + " открыта для просмотра. Спецификация не изменена.");
      render();
      return;
    }
    if (action === "journal") {
      state.showJournal = true;
      render();
    }
  });

  app.addEventListener("submit", function (event) {
    event.preventDefault();
    const form = event.target;
    if (form.dataset.action === "filter") {
      const values = new FormData(form);
      state.from = String(values.get("from") || "");
      state.to = String(values.get("to") || "");
      state.author = String(values.get("author") || "");
      state.type = String(values.get("type") || "");
      state.compare = null;
      toast("Показаны изменения по фильтру.");
      render();
      return;
    }
    if (form.dataset.action === "export") {
      state.fileName = String(new FormData(form).get("file") || "").trim();
      if (badFileName(state.fileName)) {
        logExport(false);
        toast("Не удалось записать файл. Укажите другое имя без символов \\ / : * ? \" < > |.");
        render();
        return;
      }
      const lines = ["История версий"];
      visibleRows().forEach(function (row) {
        const spec = specById(row.specId);
        lines.push([spec.code, "версия " + row.version, row.date, row.author, row.type, row.status, row.reason].join("\t"));
      });
      if (state.role === "security") {
        lines.push("");
        lines.push("Журнал действий");
        data.audit.forEach(function (row) {
          lines.push([row.date, row.user, row.action, row.object, row.result].join("\t"));
        });
      }
      const blob = new Blob([lines.join("\r\n")], { type: "text/plain;charset=utf-8" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = state.fileName;
      link.click();
      URL.revokeObjectURL(link.href);
      logExport(true);
      toast("История выгружена. Выгрузка записана в журнал.");
      render();
    }
  });

  render();
})();
