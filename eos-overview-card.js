/* EOS Overview Card 0.1.0 — MIT — no dependencies, credentials or service calls. */
(() => {
  const VERSION = "0.1.0";
  class EosOverviewCard extends HTMLElement {
    static async getConfigElement() {
      // HA lazily loads ha-form with its built-in card editors.
      if (!customElements.get("ha-form") && window.loadCardHelpers) {
        const helpers = await window.loadCardHelpers();
        const card = await helpers.createCardElement({
          type: "entities",
          entities: [],
        });
        await card.constructor.getConfigElement();
      }
      return document.createElement("eos-overview-card-editor");
    }
    static getStubConfig(hass) {
      return {
        entity:
          Object.keys(hass?.states || {}).find(
            (id) =>
              hass.states[id].attributes?.ems_mode &&
              "plan" in hass.states[id].attributes,
          ) || "",
        title: "EOS",
      };
    }
    setConfig(config) {
      if (config.solar_entities && !Array.isArray(config.solar_entities))
        throw new Error("solar_entities must be a list");
      this.config = { ...config };
      if (!this.shadowRoot) this.attachShadow({ mode: "open" });
      this.render();
    }
    set hass(hass) {
      this._hass = hass;
      this.render();
    }
    connectedCallback() {
      this._timer = setInterval(() => this.render(), 15000);
    }
    disconnectedCallback() {
      clearInterval(this._timer);
    }
    getCardSize() {
      return 8;
    }
    getGridOptions() {
      return { columns: 12, min_columns: 6, rows: 8, min_rows: 6 };
    }
    render() {
      if (!this._hass || !this.config) return;
      const c = this.config,
        h = this._hass,
        now = Date.now(),
        de = (c.language || h.language || "en").startsWith("de");
      const t = (a, b) => (de ? a : b),
        unknown = t("Unbekannt", "Unknown");
      const date = (v) => (typeof v === "string" ? Date.parse(v) : NaN);
      const fmt = (v) => {
        if (!Number.isFinite(date(v))) return unknown;
        try {
          return new Intl.DateTimeFormat(de ? "de-DE" : "en-GB", {
            dateStyle: "short",
            timeStyle: "short",
            timeZone: h.config?.time_zone || "UTC",
          }).format(new Date(v));
        } catch {
          return unknown;
        }
      };
      const age = (v) => {
        const d = now - date(v);
        return Number.isFinite(d) && d >= 0
          ? Math.floor(d / 60000) + " min"
          : unknown;
      };
      const e = h.states[c.entity],
        a = e?.attributes || {},
        p = a.plan,
        start = date(p?.valid_from),
        end = date(p?.valid_until),
        checked = date(a.checked_at);
      const fresh =
        Number.isFinite(checked) && checked <= now && now - checked <= 120000;
      const valid =
        e?.state === "online" &&
        fresh &&
        p &&
        Array.isArray(p.instructions) &&
        Number.isFinite(start) &&
        Number.isFinite(end) &&
        start <= now &&
        now < end;
      let headline, help;
      if (!e) {
        headline = t("EOS verbinden", "Connect EOS");
        help = t(
          "Im Karteneditor den EOS-Statussensor auswählen. Fehlt er, zuerst das mitgelieferte HA-Paket einrichten.",
          "Select the EOS status sensor in the card editor. If missing, first install the included HA package.",
        );
      } else if (e.state !== "online") {
        headline = t("EOS nicht erreichbar", "EOS unavailable");
        help = t(
          "Prüfe, ob das EOS-Add-on läuft und der Statussensor die richtige Adresse verwendet.",
          "Check that the EOS add-on is running and the status sensor uses the right address.",
        );
      } else if (!fresh) {
        headline = t("Status veraltet", "Status stale");
        help = t(
          "Die Statusabfrage ist älter als 2 Minuten oder hat keinen gültigen Zeitstempel. Verbindung prüfen.",
          "The status query is older than 2 minutes or has no valid timestamp. Check the connection.",
        );
      } else if (!p) {
        headline =
          Number(a.plan_http_status) === 404
            ? t("Noch kein Energieplan", "No energy plan yet")
            : t("Plan nicht abrufbar", "Plan could not be retrieved");
        help = t(
          "EOS öffnen und Einrichtung sowie Planberechnung prüfen.",
          "Open EOS and check setup and plan calculation.",
        );
      } else if (
        !Array.isArray(p.instructions) ||
        !Number.isFinite(start) ||
        !Number.isFinite(end) ||
        end <= start
      ) {
        headline = t("Plan unvollständig", "Plan incomplete");
        help = t(
          "Die Plandaten enthalten keine gültige Zeitspanne oder Anweisungsliste. EOS prüfen.",
          "The plan has no valid time range or instruction list. Check EOS.",
        );
      } else if (now < start) {
        headline = t("Plan beginnt später", "Plan starts later");
        help = t(
          "Noch keine Empfehlung für jetzt.",
          "No recommendation for the current time.",
        );
      } else if (now >= end) {
        headline = t("Plan abgelaufen", "Plan expired");
        help = t(
          "In EOS eine neue Planberechnung prüfen.",
          "Check for a new plan calculation in EOS.",
        );
      } else {
        headline = t("Dein Energieplan", "Your energy plan");
        help = t(
          "Empfehlungen, keine Schaltbefehle dieser Karte.",
          "Recommendations, not control commands from this card.",
        );
      }
      const open = !!this.shadowRoot.querySelector("details[open]");
      const focus = this.shadowRoot.activeElement?.dataset?.focus;
      this.shadowRoot.innerHTML = `<style>
      :host{display:block;min-width:0}ha-card{display:block;padding:20px;box-sizing:border-box;color:var(--primary-text-color,#202c3b);background:var(--ha-card-background,var(--card-background-color,#fff));border-radius:var(--ha-card-border-radius,20px);overflow:hidden}*{box-sizing:border-box}h2{font-size:1.2rem;margin:10px 0 16px}h3{font-size:1rem;margin:0 0 8px}p{margin:8px 0;line-height:1.5;overflow-wrap:anywhere}.eyebrow{font-size:.75rem;letter-spacing:.08em;text-transform:uppercase;color:var(--secondary-text-color,#637082)}.hero{background:var(--secondary-background-color,#eef4f7);border-left:4px solid var(--primary-color,#00897b);border-radius:12px;padding:14px;margin-bottom:16px}.hero strong{font-size:1.1rem;display:block;line-height:1.5}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.metric{padding:12px;border:1px solid var(--divider-color,#dce3e8);border-radius:12px;min-width:0}.value{display:block;font-size:1.35rem;font-weight:650;margin:6px 0;overflow-wrap:anywhere}.muted{color:var(--secondary-text-color,#637082);font-size:.85rem}.label{font-size:.9rem}.line{padding:10px 0;border-bottom:1px solid var(--divider-color,#dce3e8)}button,summary,a{min-height:44px;font:inherit}button{width:100%;text-align:left;background:none;color:inherit;cursor:pointer}a{display:flex;align-items:center;color:var(--primary-color,#00897b);text-decoration:none;font-weight:600}summary{cursor:pointer;display:flex;align-items:center}details{margin-top:12px}a:focus-visible,button:focus-visible,summary:focus-visible{outline:3px solid var(--primary-color,#00897b);outline-offset:2px}.state{margin:14px 0}.pill{display:inline-block;border:1px solid var(--divider-color,#dce3e8);border-radius:20px;padding:5px 9px;font-size:.8rem;margin:3px 4px 3px 0}ul{padding-left:20px}li{margin:8px 0;overflow-wrap:anywhere}
    </style><ha-card></ha-card>`;
      const root = this.shadowRoot.querySelector("ha-card");
      const add = (parent, tag, text, cls) => {
        const n = document.createElement(tag);
        if (text !== undefined) n.textContent = text;
        if (cls) n.className = cls;
        parent.append(n);
        return n;
      };
      add(root, "div", t("EOS · nur lesend", "EOS · read only"), "eyebrow");
      add(root, "h2", c.title || t("Meine Energie", "My energy"));
      const hero = add(root, "section", undefined, "hero");
      add(hero, "h3", headline);
      add(hero, "p", help, "muted");
      const modes = {
        SELF_CONSUMPTION: t("Solarstrom selbst nutzen", "Use solar at home"),
        FORCED_CHARGE: t("Akku laden", "Charge battery"),
        FORCED_DISCHARGE: t("Akku entladen", "Discharge battery"),
        IDLE: t("Akku bereithalten", "Battery standby"),
        OFF: t("Ausschalten", "Switch off"),
      };
      const device = (i) =>
        i.resource_id ||
        i.actuator_id ||
        (typeof i.id === "string" ? i.id.split("@")[0] : "") ||
        t("Gerät", "Device");
      const action = (i) =>
        i.type === "FRBCInstruction" && !i.abnormal_condition
          ? modes[i.operation_mode_id] ||
            t(
              "Unbekannte Empfehlung – Plan prüfen",
              "Unknown recommendation — check plan",
            )
          : t("Details im EOS-Plan prüfen", "Check details in the EOS plan");
      let upcoming = [];
      if (valid) {
        const current = new Map();
        for (const i of p.instructions) {
          if (!i || typeof i !== "object") continue;
          const at = date(i.execution_time);
          if (at < start || at >= end || !Number.isFinite(at)) continue;
          if (at > now) upcoming.push(i);
          else if (
            !current.has(device(i)) ||
            date(current.get(device(i)).execution_time) < at
          )
            current.set(device(i), i);
        }
        if (!current.size)
          add(
            hero,
            "strong",
            t(
              "Für jetzt keine Anweisung vorhanden",
              "No instruction for the current time",
            ),
          );
        for (const [id, i] of current) {
          add(hero, "strong", action(i));
          add(hero, "div", id, "muted");
        }
        upcoming.sort(
          (x, y) => date(x.execution_time) - date(y.execution_time),
        );
      }
      const status = add(root, "div", undefined, "state");
      add(
        status,
        "span",
        {
          OPTIMIZATION: t("Planung aktiv", "Planning active"),
          PREDICTION: t("Nur Vorhersagen", "Forecasts only"),
          DISABLED: t("Planung aus", "Planning off"),
        }[a.ems_mode] || t("Modus unbekannt", "Mode unknown"),
        "pill",
      );
      add(
        status,
        "p",
        t(
          "Gerätesteuerung: nicht durch diese Karte. Ausführung nicht nachgewiesen.",
          "Device control: not performed by this card. Execution not verified.",
        ),
        "muted",
      );
      const grid = add(root, "div", undefined, "grid");
      const metric = (label, ids, kind) => {
        ids = [...new Set((Array.isArray(ids) ? ids : [ids]).filter(Boolean))];
        const values = ids.map((id) => h.states[id]);
        let value = 0,
          reason = ids.length
            ? ""
            : t("Im Karteneditor auswählen", "Select in card editor");
        for (const s of values) {
          const raw = s?.state,
            u = s?.attributes?.unit_of_measurement,
            n = Number(raw);
          if (
            !s ||
            raw == null ||
            String(raw).trim() === "" ||
            !Number.isFinite(n) ||
            ["unknown", "unavailable"].includes(raw)
          ) {
            reason = t("Quelle nicht verfügbar", "Source unavailable");
            break;
          }
          if (
            (kind === "power" && !["W", "kW"].includes(u)) ||
            (kind === "soc" && (u !== "%" || n < 0 || n > 100)) ||
            (kind === "price" && !["EUR/kWh", "€/kWh", "ct/kWh"].includes(u)) ||
            (kind === "energy" && u !== "kWh")
          ) {
            reason = t(
              "Einheit oder Wertebereich prüfen",
              "Check unit or value range",
            );
            break;
          }
          value +=
            n *
            (kind === "power" && u === "kW"
              ? 1000
              : kind === "price" && u === "ct/kWh"
                ? 0.01
                : 1);
        }
        const box = add(
          grid,
          ids.length === 1 ? "button" : "div",
          undefined,
          "metric",
        );
        if (ids.length === 1) {
          box.type = "button";
          box.dataset.focus = kind + ids[0];
          box.addEventListener("click", () =>
            this.dispatchEvent(
              new CustomEvent("hass-more-info", {
                detail: { entityId: ids[0] },
                bubbles: true,
                composed: true,
              }),
            ),
          );
        }
        add(box, "span", label, "label");
        add(
          box,
          "span",
          reason
            ? "—"
            : new Intl.NumberFormat(de ? "de-DE" : "en-GB", {
                maximumFractionDigits:
                  kind === "price" ? 2 : kind === "energy" ? 2 : 0,
              }).format(kind === "price" ? value * 100 : value) +
                " " +
                { power: "W", soc: "%", price: "ct/kWh", energy: "kWh" }[kind],
          "value",
        );
        add(
          box,
          "span",
          reason ||
            (kind === "power" && label === t("Netz", "Grid")
              ? t("+ Bezug · − Einspeisung", "+ import · − export")
              : kind === "price"
                ? t("Arbeitspreis", "Energy rate")
                : t(
                    "HA-Wert · keine Frischegarantie",
                    "HA value · freshness unverified",
                  )),
          "muted",
        );
        return { ids, values };
      };
      const sources = [];
      sources.push(
        metric(t("Solar gesamt", "Total solar"), c.solar_entities, "power"),
      );
      sources.push(metric(t("Netz", "Grid"), c.grid_entity, "power"));
      sources.push(
        metric(t("Akkustand", "Battery charge"), c.battery_entity, "soc"),
      );
      sources.push(
        metric(t("Strompreis", "Electricity price"), c.price_entity, "price"),
      );
      if (c.forecast_entity)
        sources.push(
          metric(
            t("Solarprognose morgen", "Solar forecast tomorrow"),
            c.forecast_entity,
            "energy",
          ),
        );
      if (p) {
        add(
          root,
          "p",
          t("Plan berechnet: ", "Plan calculated: ") + fmt(p.generated_at),
          "muted",
        );
        add(
          root,
          "p",
          t("Gültig: ", "Valid: ") +
            fmt(p.valid_from) +
            " – " +
            fmt(p.valid_until),
          "muted",
        );
      }
      if (valid) {
        const section = add(root, "section", undefined, "line");
        add(section, "h3", t("Als Nächstes", "Up next"));
        if (!upcoming.length)
          add(
            section,
            "p",
            t(
              "Keine weitere Änderung im vorliegenden Plan.",
              "No further change in this plan.",
            ),
          );
        else
          for (const i of upcoming.slice(0, 3))
            add(
              section,
              "p",
              fmt(i.execution_time) + " · " + device(i) + ": " + action(i),
            );
        if (upcoming.length > 3)
          add(
            section,
            "p",
            t("Weitere Schritte im EOS-Plan.", "More steps in the EOS plan."),
          );
      }
      const details = add(root, "details");
      details.open = open;
      const summary = add(
        details,
        "summary",
        t("Datenquellen & Diagnose", "Data sources & diagnostics"),
      );
      summary.dataset.focus = "details";
      add(
        details,
        "p",
        t("EOS-Abfrage: ", "EOS query: ") +
          fmt(a.checked_at) +
          " (" +
          age(a.checked_at) +
          ")",
      );
      add(
        details,
        "p",
        t("Statussensor: ", "Status sensor: ") +
          (c.entity || t("nicht ausgewählt", "not selected")),
      );
      for (const { ids, values } of sources)
        ids.forEach((id, i) =>
          add(
            details,
            "p",
            id +
              " · " +
              t("HA-Aktualisierung: ", "HA update: ") +
              fmt(values[i]?.last_updated),
            "muted",
          ),
        );
      add(
        details,
        "p",
        t(
          "HA-Aktualisierung ist kein Nachweis einer neuen Gerätemessung. Fehlende Solarquellen werden nicht als 0 W addiert.",
          "An HA update does not prove a new device measurement. Missing solar sources are not treated as 0 W.",
        ),
        "muted",
      );
      add(details, "p", "EOS Overview Card " + VERSION, "muted");
      if (
        typeof c.url === "string" &&
        /^\/(?!\/)/.test(c.url) &&
        !/[\\\s]/.test(c.url)
      ) {
        const link = add(root, "a", t("EOS öffnen →", "Open EOS →"));
        link.href = c.url;
        link.dataset.focus = "link";
      }
      if (focus)
        Array.from(this.shadowRoot.querySelectorAll("[data-focus]"))
          .find((el) => el.dataset.focus === focus)
          ?.focus({ preventScroll: true });
    }
  }
  class EosOverviewCardEditor extends HTMLElement {
    setConfig(config) {
      this._config = { ...config };
      this.render();
    }
    set hass(hass) {
      this._hass = hass;
      if (this._form) this._form.hass = hass;
      else this.render();
    }
    render() {
      if (!this._config || !this._hass) return;
      if (!this.shadowRoot) this.attachShadow({ mode: "open" });
      const de = (this._hass.language || "en").startsWith("de"),
        t = (a, b) => (de ? a : b);
      this.shadowRoot.replaceChildren();
      const info = document.createElement("p");
      info.textContent = t(
        "Zuerst den EOS-Statussensor wählen. Solar: alle Anlagen auswählen, einschließlich Balkonkraftwerk. Beim Netz gilt: positiv = Bezug. Akkustand muss % liefern.",
        "First select the EOS status sensor. Solar: select all systems, including balcony solar. Grid: positive means import. Battery charge must use %.",
      );
      this.shadowRoot.append(info);
      const f = document.createElement("ha-form");
      f.hass = this._hass;
      f.data = this._config;
      const entity = (name, label, multiple = false) => ({
        name,
        label,
        selector: {
          entity: { domain: "sensor", ...(multiple ? { multiple: true } : {}) },
        },
      });
      f.schema = [
        { name: "title", label: t("Titel", "Title"), selector: { text: {} } },
        entity(
          "entity",
          t("EOS-Statussensor (Pflicht)", "EOS status sensor (required)"),
        ),
        entity(
          "solar_entities",
          t(
            "Solar: alle Leistungs-Sensoren (W/kW)",
            "Solar: all power sensors (W/kW)",
          ),
          true,
        ),
        entity("grid_entity", t("Netzleistung (W/kW)", "Grid power (W/kW)")),
        entity("battery_entity", t("Akkustand (%)", "Battery charge (%)")),
        entity(
          "price_entity",
          t(
            "Strompreis (EUR/kWh oder ct/kWh)",
            "Electricity price (EUR/kWh or ct/kWh)",
          ),
        ),
        entity(
          "forecast_entity",
          t(
            "Solarprognose morgen (kWh, optional)",
            "Solar forecast tomorrow (kWh, optional)",
          ),
        ),
        {
          name: "url",
          label: t(
            "EOS-Link (lokaler Pfad, optional)",
            "EOS link (local path, optional)",
          ),
          selector: { text: {} },
        },
      ];
      f.computeLabel = (s) => s.label;
      f.addEventListener("value-changed", (ev) => {
        this._config = { ...this._config, ...ev.detail.value };
        this.dispatchEvent(
          new CustomEvent("config-changed", {
            detail: { config: this._config },
            bubbles: true,
            composed: true,
          }),
        );
      });
      this._form = f;
      this.shadowRoot.append(f);
    }
  }
  if (!customElements.get("eos-overview-card"))
    customElements.define("eos-overview-card", EosOverviewCard);
  if (!customElements.get("eos-overview-card-editor"))
    customElements.define("eos-overview-card-editor", EosOverviewCardEditor);
  window.customCards = window.customCards || [];
  if (!window.customCards.some((c) => c.type === "eos-overview-card"))
    window.customCards.push({
      type: "eos-overview-card",
      name: "EOS Overview",
      description:
        "EOS plan, solar, grid and battery / EOS-Plan, Solar, Netz und Akku",
      preview: true,
    });
})();
