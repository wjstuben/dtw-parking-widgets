# DTW Parking Widgets

[Scriptable](https://scriptable.app) widgets for iPhone showing live availability in the McNamara Long Term parking garage at Detroit Metro Airport (DTW).

| Script | Widget |
| --- | --- |
| `dtw-mcnamara-medium.js` | Medium home screen widget: lot total plus a bar for each of the 10 levels |
| `dtw-mcnamara-lockscreen.js` | Lock screen widget: circular gauge, rectangular, or inline |

## Install

1. In Scriptable, create a new script and paste in the contents of one of the files.
2. Add a Scriptable widget to your home screen or lock screen, long-press it, and choose the script.

## Data source

Live data comes from the FlyFruition parking feed used on metroairport.com:

```
https://pages.flyfruition.com/api/widgets/dtw/parking-lot-status/data
```

The scripts find the lot by name ("McNamara Long Term") rather than by ID, because level IDs have changed before. The old `metroairport.com/parking-api/levels` endpoint was retired (HTTP 410) in 2026.

Colors: green means more than 50 spaces open, orange means 50 or fewer, red means full, and gray means closed.
