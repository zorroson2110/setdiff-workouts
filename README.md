# SetDiff

You switch workout apps. Both show the same number of workouts. Did that last set of rows come along? Is your 45-minute session now listed as zero minutes?

SetDiff compares Strong and Hevy CSV exports on your own device. It works with two exports from the same app, too.

[Open the demo](https://zorroson2110.github.io/setdiff-workouts/) · [Contribute](CONTRIBUTING.md) · [Get the latest release](https://github.com/zorroson2110/setdiff-workouts/releases/latest)

## Install from GitHub

```sh
npm install https://github.com/zorroson2110/setdiff-workouts/releases/download/v0.1.1/setdiff-workouts-0.1.1.tgz
```

After installing, run `npx setdiff-workouts original.csv imported.csv` to compare two exports.

## Try it

Open [docs/index.html](docs/index.html) in a browser, then choose **Try a sample with 3 differences**. The sample loses one of two identical sets, doubles a curl from 12.5 to 25 kg and drops the workout duration. All three show up in the report.

For your own files, pick the original export on the left and the new one on the right. If a column just says Weight or Distance, expand the unit controls. Check the units in the app that produced each export.

Your files stay in the browser. A saved report may contain exercise names, dates and training numbers. Use made-up rows when reporting a bug.

## Run from a terminal

Node 22 or newer. No runtime dependencies.

```sh
node cli.js original.csv imported.csv > report.json
```

The exit code is 0 for a match, 1 for differences and 2 for unreadable input. An optional third argument points to a JSON file with the options shown below.

## Use in a test

```js
import { compareWorkouts } from 'setdiff-workouts'

const result = compareWorkouts(oldCSV, newCSV, {
  before: { weightUnit: 'lb', distanceUnit: 'm' },
  after: { weightUnit: 'kg' },
  aliases: { 'Barbell Row': 'Bent Over Row (Barbell)' }
})
console.log(result.matched, result.issues)
```

Explicit header units take precedence. An alias maps an original name to its imported name.

## How to read the results

- Sets are grouped by the calendar day in the export and exercise name. Each set is used once. If several sets fall within the rounding allowance, SetDiff looks for the largest number of matches. The tool pairs leftover sets in file order, so check the suggested pairs if several sets changed.
- Reps and seconds are exact. Rounding allowances are 0.05 kg and 0.5 m. A blank measurement can differ from zero.
- Workout durations are compared per day in seconds. Missing durations count toward `uncheckedDays`. Multiple sessions of the same exercise on one day can hide a set moved between sessions.
- Exercise renames and timezone shifts can look like missing data. Check both files before changing your history. The tool never modifies an export.

## Supported files

UTF-8, English column names, comma, semicolon or tab delimiters. Dates use YYYY-MM-DD, YYYY/MM/DD or DD Mon YYYY with an optional local time. No timezone conversion. Strong's Duration (sec) and older 1h 5m formats are supported. Hevy workout duration comes from the start and end timestamps.

The comparison leaves out notes, workout titles, superset relationships, set types, RPE and set ordering. Some older exports use different headers. See [the Strong import report](https://github.com/DuarteSantos8/openGym/issues/394) for an example of why this matters.

## Contribute

Run `npm test` and `npm run build`. If you change the browser tool, include the rebuilt `docs/index.html`. See [CONTRIBUTING.md](CONTRIBUTING.md) for small, reproducible projects.
