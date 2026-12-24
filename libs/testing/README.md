# @2ndpillar/testing

What the tests of this repo share. Nothing of it ends up in the API nor in the website.

- `buildMonth()`, `buildMonthSource()` and `buildHijriSource()`: prayer times and Hijri month starts, in the shape the Ministry of Habous publishes them.
- `startMinistry()`: a website that stands for the one of the Ministry of Habous. It has the months around the current one, for the tests to work on any date and without an Internet connection.
- `startApi()`: starts the build of the API, for the end-to-end tests.
- `FakeApi`, from `@2ndpillar/testing/fake-api`: an API that answers from the same code on whichever date it is told, for the tests of the website.
