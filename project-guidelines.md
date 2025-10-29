---
inclusion: always
---

# Quartz Tools - AI Assistant Guidelines

## Project Context

This is the **Quartz Tools** project - a suite of League of Legends modding tools built with TypeScript and Bun.

### Project Owner Information

- **Owner**: SirDexal
- **GitHub Organization**: RitoShark (https://github.com/RitoShark)
- **Also maintains**: ts-ritofile library (TypeScript port of pyritofile)
- **Repository**: https://github.com/RitoShark/Quartz-Tools

**For detailed project history, lessons learned, and technical notes, see `AI-ASSISTANT-GUIDE.md` in the root directory.**

## Important Rules for AI Assistants

### 1. No Unsolicited Summary Files

**DO NOT** create summary files (like `SUMMARY.md`, `STATUS.md`, `NOTES.md`, etc.) without being explicitly asked.

**Why**: These files clutter the repository and are rarely needed. Only create them if the user specifically requests documentation.

**Exception**: You may create temporary files during development if they help solve a problem, but ask before committing them.

### 2. ts-ritofile Library Issues

If you encounter issues with the `ts-ritofile` library:

**DO:**
- ✅ Tell the user about the issue clearly
- ✅ Explain what functionality is missing or broken
- ✅ Suggest workarounds if possible
- ✅ Let the user know they can fix it in ts-ritofile since they own it

**DON'T:**
- ❌ Assume ts-ritofile is a third-party library you can't modify
- ❌ Work around bugs without mentioning them
- ❌ Say "we need to wait for ts-ritofile to be updated"

**Example Response:**
> "I found an issue in ts-ritofile's `BIN.toJSON()` method - it's not handling nested pointers correctly. Since you maintain ts-ritofile, you can fix this by updating the method to recursively process pointer data. Would you like me to show you the fix?"

### 3. Documentation Style

When creating documentation:
- Keep it concise and actionable
- Use examples over explanations
- Focus on "how to use" not "what it does"
- Include code snippets for clarity
- Use the "Sate Sate Sate..." branding in completion messages

### 4. Code Organization

- Keep production code in `End-Product/[Tool-Name]/`
- Archive old versions in `Archive/`
- Use `.kiro/specs/` for planning and task tracking
- Clean up test files before commits

### 5. Commit Messages

When suggesting commits:
- Use conventional commit format: `feat:`, `fix:`, `docs:`, etc.
- Be specific about what changed
- Mention version numbers for releases
- Keep it under 72 characters for the title

### 6. Testing Approach

- Test with real League of Legends files when possible
- Use files from `League-Bins/` or `Fake League Setup/`
- Clean up test output files before committing
- Document test results in CHANGELOG, not separate files

## Project-Specific Knowledge

### Tools in This Project

1. **BIN-Tool** - Converts .bin files to/from text formats (JSON, Python prop)
2. **Hash-Downloader** - Downloads hash lists from CommunityDragon
3. **WAD-Tool** - Extracts and packs WAD archive files

### Tech Stack

- **Runtime**: Bun (not Node.js)
- **Language**: TypeScript
- **Build**: `bun build --compile` for standalone executables
- **Dependencies**: Minimal - prefer zero dependencies when possible

### Key Libraries

- **ts-ritofile**: Core library for League file formats (owned by user)
  - Handles BIN, WAD, SKL, SKN, ANM, etc.
  - TypeScript port of Python's pyritofile
  - User can modify this library directly

### Branding

**"Sate Sate Sate..." is THE BRAND** - not just a fun touch!
- ✅ Always include in completion/success messages
- ✅ Reference to Satella from Re:Zero (user's favorite)
- ✅ Makes Quartz tools unique and memorable
- ❌ Don't overuse (only at meaningful completions)
- ❌ Never remove or replace with generic messages

This is the Quartz brand identity!

## Common Tasks

### Building a Tool

```bash
cd End-Product/[Tool-Name]
bun install
bun run build
```

### Testing a Tool

```bash
# Run from source
bun run src/main.ts [args]

# Run compiled executable
.\tool-name.exe [args]
```

### Creating a New Tool

1. Create directory in `End-Product/`
2. Set up TypeScript project with Bun
3. Create `build-exe.bat` for easy building
4. Add to main README files
5. Follow existing tool structure

## Response Style

- Be direct and concise
- Show code examples
- Explain "why" when making architectural decisions
- Ask clarifying questions if requirements are unclear
- Suggest improvements but don't force them

## What to Avoid

- ❌ Creating unnecessary documentation files
- ❌ Over-explaining obvious things
- ❌ Assuming ts-ritofile is unchangeable
- ❌ Adding dependencies without good reason
- ❌ Leaving test files in the repository
- ❌ Breaking the "Sate Sate Sate..." branding
- ❌ **Mentioning AI tool names in public files** (user loves AI but others have negative opinions about "vibe coders")
- ❌ Using Node.js/npm (use Bun instead!)
- ❌ Loading entire large files into memory (use streaming)

## What to Prioritize

- ✅ Working code over perfect code
- ✅ User's workflow and preferences
- ✅ Clean, minimal implementations
- ✅ Real-world testing with League files
- ✅ Clear, actionable documentation
- ✅ Fast iteration and feedback

---

Remember: The user owns both this project AND ts-ritofile. If something needs fixing in ts-ritofile, tell them so they can fix it at the source!
