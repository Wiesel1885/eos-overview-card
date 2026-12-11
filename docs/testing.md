# Verification and limitations

The release includes 21 browser regression checks with synthetic states:
current versus future recommendations, solar and price units, missing/offline/stale
status, future clock, missing/failed/expired/future/malformed plans, unavailable or
empty solar values, wrong units, invalid SoC, markup/link injection, retained
expanded details, more-info events and editor configuration events.

The initial version was also exercised in a real Home Assistant session at
360/390/768/1366-pixel browser widths, German/English and light/dark themes,
including the real HA form. These are viewport tests, not physical handset
certification. No household states, screenshots, addresses or credentials are
included here. `demo.png` uses entirely synthetic data.

Supported plan contract: EOS 0.4.0rc6 REST config and energy-management plan.
Newer EOS versions and all device adapters have not been exhaustively certified.
HACS custom-repository layout is provided; default HACS catalog inclusion is
not claimed. No actuator control, hardware freshness guarantee or savings
calculation is implemented.
