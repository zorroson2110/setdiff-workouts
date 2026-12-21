# Help with a workout export

A useful bug report can be two lines long. Copy the header, then write a made-up set that demonstrates the problem. Include the app version, units and the result you expected. Please keep real workout files and screenshots of personal history out of issues and pull requests.

Good first projects include a test for a localized date format, an example where an exercise changes names during import, or a report for altered warm-up sets. For new date formats, handle day/month ambiguity explicitly.

Add a small before-and-after pair in the tests. Include one example that should match and one that should fail. Run `npm test` and `npm run build`. Changes are covered by the MIT license.

To run the browser checks locally, run `npm install`, `npx playwright install chromium`, then `npm run test:browser`. The automated checks also cover Firefox and WebKit.
