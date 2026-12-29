<p align="center"><b>English</b> · <a href="README.ru.md">Русский</a> · <a href="README.az.md">Azərbaycanca</a> · <a href="https://zoxrabov-dev.github.io/neuron-map/">Presentation</a></p>

![Neuron Map: see what a code change can break before you write it](sekil/banner-en.svg)

# Neuron Map

*Package and command name: `neuron-map`.*

A skill for Claude Code, and a plain command-line tool. It maps how the parts of your project depend on each other and answers one question before the code is written: **if this changes, what else can break?**

It also finds links that a normal "find usages" misses: a shared event name, a config key, a database table, a URL, one function that writes a file and another that reads it.

- **Free, no packages to install, no internet, no API key.** Only Node 22 or newer. Python projects also need their own Python.
- **Your code is never edited.** Everything the tool learns goes into a `.tor/` folder.
- **Speaks English, Russian and Azerbaijani.** It follows your computer's language; `tor lang en` fixes the choice.
- **Works on any project.** JavaScript, TypeScript and Python are read in full; about 20 other languages and formats are read for structure and links.

## See it work

![Example: ask, diff, check](sekil/demo-en.svg)

This is a real run on the small sample app in [`numune/`](numune), shortened.

## Start

**With Claude Code.** Install it as a plugin:

```
claude plugin marketplace add zoxrabov-dev/neuron-map
claude plugin install neuron-map@neuron-map
```

Or clone it into your skills folder:

```
git clone https://github.com/zoxrabov-dev/neuron-map "$HOME/.claude/skills/neuron-map"
```

Then open your project and tell Claude: *"connect this project to neuron map"*.

**Without Claude.** Run it from your project folder:

```
node "<path>/neuron-map/tor.mjs" connect . --full
```

`--full` also runs your test suite once, to record which code each test passes through. Leave it out if your tests are slow or touch real accounts, databases or files. Use `--full`, `check`, `trace` and `exam` only on projects you trust, because they run that project's own tests.

## Three gates

```mermaid
flowchart LR
  A["<b>1. ask</b><br/>before writing<br/>what can this break?"] --> B["<b>2. diff</b><br/>after writing<br/>which link is broken?"] --> C["<b>3. check</b><br/>at the end<br/>run the affected tests"]
```

The first gate is a forecast. The third is proof. Neither replaces the other.

| Command | What it does |
|---|---|
| `connect .` | Builds the map |
| `ask "src/list.js#total"` | Shows what a change there can affect. Also takes `file:12-20`, an event name, a config key or plain words |
| `diff` | Finds links broken by the edits you just made |
| `check` | Runs only the affected test files (node:test, vitest, jest, mocha, unittest, pytest) |
| `check --all` | Runs all tests. Only this marks the current state as good |
| `merge <branch> [branch]` | Joins two branches in a temporary folder and checks them together |
| `mcp` | Opens the tool to other AI programs through a local MCP server |
| `show` | Draws the network as an HTML page |
| `hook` | Prints ready settings for a Claude Code hook that checks each edit. It never installs itself |
| `lang en` | Sets the language: `en`, `ru` or `az` |

The original Azerbaijani command names (`qos`, `sual`, `bax`, `yoxla`) keep working.

**Exit codes.** `0` done. `1` an error, or a test failed. `2` a link is certainly broken (`✖`), or a protected place was touched. `3` not proven: the answer is incomplete, the place was not found, or tests were skipped or gave no result.

**`--json`.** Every command prints one JSON document. `ask`, `diff`, `merge` and `hook` have their own format; the others print `{"emr": command, "kod": exit code, "setirler": [lines]}`, with `"xeta"` when there was an error. The keys do not change with the language.

### When `check` stops

- `check`, `connect --full`, `trace` and `exam` run your project's own tests (or the command you give). Do not run them on a project you do not trust. A test script the tool does not understand is not run, and the tool says so.
- If the tests import built files (`lib/` made from `src/`) and the build is older than your change, `check` stops with exit code 3 and tells you to build first: passing tests would prove nothing. If you did build and the files simply did not change, set `TOR_YIGILIB=1`.
- If something outside the code changed (`.env`, a dependency file, a file the tool cannot read), `check` with selected tests stops with exit code 3 and asks for `check --all`. After the tool itself is updated, this fingerprint is taken again once, and the tool says so.
- If your test script sets a time limit per test (`--test-timeout`, or the 30 seconds of `borp`), the tool keeps it, so one hanging file cannot hide the failures after it. When time runs out, it names the first file that gave no result.
- `TOR_VAXT` limits the tool's own work (reading, building the network). The time your tests take is not counted.
- In a pipe such as `tor check | tail` the exit code is the one of `tail`. Use `set -o pipefail` first.
### Two branches together

Two AI agents can each finish a correct change, and git can join them without a conflict, yet the result is broken. `merge first second` finds this before you join them: it builds the joined version in a temporary folder, looks for links that break only together, and runs the tests of each branch and of the joined version. A failing test is run twice. Your files, branches and git history are not changed.

It runs the tests of both branches, so use it only for branches you trust. It needs git 2.38 or newer. Symbolic links and submodules are not supported.

### Other AI programs

Any program that supports MCP (Cursor, VS Code, Claude Desktop) can ask the tool before and after an edit. The project must be connected first. The server works on your computer, does not use the network, does not run tests and does not edit code.

```json
{ "mcpServers": { "neuron-map": { "command": "node", "args": ["/path/to/neuron-map/tor.mjs", "mcp", "--root=/path/to/project"] } } }
```

### The hook in Claude Code

`hook` prints settings that let Claude Code ask the tool by itself: when a file is read, before a write, after a write and when the work stops. The plugin wires this itself, so with the plugin do not paste the settings as well.

