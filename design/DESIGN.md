---
version: alpha
name: Instrument
description: "For apps that watch things: sensors, telemetry, asset monitoring,
  operations rooms, energy and networks. The reader keeps it open all day and
  trusts it because nothing in it is decoration. A lab instrument kept by
  careful people."
colors:
  primary: "#8a5a00"
  primary-hover: "#794f00"
  primary-active: "#694400"
  background: "#f4f2ed"
  surface: "#fbfaf6"
  surface-container: "#eae7e0"
  on-surface: "#1c1915"
  on-surface-variant: "#5d574f"
  outline: "#d5d0c6"
  on-primary: "#ffffff"
  info: "#1f6fb5"
  header: "#1d4ed8"
  on-header: "#ffffff"
  header-accent: "#bfdbfe"
  chart-1: "#8a5a00"
  chart-2: "#616bbf"
  chart-3: "#578429"
  chart-4: "#a25491"
  chart-5: "#268769"
  chart-6: "#cf6965"
  chart-7: "#00829a"
  chart-8: "#4f0d00"
  primary-dark: "#f7b83d"
  primary-hover-dark: "#f8c154"
  primary-active-dark: "#f9c96c"
  background-dark: "#0d1013"
  surface-dark: "#15191c"
  surface-container-dark: "#1e2327"
  on-surface-dark: "#eceff2"
  on-surface-variant-dark: "#9da2a8"
  outline-dark: "#2d3135"
  on-primary-dark: "#1c0e00"
  success-dark: "#61cb7c"
  danger-dark: "#f66d67"
  info-dark: "#6ebcfc"
  header-dark: "#1e40af"
  on-header-dark: "#ffffff"
  header-accent-dark: "#bfdbfe"
  chart-1-dark: "#f7b83d"
  chart-2-dark: "#8f9cf5"
  chart-3-dark: "#8ea43d"
  chart-4-dark: "#e490d0"
  chart-5-dark: "#63c98e"
  chart-6-dark: "#f98e88"
  chart-7-dark: "#29d5e4"
  chart-8-dark: "#9f6532"
typography:
  body-md:
    fontFamily: '"Segoe UI", "Helvetica Neue", Arial, "Microsoft YaHei", "PingFang
      SC", sans-serif'
    fontSize: 13px
    lineHeight: 1.45
  headline-sm:
    fontSize: 14px
  headline-lg:
    fontSize: 22px
    fontWeight: 500
    letterSpacing: -0.03em
rounded:
  md: 8px
spacing:
  sm: 10px
  md: 16px
---

# Instrument

## Overview

For apps that watch things: sensors, telemetry, asset monitoring, operations rooms, energy and networks. The reader keeps it open all day and trusts it because nothing in it is decoration. A lab instrument kept by careful people.

## Colors

Graphite in three steps of lightness in dark mode, warm paper in light mode, with one amber. Amber is for what was measured and for the one primary control: every figure is amber. Information blue marks an instrument's state where the design states it. The ground is neutral so status colors read at full strength.

## Typography

A system sans at a medium weight for everything a person reads, and a monospace for everything an instrument measured: readings, counts and chart values. A number without a unit or a time is not a reading. Content a behavior draws inherits the page's font and size.

## Layout

Favor docked panels on both sides when live readings and selected-asset details each need their own persistent space.

## Elevation & Depth

No shadow, glow or blur. Depth is the step between the three surface tones and a one-pixel rule.

## Shapes

Moderate round corners on blocks and controls; chips stay fully round.

## Components

- **KPI:** live readings with unit and time, in the monospace figure face; a `target` gives a gauge.
- **List:** assets or sensors ordered by state, with the last reading as the subtitle; a `trend` shows a reading over time.
- **Selector:** chips for a category or a level; `steps` for an ordered sequence such as dates or phases.
- **Chart:** sorted bars to rank, a donut only for parts of one whole.
- **Buttons:** one primary action in a panel, labeled with a short verb.

## Map

A dark gray basemap in dark mode. Assets are points colored by state, with the status colors; keep the legend to the states in use.

## Do's and Don'ts

- Do give every reading a unit and a time.
- Do keep amber for measured values and the primary action.
- Don't add a glow, a gradient or a floating card.
- Don't show a reading that is stale without saying so.
