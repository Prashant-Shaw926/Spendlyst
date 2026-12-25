# Setup

## Requirements

- Node.js 22.11 or later
- Android Studio with an SDK and an emulator or device
- For iOS: macOS, Xcode and CocoaPods

## Firebase files

Both files are git-ignored, so a fresh clone has neither.

- Android: put your `google-services.json` in `android/app/`. The Android build needs it; `google-services.json-example.json` there shows the shape.
- iOS: add your `GoogleService-Info.plist` to the `ios/Spendlyst` target.

## Android

```sh
npm install
npm start
npm run android
```

`release` is currently signed with the debug key. Set up your own signing config before distributing a build.

## iOS

Not yet built or tested since the rewrite. Dependencies changed, so install pods first:

```sh
bundle install
cd ios && bundle exec pod install && cd ..
npm run ios
```

## Fonts

Inter (SIL Open Font License) is in `assets/fonts` and linked into both projects. After changing fonts, run `npx react-native-asset`.

## Troubleshooting

- Stale bundle after dependency changes: `npm start -- --reset-cache`.
- The first launch of a debug build on a slow emulator can show a blank screen for a while as the bundle loads.
