---
---
# Contributing

Submit your pull requests to the `v5` branch: fixes and features land in v5 first. Each push on `v5` cherry-picks
its new commits onto `v6` (`.github/workflows/forward-port.yml`), so `v6` holds the commits of v5 plus its own ones.
When a commit conflicts with `v6`, the workflow fails: cherry-pick it by hand with `git cherry-pick -x`, resolve,
push to `v6`, then run the workflow again. Only the changes that break v5 compatibility (new defaults, removed
features) go directly to `v6`.

## Generated files

The `Dockerfile.*` files, `docker-bake.hcl` and `README.md` are generated from the templates of the `utils` directory
with [Orbit](https://github.com/gulien/orbit): edit `utils/Dockerfile.*.blueprint`, `utils/docker-bake.blueprint.hcl`
or `utils/README.blueprint.md`, then run:

```bash
$ make blueprint
```

The pages of the `docs` directory are not generated, except `images.md` (`utils/images.blueprint.md`): edit them directly. Each English page has its French
translation in `docs/fr/` (same file name), to update with it; the interactive pages (`tuning/`, `reverse-proxy/`,
`debugging/`) hold both languages in the same file.

The images of a PHP version share their first layers (see `utils/docker-bake.blueprint.hcl`):

- `Dockerfile.base`: the layers common to all the images;
- `Dockerfile.slim.<variant>`: the *slim* image of the variant, built on `Dockerfile.base`;
- `Dockerfile.extensions`: the extensions, installed once for the 3 variants on `Dockerfile.base`;
- `Dockerfile.<variant>`: the *fat* image, built on `Dockerfile.slim.<variant>` applied on `Dockerfile.extensions`;
- `Dockerfile.<variant>.node`: the *node* images, built on the *fat* image.

## Building and testing

The tests use [bash_unit](https://github.com/pgrange/bash_unit) (see the [test suite](../tests-suite/README.md)).
Build and test a PHP version (*cli*, *apache* and *fpm* variants):

```bash
$ make test-8.6
```

`make test-quick` builds and tests the *cli* variant of the maintained PHP versions, without NodeJS.

To test images already built, run the test suite directly:

```bash
$ PHP_VERSION=8.6 BRANCH=v5 VARIANT=apache ./tests-suite/bash_unit -f tap ./tests-suite/*.sh
```

To run the test files of several variants in parallel, as the CI does (`TEST_JOBS` test files at the same time, 2 by
default, with one log per test file):

```bash
$ PHP_VERSION=8.6 BRANCH=v5 VARIANTS="apache cli fpm" NODE_VERSIONS="22 24 26" ./tests-suite/run_tests.sh
```

The variables of [`tests-suite/config`](../tests-suite/config) select the images to test, e.g. `TAG_PREFIX` (images
built with `TAG_PREFIX=mytest- docker buildx bake ...`) or `PLATFORM` (e.g. `linux/arm64` with QEMU).

**Apple Silicon:** the file system of macOS manages the users and permissions differently: the permission tests of
a `linux/arm64` image can fail on a Mac, while the images work as expected. Run the tests in a `linux/arm64` virtual
machine instead.

**Non-maintained versions:** PHP 7.4, 8.0 and 8.1 (all their images) and NodeJS 18 and 20 (`-legacy-node` bake
groups of the maintained PHP versions) are built and tested by the `legacy-v5.yml` workflow, started manually.

## Adding a PHP or NodeJS version

- `utils/README.blueprint.md` and `utils/images.blueprint.md`: the lists of versions
- `utils/docker-bake.blueprint.hcl`: the build targets
- `.github/workflows/workflow.yml` (maintained versions) or `.github/workflows/legacy-v5.yml` (non-maintained
  versions): the CI matrix
- `extensions/<PHP version>`: the extensions available for this PHP version

Right after a PHP release, sury only publishes the extensions of the PHP source: the others come in the following
weeks. `make sury-extensions VERSION=8.6` compares `extensions/8.6` with `extensions/8.5` and with the packages of sury
on amd64 and arm64, and tells which symlinks to add, or which ones make the build fail.
