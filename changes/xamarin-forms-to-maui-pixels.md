---
type: fix
---
`xamarin-forms-to-maui`: three new rules from the Xappy port. Views take Xamarin.Forms' pixel rounding (origin and size
rounded up each, `layout.09`), the content of a Frame or ContentView is placed as Xamarin.Forms placed it (`layout.10`),
and a templated RadioButton gets no description made from its content (`controls.08`). A hosted run of the port branch
passes 12 of 13 screens (was 11, onboarding now passes) and 11 of 11 flow checkpoints; settings still fails on the
Android driver's page order (issue #894, judge change #895 open).
