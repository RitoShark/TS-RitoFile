# NPM Publishing Guide for ts-ritofile v1.7.0

## Pre-Publishing Checklist

### ✅ Code Quality
- [x] All TypeScript files compile without errors
- [x] All tests pass
- [x] No linting errors
- [x] Code is formatted

### ✅ Documentation
- [x] README.md created with usage examples
- [x] CHANGELOG.md updated with v1.7.0 changes
- [x] JSDoc comments added to all new classes
- [x] Performance reports documented

### ✅ Package Configuration
- [x] package.json version updated to 1.7.0
- [x] New exports added to src/index.ts
- [x] .gitignore updated to exclude build artifacts
- [x] Build outputs are clean

### ✅ Testing
- [x] All existing tests pass
- [x] Benchmark scripts validate optimizations
- [x] Output is byte-identical to previous versions

## Publishing Steps

### 1. Final Build and Test

```bash
cd ts-ritofile

# Clean build
rm -rf dist/
npm run build

# Run tests
npm test

# Verify package contents
npm pack --dry-run
```

### 2. Login to NPM (if not already logged in)

```bash
npm login
```

Enter your NPM credentials:
- Username
- Password
- Email
- 2FA code (if enabled)

### 3. Publish to NPM

```bash
# Publish as public package
npm publish --access public

# Or if you want to test first, publish as beta
npm publish --tag beta --access public
```

### 4. Verify Publication

```bash
# Check package page
npm view ts-ritofile

# Install in a test project
mkdir test-install
cd test-install
npm init -y
npm install ts-ritofile
node -e "const {BIN, binHashCache} = require('ts-ritofile'); console.log('✓ Package works!');"
```

### 5. Create Git Tag

```bash
cd ..
git tag -a v1.7.0 -m "Release v1.7.0 - BIN optimizations with 99.93% cache hit rate"
git push origin v1.7.0
```

## What Gets Published

### Included Files
- `dist/` - Compiled JavaScript and type definitions
- `package.json` - Package metadata
- `README.md` - Documentation
- `CHANGELOG.md` - Version history
- `LICENSE` - MIT license (if exists)

### Excluded Files (via .gitignore)
- `src/` - TypeScript source (users get compiled JS)
- `node_modules/` - Dependencies
- `benchmark-*.ts/js` - Benchmark scripts
- `benchmark-results.json` - Benchmark output
- `*.test.ts` - Test files
- `.kiro/` - Spec documentation

## Post-Publishing

### 1. Announce Release

Create a GitHub release with:
- Version: v1.7.0
- Title: "BIN Format Optimizations - 99.93% Cache Hit Rate"
- Description: Copy from CHANGELOG.md

### 2. Update Documentation

If you have a documentation site, update it with:
- New API exports (binHashCache, BINSizeCalculator)
- Performance benchmarks
- Usage examples

### 3. Monitor Issues

Watch for:
- Installation issues
- Compatibility problems
- Performance regressions
- Bug reports

## Rollback (if needed)

If critical issues are found:

```bash
# Deprecate the version
npm deprecate ts-ritofile@1.7.0 "Critical bug found, use 1.6.0 instead"

# Or unpublish within 72 hours
npm unpublish ts-ritofile@1.7.0
```

## Version Strategy

Current version: **1.7.0** (Minor release)

- **Major (2.0.0)**: Breaking API changes
- **Minor (1.x.0)**: New features, backward compatible
- **Patch (1.7.x)**: Bug fixes only

This release is a **minor** version because:
- ✅ New features added (hash caching, streaming writes)
- ✅ 100% backward compatible
- ✅ No breaking changes
- ✅ Byte-identical output

## NPM Package Info

```json
{
  "name": "ts-ritofile",
  "version": "1.7.0",
  "description": "TypeScript library for reading and writing League of Legends game file formats",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "keywords": [
    "league-of-legends",
    "riot-games",
    "game-files",
    "binary-parser",
    "skl",
    "skn",
    "anm",
    "bin",
    "wad"
  ]
}
```

## Support Channels

After publishing, users can get help via:
- GitHub Issues
- NPM package page
- README documentation
- Performance reports in repository

## Success Metrics

Track after release:
- Download count (npm stats)
- GitHub stars/forks
- Issue reports
- Performance feedback
- Community adoption

## Notes

- **First publish?** You may need to verify your email with NPM
- **Organization package?** Use `@org/ts-ritofile` format
- **Private package?** Remove `--access public` flag
- **Beta testing?** Use `--tag beta` to publish without affecting `latest` tag

## Quick Commands Reference

```bash
# Build
npm run build

# Test
npm test

# Publish
npm publish --access public

# View package
npm view ts-ritofile

# Create tag
git tag -a v1.7.0 -m "Release v1.7.0"
git push origin v1.7.0
```

## Troubleshooting

### "You must be logged in to publish"
```bash
npm login
```

### "Package name already exists"
- Choose a different name in package.json
- Or request ownership if it's abandoned

### "Version already published"
- Increment version in package.json
- Cannot republish same version

### "Missing required files"
- Ensure `dist/` exists and contains compiled files
- Run `npm run build` first

### "Type definitions not found"
- Check `types` field in package.json points to `dist/index.d.ts`
- Ensure TypeScript declaration files are generated

## Final Checklist Before Publishing

- [ ] Version bumped to 1.7.0
- [ ] CHANGELOG.md updated
- [ ] README.md created
- [ ] All tests pass
- [ ] Build is clean
- [ ] Git committed and pushed
- [ ] NPM logged in
- [ ] Ready to publish!

---

**Ready to publish?** Run: `npm publish --access public`
