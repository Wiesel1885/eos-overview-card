# EOS Overview Card

Native, read-only Home Assistant dashboard card for Akkudoktor EOS. German and
English; mobile-friendly; visual card editor; no build tools or dependencies.

Shows the current recommendation, next plan steps, validity, mode, solar power,
grid power, battery charge, electricity price and optional tomorrow solar forecast.
No device commands, browser-side EOS requests, tokens or automatic setup changes.

[Deutsche Anleitung](README.de.md) · [Releases](https://github.com/Wiesel1885/eos-overview-card/releases) · [Changelog](CHANGELOG.md)

![Synthetic demonstration, not live measurements](docs/demo.png)

## Installation

### HACS custom repository

1. Open HACS → menu → **Custom repositories**.
2. Add `https://github.com/Wiesel1885/eos-overview-card` with type **Dashboard**.
3. Find **EOS Overview Card**, download the latest release, then reload the browser.
4. Check Settings → Dashboards → Resources (advanced mode): the module should be
   `/hacsfiles/eos-overview-card/eos-overview-card.js`. Add it if HACS did not.
5. Edit a test dashboard → Add card → **EOS Overview**. Choose the EOS status
   sensor and optional measurement sensors in the visual editor.

This is a custom repository, **not an entry in the HACS default catalog**.
HACS installs only this frontend file; backend setup below is still required.

### Manual installation / migration

Download `eos-overview-card.js` from the release, place it in
`/config/www/eos-overview-card.js`, and register the JavaScript module
`/local/eos-overview-card.js?v=0.1.0`. Reload and add the card as above.
When switching to HACS, remove the old manual resource registration and keep only
one resource. Existing `custom:eos-overview-card` configurations remain usable.

## Status sensor: required once

HACS installs only the frontend card. It does not create EOS sensors or configure
an EOS add-on. If no status sensor exists:

1. Set `YOUR_EOS_HOST` in `eos-status-package.yaml` to the EOS API hostname
   reachable by Home Assistant (not an ingress page or a browser URL).
2. If packages are already enabled, place the file in the existing package
   directory. Otherwise merge `packages: !include_dir_named packages` into the
   existing `homeassistant:` section of configuration.yaml; do not duplicate it.
3. Run Home Assistant's configuration check and restart HA (or reload REST
   commands and template entities if appropriate). Keep a configuration backup.
4. Select the resulting `sensor.eos_card_status`. Wait up to one minute.

The API stays on your trusted network; credentials, if required by a proxy,
belong in server-side configuration, never the card. The sample targets EOS rc6
`/v1/config` and `/v1/energy-management/plan` and must match your EOS version.

## Example

```yaml
type: custom:eos-overview-card
title: Meine Energie
entity: sensor.eos_card_status
solar_entities:
  - sensor.main_solar_power
  - sensor.balcony_solar_power
grid_entity: sensor.grid_power
battery_entity: sensor.battery_charge
price_entity: sensor.electricity_price
forecast_entity: sensor.solar_tomorrow
url: /hassio/ingress/YOUR_ADDON_SLUG
```

All measurement fields and the link are optional. `language: de` or `en` overrides
HA language. `solar_entities` is a list of W/kW sources: include balcony solar,
but **do not select an aggregate together with its components**. Missing inputs
make the entire sum unavailable. Grid expects positive import, negative export;
use a correctly signed template sensor if your meter uses another convention.
Battery requires %, price EUR/kWh, €/kWh or ct/kWh, forecast kWh.
Tap a single measurement to open HA's entity details/history.

## Trust and data contract

The status sensor must expose `online` only for a successful config query,
`checked_at` (ISO timestamp), `ems_mode`, original `plan` JSON and
`plan_http_status`. Plan validity must be bounded and instructions an array.
FRBC recommendations are grouped per resource; unknown types/modes direct users
to EOS. Only instructions inside the current plan validity are shown.

Status older than 120 seconds hides recommendations. A local 15-second timer
updates expiry even if HA sends no new states; it never polls the server.
A plan is not evidence that an actuator executed it. HA entity timestamps are
shown as HA updates, not sensor measurement freshness. Values may be retained by
integrations. No guessed savings, energy balances or physical control claims.

## Development and rollback

No compilation required. Browser regression tests use only synthetic data:

```sh
python -m venv /tmp/eos-card-venv
/tmp/eos-card-venv/bin/pip install -r requirements-dev.txt
/tmp/eos-card-venv/bin/python -m playwright install chromium
node --check eos-overview-card.js
/tmp/eos-card-venv/bin/python tests/test_card.py
```

Set `CHROMIUM_PATH` to an existing Chromium executable to use it instead of the
Playwright download. [The optional GitHub Actions template](docs/github-actions-test.yml)
runs the same tests. To enable it, copy it to `.github/workflows/test.yml` using
credentials with workflow-write permission. CI is not enabled in this initial
publication. See [testing notes](docs/testing.md).
For rollback remove the test card/view and its resource registration, then move
the installed file to a backup location. Leave existing cards and EOS untouched.
License: MIT. Independent community project; not an official EOS release.
