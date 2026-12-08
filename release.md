# Releasing Gander

Pushing a tag that starts with `v` runs `.github/workflows/build-dmg.yml`. It builds an Apple Silicon `.dmg` on `macos-latest`, checks the app's signature, and attaches the disk image to a draft GitHub release.

The workflow does not read the version from the tag. The app version, and so the `.dmg` file name, comes from the project files, so bump them before tagging. If you skip that, a `v0.3.0` release ships a file called `Gander_0.2.0_aarch64.dmg` that reports itself as 0.2.0.

## Steps

1. Run the tests (see "Test" in `README.md`).

2. Set the new version in all three files. They must match the tag without its `v`.

   - `package.json`: `"version"`
   - `src-tauri/tauri.conf.json`: `"version"`
   - `src-tauri/Cargo.toml`: `version` under `[package]`

3. Update `Cargo.lock` so it records the same version:

   ```
   cd src-tauri && cargo update -p gander --offline && cd ..
   ```

4. Commit and push to `main`:

   ```
   git commit -am "Release 0.3.0"
   git push origin main
   ```

5. Tag that commit and push the tag:

   ```
   git tag -a v0.3.0 -m "v0.3.0"
   git push origin v0.3.0
   ```

6. Watch the run with `gh run watch` or on the repository's Actions tab. It takes several minutes, mostly compiling DuckDB.

7. When it finishes, open the draft under Releases, write the notes, and click Publish. The release stays private as a draft until then.

## If the build fails

Fix the problem on `main`, then move the tag to the new commit and push it again:

```
git tag -fa v0.3.0 -m "v0.3.0"
git push -f origin v0.3.0
```

Delete the old draft release first, or the workflow attaches the new `.dmg` to it next to the broken one.

## Notes

- Only `aarch64-apple-darwin` is built. An Intel or universal build needs another matrix target; see "Build" in `README.md`.
- The build is ad hoc signed and not notarized. "Build" in `README.md` covers the Gatekeeper prompt that people who download it will see.
- `workflow_dispatch` lets you run the build from the Actions tab without a tag. That run uploads the `.dmg` as a workflow artifact and creates no release.
