---
say: "Move a file on the shared drive and Revit loses it. I got tired of pointing at the same folder over and over, so I wrote a little pyRevit tool to do the pointing."
type: "project"
title: "pyRevit Link Auto-Reloader"
order: 1
slug: "projects/link-reloader"
date: 2026-12-25
status: "Shipped"
description: "A small tool for keeping Revit links in sync."
tags: ["computational-design", "architecture"]
---
A pyRevit tool that reloads linked models from a shared drive.

## Matching files

It looks for each linked model by filename, reloads it if it finds a match, and reports links it couldn’t find.

There’s more on the model checks in [[Dashboard|the BIM Health Dashboard]].
