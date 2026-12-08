# LittleBloom

A static, mobile-first learning web app for children ages 3–8.

## Features
- English letter sounds, Hindi swar, early maths, shapes, colours, nature and kindness activities
- Multiple-choice learning games with star rewards
- Printable practice sheets using the browser print dialog
- Three original short stories with device speech synthesis
- Local child nickname/age profile and progress dashboard
- Teacher corner with a 15-minute sample lesson plan
- Installable PWA shell and basic same-origin offline caching

## Deployment
The static app is served from the `littlebloom/` folder. No build step is required.

## Important limitations
- Progress is stored in localStorage on the current browser/device only.
- There are no parent/teacher accounts, cloud sync, payments, student rosters, or server APIs in this MVP.
- The app does not collect personal data or send progress to a server.
- Speech playback depends on voices available on the device/browser.
- Worksheet printing relies on the browser print dialog.

## Local testing
Open `index.html` through a local static server for service worker/PWA checks. Plain file:// mode supports the learning UI but not service worker install.
