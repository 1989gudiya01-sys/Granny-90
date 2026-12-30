# Granny House: Spirit of the Underground — APK Build Notes

This workspace runs a web-based container without the Android SDK / Gradle / Godot native compilers, so a binary `.apk` cannot be compiled directly inside this sandbox.

However, the **complete, fully playable 3D game** runs live in the browser preview on both mobile touchscreens and desktop!

To compile an installable `scr/GrannyHorror.apk`:
1. Push this project to a GitHub repository.
2. GitHub Actions will automatically run `.github/workflows/build-apk.yml`.
3. Download the compiled `GrannyHorror.apk` from the workflow's **Artifacts** tab (built with Capacitor Android + WebGL2 + bundled Web Audio soundscape).
