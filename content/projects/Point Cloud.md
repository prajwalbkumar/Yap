---
say: "I wanted to walk around a room with a camera and get a 3D model out of it. Twelve hours later it was two in the morning and I couldn’t tell if I’d made a breakthrough or a room full of noise. I’ve left that one alone for a bit."
type: "project"
title: "Depth-to-Point-Cloud Pipeline"
order: 2
slug: "projects/point-cloud"
date: 2026-12-25
status: "Set aside"
description: "Turning walkthrough video into coloured point clouds."
tags: ["computational-design", "ai-engineering"]
---
Pause a walkthrough video. Pick a pixel on the back of a chair. How far away is it?

That’s the bit I gave to an AI model, Depth Anything V3. It estimates depth for each pixel. With Open3D I could turn the colours and depths into points in space.

Now go forward one frame. The camera moved. The chair didn’t. I need both sets of points to land on the same chair.

## A reconstruction I set aside

The COLMAP reconstruction looked clean. After twelve hours on a neural radiance field, I was still squinting at the result.

The test I’d use if I picked this up again is embarrassingly simple. Step sideways in the reconstruction. Do I still have one chair?