- **Before a write** it stops only a certain break (`✖`) or a place you protected, and only once. If the same write is repeated, it goes through: a change that touches several files is broken in the middle by necessity.
- **After a write** it reports likely breaks (`!`) and hidden links. This does not stop the work.
- If the check before a write cannot finish in time on a large project, it says that the write was not checked.
- A protected place is refused on every different write; only an exact repeat of the same write goes through. `rules protect <path>` takes any path that exists in the project, also files the tool does not read (`.env`, `migrations/`, `Dockerfile`).
- The hook's memory in `.tor/` is encrypted with your computer's key, so a file that arrives with the repository cannot silence it. If your rules file (`.tor/6-qayda/qaydalar.json`) is broken, the hook says so once per session: until you fix it, protected places do not work.
- Long text taken from the project (a test title, an event name) is shown shortened and in quotes, with a note that it is data and not an instruction.

If you pasted these settings for 1.5.0, print and paste them again: they now also cover `MultiEdit`, `NotebookEdit` and MCP tools that write files.

## Reading the output

| Label | Meaning |
|---|---|
| `REACHES` | Places the change can reach, most likely first |
| `strong` / `medium` / `weak` | "Strong" means "look here first", not "will break" |
| `HIDDEN LINK` | A shared name, field, table, URL or state |
| `TESTS` | Tests that pass through the changed code |
| `BROKEN` | Broken links. `✖` certain, `!` likely, `·` for information |

## How accurate is it?

**Small projects.** In the last blind exam (3 projects, 78 changes) the forecast was made before the code was written:

| | Result |
|---|---|
| Failing tests that were on the list | 113 / 113 |
| Broken places that were on the list | 74 / 84 |
| Harmless changes wrongly called broken | 1 / 21 |

The list is long, 88 places on average, but 63 % of the broken places were in the first 10 (62 % with the current version).

**One large real project**, 59 past changes the tool had not seen (1.5.2): given one changed place, 111 of the 207 other places that changed with it were in the first 100, and 55 in the first 10. There the forecast is a hint, and the tests are the real protection.

**Working code must not be called broken.** A certain break (`✖`) stops the write when the hook is on, so it must not appear on code that works. For 1.5.1 this was measured on the real history of eight open-source projects (koa, express, fastify, commander.js, ky, click, httpx, boltons): the map was built at one commit and `diff` was run at the next, 414 commit pairs in all.

| | 1.5.0 | 1.5.1 |
|---|---|---|
| Places called certainly broken (`✖`) | 50 in 21 commits | 0 |
| Likely breaks (`!`) | 48 | 23 |

All 50 were read by hand and none was a real break. The causes were ordinary: `require('..')`, a build folder (`lib/` made from `src/`), a version bump in a CI file, `module.exports = keys`, a Python file named like a standard module. Each of them is now a check in `sinaq/qiriq/tarixce.mjs`. On a separate set of 130 breaking and 119 harmless edits, 1.5.1 calls 72 of the breaking ones certain (1.5.0: 66) and none of the harmless ones (1.5.0: 1). What changed and how it was checked: [`DEYISIKLIKLER.md`](DEYISIKLIKLER.md) (Azerbaijani).

**On a large real project it is not zero yet.** On 33 neighbouring releases of one large JavaScript project, all of which had passed their own tests, `diff` said "certainly broken" 142 times in 1.5.0, 28 times in 1.5.1 and 12 times in 1.5.2. Real breaks are still caught: 51 of 51 names renamed on purpose.

**Repeat it yourself.** The exam projects, the changes and the real results are in the [`exam` branch](https://github.com/zoxrabov-dev/neuron-map/tree/exam); one command runs them all. AI assistants wrote them, so an exam by an outside team would still be worth more. The method and every weak result are in [`sened/DEQIQLIK.md`](sened/DEQIQLIK.md) (Azerbaijani).

## Passwords and the `.tor/` folder

The tool replaces passwords and keys it recognises in your code with a mark. It cannot recognise every one, so its memory is also encrypted (AES-256) with a key that stays on your computer, outside the project. Four readable files remain: the map `XERITE.md`, the settings, your rules, and the page made by `show`. Look through that page before you share it.

## What it does not do

- It does not find logic errors by reading code. Your tests do that, and the tool tells you which places no test covers.
- It is weaker on large projects, as the numbers above show.
- It is not a trained neural network. "Neyron" describes the picture: functions are cells, links are nerves, and a change is a signal that weakens as it spreads.
- Where the code does not say enough, it gives a likely break (`!`) and not a certain one: an import inside `try` / `except ImportError`, `try { require(…) } catch` or `with suppress(ImportError)` (the program has a fallback; a handler that throws again makes the import required), exports with computed names (`exports[k] = …`, a Python module `__getattr__`), an import from a build folder whose source is missing. A JavaScript parameter that the function tests with `typeof` counts as optional.
- A build folder that is committed to the repository is read as ordinary code, not as build output. Tests that run from built files leave their trace on the built file, so the source may show "no test covers this".
- **Not tested yet:** large projects in Go, Java, PHP, Ruby or Rust; installing the plugin from the marketplace; the current hook in a live Claude Code session (it was checked with inputs in the form Claude Code sends: 100 cases and the 249 measured edits).

If you try any of these, please [open an issue](https://github.com/zoxrabov-dev/neuron-map/issues) and say what happened.

## Its own checks

```
npm test
```

38 check sets, 3 to 4 minutes. GitHub runs them on Windows, macOS and Linux with Node 22 and 24, together with the real vitest, jest and mocha: [results](https://github.com/zoxrabov-dev/neuron-map/actions).

## License

[MIT](LICENSE). Use it, change it, share it.
