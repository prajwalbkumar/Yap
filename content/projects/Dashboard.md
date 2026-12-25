---
say: "There are 129 Revit models across 19 series. I wanted to know which ones needed a look without having to open all 129 first."
type: "project"
title: "BIM Health Dashboard"
order: 3
slug: "projects/bim-health"
date: 2026-12-25
status: "Shipped"
description: "Model checks for 129 Revit models across 19 series."
tags: ["computational-design", "architecture"]
---
Say I open the file and the other half of the building is missing. Has someone moved it? Or did the link just not load?

## Where I’d look first

I’d start with the list of unloaded links. Then I’d check which of the 19 series the model belongs to. The same filename in two different folders can give you two very different buildings.

The [link reloader](Reloader.md) handles linked files. See [[Reloader#Matching files|how the filenames are matched]].
