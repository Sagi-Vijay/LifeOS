# LifeOS

**A free, local-first fitness and nutrition companion for Android and the web.**

Open LifeOS to see what’s next, pull up your workout, or work out how much of a meal-prep batch to serve. We built it around the everyday decisions that otherwise end up scattered across notes, spreadsheets, and calculators.

[**Download the free Android APK**](https://github.com/Sagi-Vijay/LifeOS/releases/download/v0.1.4/LifeOS-0.1.4-5-arm64.apk) · [Release notes](https://github.com/Sagi-Vijay/LifeOS/releases/tag/v0.1.4) · [Run it from source](#run-it-from-source)

## Try it in three steps

1. **Install it.** Download the signed Android preview on an ARM64 phone, open the file, and tap **Install** or **Update**.
2. **Pick something to try.** Open **Fitness** to browse a training week, **Mobility** to follow a routine, or **Kitchen** to try the cooked-portion calculator. Example plans are ready to explore.
3. **Make it useful to you.** Bring the guidance your nutritionist gave you, or use an AI tool of your choice to draft ideas around your preferences. Review the result and enter the activities, ingredients, recipes, and portions you want to track.

**Try this first:** Open **Kitchen** and use the example batch to calculate a serving. When you’re ready to use your own recipe, enter the ingredient amounts and weigh the finished batch. LifeOS uses the cooked weight to estimate the portion in grams and updates the remaining batch when you log a serving.

## What we built

| In LifeOS | What you can do |
| --- | --- |
| **Today** | See your next activity, manage your daily timeline, and review what you completed this week. |
| **Seven-day program** | Preview a week of routines, meal ideas, and speaking prompts, then copy the schedule you reviewed into Today. |
| **Fitness** | Browse a sample weekly split with exercise cues and sets × reps. Log weights, reps, and whether you completed, skipped, or stopped an exercise. |
| **Mobility** | Follow a seven-movement morning routine with reps and hold times, or explore warm-ups, cooldowns, and recovery blocks. Log your session duration. |
| **Nutrition** | Browse example meal rotations and prep ideas, and see estimated energy and protein from what you’ve logged. |
| **Kitchen** | Add ingredients to inventory, build recipes, record cooked yield, calculate servings, and deduct portions from your leftovers. |
| **Project 180** | Set a start date, follow six phases, and check in on fitness, communication, and personal development objectives. |
| **Companion and reminders** | Ask for a local summary of activities and goals, or try a local reminder on Android. |

## Under the hood

- **One TypeScript codebase for two platforms.** Expo, React Native, React Native Web, and Expo Router share the screens and navigation across Android and browsers.
- **Local storage built into each platform.** Expo SQLite stores Android records. IndexedDB stores browser records, and a service worker caches the web app for offline use after it loads.
- **Calculations you can inspect and test.** Portion estimates come from recipe quantities and measured cooked yield. Workout logging, inventory changes, and other core rules live outside the screens.
- **A standalone Android build.** The signed APK bundles the app for direct installation, with no Expo Go or development server needed for core use.

The Android download is an early preview. Installation and launch on a physical Galaxy are awaiting confirmation. Plans and nutrient values are examples or estimates. Records stay on the device or browser where you enter them. Cross-device sync and built-in AI plan import are still pending.

## Run it from source

Use **Node.js 22.13 or newer**. Fork or clone the repository, then run:

```sh
npm ci
npm run web
```

For Android development with a configured Android SDK and a connected device, run `npm run android`. Before opening a pull request, run `npm run check` and `npm test`.

Want to make it yours? Start with the screens in [`app/`](app/) or the feature logic in [`src/features/`](src/features/). Improvements to onboarding, workout logging, meal prep, accessibility, and offline testing are especially welcome. If something trips you up, [open an issue](https://github.com/Sagi-Vijay/LifeOS/issues/new) with your device, app version, and steps to reproduce it. Use example data in reports.

**Try it, make it yours, and tell us what would make it better. Let’s be healthy and hustle together.**
