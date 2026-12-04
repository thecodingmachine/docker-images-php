# Change Log
## Version 6

### Breaking changes

* Default settings of Apache and PHP-FPM sized for a typical application on 1-2 CPUs (see the [capacity benchmark](benchmarks/capacity/README.md) and the [tuning simulator](https://thecodingmachine.github.io/docker-images-php/tuning/)); set the variables to keep the v5 behavior:
  * *apache* variant: keep-alive off (`APACHE_KEEPALIVE=Off`, was `On`): an idle connection, of a browser or of a reverse proxy, holds a whole mod_php process. Up to 20 mod_php processes (`APACHE_MAX_REQUEST_WORKERS=20`, was `150`): 150 processes of 100 MB exhaust the memory of the container in a traffic peak
  * *fpm* variant: 10 PHP-FPM workers (`PHP_FPM_PM_MAX_CHILDREN=10`, was `5`; start `4`, spare `2`-`6`), and the built-in Apache accepts up to 1024 threads (`APACHE_MAX_REQUEST_WORKERS=1024`, was `150`)
  * Apache: `ListenBacklog 4096` (was `511`): an overload no longer makes the kernel drop connections

## Version 5

### Minor changes

* **2026-12-04**
  * Security: Supercronic 0.2.52 (Go stdlib vulnerabilities, 4 high). Each build of the CI now installs the latest release of Supercronic, the default version only applies to the local builds

* **2026-11-20**
  * Each PHP version is rebuilt within a day when sury publishes new packages, instead of waiting for the weekly build. During a security release, the watch checks every 5 minutes and keeps the state of the images in the description of the issue, with a comment every 30 minutes at most when it changes. See the [security process](docs/security.md)

* **2026-11-19**
  * Security: 17 vulnerabilities fixed in all the v5 images (7 critical: CVE-2026-115560, CVE-2026-126714, CVE-2026-129481, CVE-2026-129496, CVE-2026-129289, CVE-2026-129474, CVE-2026-129182), PHP 8.2.36, 8.3.37, 8.4.28 and 8.5.13, sury backports for PHP 7.4, 8.0 and 8.1. See [Security](docs/security.md)
  * New test checking that the images are not vulnerable to the security release of 2026-11-19
  * Security: the images are rebuilt when sury publishes the PHP security release of 2026-11-19, PHP version by PHP version and arch by arch (`workflow_dispatch` of `workflow.yml` and `legacy-v5.yml` with `php_version`), followed in [issue #437](https://github.com/thecodingmachine/docker-images-php/issues/437). See the [security process](docs/security.md)
  * The `X.Y.Z-v5-*` tags are only published when amd64 and arm64 have the same PHP version. PHP 7.4, 8.0 and 8.1 get no new `X.Y.Z` tag when they are rebuilt (the existing `X.Y.Z-php2shell-v5-*` tags are no longer overwritten)

* **2026-11-13**
  * Apache: `APACHE_TRUSTED_PROXIES` lists the reverse proxies in front of the container (host names resolved every 30 seconds, IPs, CIDR ranges) and `APACHE_TRUSTED_CLOUDFLARE=1` trusts the ranges of Cloudflare, updated every day: Apache and PHP get the IP of the users and `HTTPS=on` behind them, a forged `X-Forwarded-For` or `CF-Connecting-IP` header being ignored. `APACHE_TRUSTED_CLOUDFLARE=only` also refuses (403) the requests that did not go through Cloudflare. New [reverse proxy guide](https://thecodingmachine.github.io/docker-images-php/reverse-proxy/)
  * Apache: `APACHE_LOG_FORMAT` sets the format of the access log (`combined` by default, `detailed`, `json` or a format of mod_log_config), and `APACHE_LOG_OUTPUT=file` writes the logs in `/var/log/apache2`, rotated every day and at `APACHE_LOG_MAX_SIZE`, gzipped and deleted after `APACHE_LOG_RETENTION_DAYS` days. The default virtual host no longer sets its own logs: they are set at the server level
  * fpm variant with the built-in Apache: `docker stop` stops the container gracefully when it runs other processes (`DAEMON_COMMAND_*`, cron jobs): it was killed after the stop timeout (exit code 137 after 10 s)

* **2026-11-06**
  * Apache: `APACHE_MAX_REQUEST_WORKERS`, `APACHE_KEEPALIVE` and `APACHE_KEEPALIVE_TIMEOUT` set the number of processes (*apache* variant) or threads (*fpm* variant) and the keep-alive, with the same defaults as before (150, On, 5 seconds). The built-in Apache of the *fpm* variant accepts up to 1600 threads
  * New [capacity benchmark](benchmarks/capacity/README.md) and [tuning simulator](https://thecodingmachine.github.io/docker-images-php/tuning/) to choose the variant and its settings for an application

* **2026-11-05**
  * The *apache* and *fpm* images stop right away when a `docker stop` is requested during a long startup step (e.g. a `STARTUP_COMMAND_*`, or the configuration of the extensions on a loaded host): they were killed after the stop timeout (exit code 137 after 10 s)
  * Apache `mod_cgid` (`APACHE_EXTENSION_CGID=1`) starts in the *slim-apache* image and with the built-in Apache of the *fpm* variant: its socket directory was missing
  * The images of a PHP version are built from common layers: the extensions are installed once for the 3 variants. The *fat* images no longer contain the layers of the *slim* image of their variant, their content is unchanged
  * The NodeJS images are tested by the CI

* **2026-11-03**
  * The `php` command is about 20 ms faster on each call: it detects the changes of the `PHP_*` environment variables without starting PHP a first time. The configuration is now also regenerated when a `PHP_*` variable is removed
  * The README recommends the fpm variant with its built-in Apache to serve a web application, and links to the v6 roadmap. The php2shell fix is now mentioned in the supported versions
  * New documentation of the fpm variant: application outside `/var/www/html` and additional PHP-FPM pools (#190)

* **2026-10-23**
  * Security: php2shell is fixed in the arm64 images too, now that the fixed PHP packages are published for arm64. The php2shell test fails again for a vulnerable image on every architecture
  * The tags of the PHP patch versions (e.g. `8.5.12-v5-cli`) are published again: they were no longer published since 2025-12-10. The `X.Y-v5-*` tags are not affected
  * PHP 7.4, 8.0 and 8.1: the images fixed against php2shell are tagged `7.4.33-php2shell-v5-*`, `8.0.30-php2shell-v5-*` and `8.1.34-php2shell-v5-*`, the existing `7.4.33-v5-*`, `8.0.30-v5-*` tags being kept unchanged

* **2026-10-21**
  * Security: fix of php2shell (CVE-2026-109618 and CVE-2026-109619, CVSS 9.2) in all the v5 amd64 images. PHP 7.4, 8.0 and 8.1 images are rebuilt with the backport of the fix (same PHP version: 7.4.33, 8.0.30, 8.1.34). The arm64 images will be fixed when the fixed PHP packages are published for arm64. See [php2shell](https://github.com/thecodingmachine/docker-images-php/blob/94f9647557c4fb8af550ba714c49bbf566a33458/docs/security-php2shell.md)
  * NodeJS 18 and 20 variants are built again for all the PHP versions, by the legacy workflow
  * New test checking that the images are not vulnerable to php2shell (only a warning on arm64 until the fixed packages are published)
  * Legacy build (`legacy-v5.yml`): the images are tested before being published, like in the main build
  * PHP 8.0 and 8.1: the `swoole` extension is removed, packages.sury.org does not provide it for these versions
  * The build of an extension fails when its package does not exist for the PHP version, instead of installing the package of another PHP version

* **2026-10-19**
  * New documentation page for the fpm variant: serving HTTP (built-in Apache or another web server), constraints of PHP-FPM and migration from the apache variant
  * fpm variant: the time the built-in Apache waits for PHP-FPM can be configured with `APACHE_PROXY_TIMEOUT` (300 seconds by default)
  * Fix PHP-FPM not starting when the working directory belongs to root (`[pool www] user has not been defined`): its workers now run with the Apache user
  * fpm variant: optional built-in Apache (`PHP_FPM_WEB_SERVER=apache`): Apache (`mpm_event`) in front of PHP-FPM in the same container. Same features as the `apache` variant (`.htaccess`, `APACHE_DOCUMENT_ROOT`, `APACHE_EXTENSION_*`), lower memory usage and much better handling of concurrent connections (see `benchmarks/fpm-apache`)
  * PHP-FPM: the process manager and the access log can be configured with `PHP_FPM_PM*` and `PHP_FPM_ACCESS_LOG` environment variables
  * PHP-FPM: new `php-fpm-healthcheck` command (ping endpoint), usable as a Docker healthcheck or a Kubernetes probe
  * Accept the `http2` and `proxy_http2` Apache modules in `APACHE_EXTENSION_*` (HTTP/2 requires a threaded MPM such as `mpm_event`: it is not served with the `mpm_prefork` MPM required by mod_php)
  * Fix switching the Apache MPM with `APACHE_EXTENSION_*` (modules are now disabled before being enabled, the MPM last)

* **2026-10-12**
  * The README only describes the images and links to the documentation of each topic in the `docs` directory (extensions, php.ini, variants, processes, debugging, advanced features, contributing)
  * Add `APACHE_HTTP_PORT` and `APACHE_HTTPS_PORT` to change the ports Apache listens on (e.g. unprivileged ports)
  * Add `COMPOSER_VERSION` to install another Composer version (exact version or `1`, `2`, `2.2` channel), at the container start or at the build of a slim image
  * Add `LOCALES` to generate locales at the container start (e.g. `LOCALES=fr_FR.UTF-8 de_DE.UTF-8`): the `locales` package is installed in the fat images (~17MB) and with `ARG INSTALL_LOCALES=1` in the slim images
  * Add `DAEMON_COMMAND_*` (and `DAEMON_USER_*`, `docker` by default) to run long-running processes along with the main command (one container per process remains recommended): as soon as one of them exits, the container stops
  * Supercronic is supervised the same way: the container stops if Supercronic exits (it kept running without cron jobs before), and the cron jobs start after the startup commands

* **2026-10-09**
  * Imagick can read SVG images (also WMF, DjVu and OpenEXR): the fat images are ~17MB larger
  * Add the `opentelemetry` extension on PHP 8.2+
  * Upgrade Supercronic from 0.1.9 to 0.2.49 (built with an up-to-date Go version)
  * Fix Composer and NodeJS binaries (`vendor/bin`, `node_modules/.bin` and global Composer binaries) not found by `docker exec` / `docker compose exec` when run without their path
  * Fix extensions that could not be loaded without another extension: the required extensions are now enabled with them (`memcached` requires `igbinary` and `msgpack`, `redis` requires `igbinary`, `mailparse` requires `mbstring` and `swoole` requires `curl`)
  * Fix the container start when the mounted directory belongs to an ID used by a system account of the image (e.g. 998 for a `gitlab-runner` user): the commands were run with this account (no home directory, no sudo) instead of the `docker` user
  * Fix `DOCKER_USER` set to an ID used by a system account of the image (`usermod: UID already exists`)
  * Fix `php` run by a user that cannot use sudo (e.g. `sudo -u www-data php ...`): sudo password errors, and failure when a `PHP_*` variable had changed
  * Fix PHP warnings (e.g. an extension that cannot be loaded) breaking the container start: they were written in `generated_conf.ini`, in the crontab and in the startup commands
  * Fix the fpm variant stop: PHP-FPM is now stopped gracefully (`SIGQUIT`: running requests are completed) and port 9000 is exposed
  * Fix stop requests sent while the apache or fpm container is starting: the stop signal (`SIGWINCH` / `SIGQUIT`) was ignored by the entrypoint and the container was killed after the stop timeout
  * Fix Apache modules listed in the documentation but rejected by `APACHE_EXTENSION_*`: `brotli`, `cern_meta`, `imagemap`, `md`, `proxy_hcheck`, `proxy_uwsgi`, `socache_redis`
  * Images built from a slim image are ~105MB lighter: the apt binary caches (`/var/cache/apt/*.bin`) were left by the ONBUILD hook (even without any extension), and the hook no longer runs apt when `PHP_EXTENSIONS` is empty
  * Fat images are ~105MB lighter (same apt binary caches left after installing the extensions)

* **2026-10-06**
  * Fix ev and event extensions on PHP 7.4 (ev pinned to 1.1.5, event dependencies updated for Ubuntu 24.04)

* **2026-10-05**
  * The build now fails when an extension cannot be installed (failures were silently ignored)
  * Fix rdkafka: installed from the stable package (6.0.5) instead of an alpha version, and now available on PHP 8.5
  * Fix Blackfire CLI missing since its versioning switched to calendar versions
  * Fix swoole requiring mysqlnd
  * Document the supported PHP and NodeJS versions
  * Add the `decimal`, `gnupg`, `inotify`, `lz4`, `mcrypt`, `odbc`, `pdo_odbc` and `zstd` extensions on PHP 8.2+
  * Remove the unused `weakref` extension (PHP provides `WeakReference` natively since 7.4)
  * Support for Node v26 (corepack is now installed with npm since NodeJS no longer bundles it from v25)
  * PHP 8.1 and Node v20 (end of life) are no longer built by the main workflow: they are only built by the legacy workflow (Node v20 for PHP 8.1, 8.0 and 7.4)

* **2025-11-26**
  * Support for PHP 8.5

### Initial

**2025-01-27**
  * Upgrade the base version from Ubuntu 20.04 to 24.04
  * Default blackfire version is now the version 2 (v1 is still available with BLACKFIRE_VERSION=1 at buildtime but with securities issues)
  * Removing tags of version php / node who are no more supported 

## Version 4

### Minor changes

* **2024-05-31**
  * Support for Node v22

* **2023-12-13**
  * Support for PHP 8.3
  * Support for Node v20

* **2022-12-18**
  * Support for PHP 8.2

* **2021-09-22** 
  * Preview for PHP 8.1 | PHP 8.1 in release candidate 2 (miss many extensions)
  * Support for Node v16 | Version LTS
  * Support more PHP 8.0 extensions | Added : mongodb, swoole, zip and blackfire.
  * Enhance builder | Use BuildKit, add header to blueprint exported files and start a Makefile for common build usages.

### Initial

#### New features

- Support for PHP 8.0
- Support for Node 14

#### Breaking changes

- Base image is Ubuntu 20.04
- Dropped Node 8 images
- Dropped PHP 7.1

### Version 3

### Initial

#### Important changes

v2 images are based on a Debian Stretch. v3 images are based on Ubuntu 18.04.
Interally, v3 images are built from the Ondrej PPA. This is a radical change from v2 that was built from the official PHP Docker image. As a result, the v3 image do not have PECL installed, nor a build environment. This makes the v3 images ~200MB lighter.

#### Changes in extensions

The following extensions are now enabled by default: calendar exif pcntl shmop sockets sysvmsg sysvsem sysvshm wddx zip
The sqlite3 extension was previously enabled by default, but must now be enabled manually

### Version 2

### Initial

#### New features

- thecodingmachine/php image now has a "slim" variant that does not contain any extension but that can be used
  to [build the extensions very easily](https://github.com/thecodingmachine/docker-images-php/blob/dfdaa984f0fcc3d66a1b9fef5a6643582deb4d0d/README.md#compiling-extensions-in-the-slim-image).

#### Breaking changes

- PHP 7.1 base image is now **Debian Stretch**
- Dropped Node 6 images

#### New extensions

- Imagick

#### Organization

The project layout has been deeply changed. There is now only one branch for all the PHP versions.
Each extension now has its own installation script in the `/extensions/core` directory with symlinks for the 
extensions in the `/extensions/8.3` and `/extensions/8.4` directory based on the targeted PHP version.
