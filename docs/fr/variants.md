# Variantes : cli, apache et fpm

| Variante | Commande par défaut  | Répertoire de travail | Port                                                             |
|----------|----------------------|-----------------------|------------------------------------------------------------------|
| cli      | `php -v`             | `/usr/src/app`        | -                                                                |
| apache   | `apache2-foreground` | `/var/www/html`       | `80` (HTTP)                                                      |
| fpm      | `php-fpm`            | `/var/www/html`       | `9000` (FastCGI, pas de HTTP), `80` (HTTP) avec l'Apache intégré |

Montez ou copiez votre application dans le répertoire de travail.

<figure><img src="../assets/img/images.fr.svg" alt="Les 3 variantes en images slim, fat et node" width="760"></figure>

## cli {#cli}

Les images *cli* attendent une commande : remplacez la *command* Docker, jamais l'*entrypoint* (il configure PHP,
l'utilisateur, les tâches cron… voir [Processus](processes.md)).

```Dockerfile
FROM thecodingmachine/php:8.4-v5-cli

CMD ["php", "myprogram.php", "some_param"]
```

```yml
services:
  my_app:
    image: thecodingmachine/php:8.4-v5-cli
    command: php myprogram.php some_param
```

## apache {#apache}

Apache exécute PHP avec `mod_php`. Les sections ci-dessous s'appliquent aussi à
l'[Apache intégré de la variante *fpm*](#built-in-apache).

Pour une nouvelle application, préférez la variante *fpm* avec son Apache intégré : les mêmes fonctionnalités,
avec 63 % de trafic servi en plus en HTTPS et jusqu'à 29 % de plus pendant un pic de trafic
([benchmark](../../benchmarks/capacity/README.md)). Voir [La variante fpm](fpm.md) et ses
[notes de migration](fpm.md#migrating-from-the-apache-variant).

### Racine web {#document-root}

`APACHE_DOCUMENT_ROOT` définit la racine web (votre répertoire « public »). Un chemin relatif part de
`/var/www/html` :

```bash
# Ces 2 variables sont identiques
APACHE_DOCUMENT_ROOT=public/
APACHE_DOCUMENT_ROOT=/var/www/html/public
```

### Ports {#ports}

Apache écoute sur le port 80 (et 443 quand le module `ssl` est activé). `APACHE_HTTP_PORT` et `APACHE_HTTPS_PORT`
changent ces ports, par exemple pour utiliser des ports non privilégiés :

```bash
APACHE_HTTP_PORT=8080
APACHE_HTTPS_PORT=8443
```

### Modules Apache {#apache-modules}

Utilisez les variables d'environnement `APACHE_EXTENSION_<nom du module>` :

```yml
services:
  my_app:
    image: thecodingmachine/php:8.4-v5-apache
    environment:
      APACHE_EXTENSION_DAV: 1
      APACHE_EXTENSION_SSL: 1
```

Autre possibilité, la variable `APACHE_EXTENSIONS` liste les modules à activer :

```bash
APACHE_EXTENSIONS="dav ssl"
```

**Modules activés par défaut :** `access_compat` `alias` `auth_basic` `authn_core` `authn_file` `authz_core`
`authz_host` `authz_user` `autoindex` `deflate` `dir` `env` `expires` `filter` `mime` `mpm_prefork` `negotiation`
`php8.x` (votre version de PHP) `reqtimeout` `rewrite` `setenvif` `status`

Pour l'Apache intégré de la variante *fpm*, `mpm_event` `proxy` `proxy_fcgi` sont activés à la place de `mpm_prefork`
et `php8.x` (`mod_php` n'est pas disponible).

**Modules disponibles :** `access_compat` `actions` `alias` `allowmethods` `asis` `auth_basic` `auth_digest` `auth_form`
`authn_anon` `authn_core` `authn_dbd` `authn_dbm` `authn_file` `authn_socache` `authnz_fcgi` `authnz_ldap`
`authz_core` `authz_dbd` `authz_dbm` `authz_groupfile` `authz_host` `authz_owner` `authz_user` `autoindex` `brotli`
`buffer` `cache` `cache_disk` `cache_socache` `cern_meta` `cgi` `cgid` `charset_lite` `data` `dav` `dav_fs`
`dav_lock` `dbd` `deflate` `dialup` `dir` `dump_io` `echo` `env` `ext_filter` `expires` `file_cache` `filter`
`headers` `heartbeat` `heartmonitor` `ident` `imagemap` `include` `info` `lbmethod_bybusyness`
`lbmethod_byrequests` `lbmethod_bytraffic` `lbmethod_heartbeat` `ldap` `log_debug` `log_forensic` `lua` `macro` `md`
`mime` `mime_magic` `mpm_event` `mpm_prefork` `mpm_worker` `negotiation` `php8.x` `proxy` `proxy_ajp`
`proxy_balancer` `proxy_connect` `proxy_express` `proxy_fcgi` `proxy_fdpass` `proxy_ftp` `proxy_hcheck` `proxy_html`
`proxy_http` `proxy_scgi` `proxy_uwsgi` `proxy_wstunnel` `ratelimit` `reflector` `remoteip` `reqtimeout` `request`
`rewrite` `sed` `session` `session_cookie` `session_crypto` `session_dbd` `setenvif` `slotmem_plain` `slotmem_shm`
`socache_dbm` `socache_memcache` `socache_redis` `socache_shmcb` `speling` `ssl` `status` `substitute` `suexec`
`unique_id` `userdir` `usertrack` `vhost_alias` `xml2enc`

Cette liste peut être obsolète, vous pouvez la vérifier avec : `docker run --rm thecodingmachine/php:8.4-v5-slim-apache a2enmod`

### Connexions et processus {#connections-and-processes}

| Variable d'environnement     | Variante *apache* (`mpm_prefork`) | Variante *fpm* (`mpm_event`) | Description |
|------------------------------|-----------------------------------|------------------------------|-------------|
| `APACHE_MAX_REQUEST_WORKERS` | `150`                             | `150`                        | `MaxRequestWorkers` : nombre maximal de processus Apache (chacun embarque PHP) ou de threads (jusqu'à 1600) |
| `APACHE_KEEPALIVE`           | `On`                              | `On`                         | `KeepAlive` avec les clients |
| `APACHE_KEEPALIVE_TIMEOUT`   | `5`                               | `5`                          | `KeepAliveTimeout`, en secondes |

Avec `mod_php`, un processus est occupé pendant toute la vie d'une connexion, y compris le temps d'inactivité d'une
connexion keep-alive, et utilise la mémoire d'une requête PHP : derrière un reverse proxy, désactivez le keep-alive
(`APACHE_KEEPALIVE=Off`) et calibrez `APACHE_MAX_REQUEST_WORKERS` selon la mémoire du conteneur (150 processus de
100 Mo demandent 15 Go).

Le [simulateur de tuning](../tuning/#lang=fr) choisit ces paramètres (et ceux de PHP-FPM) pour votre application, vos
utilisateurs et votre conteneur, par exemple un [CRM avec 20 salariés](../tuning/#lang=fr&app=crm&users=20&front=proxy) ou
un [site WordPress avec 100 visiteurs et HTTPS dans le conteneur](../tuning/#lang=fr&app=wp&users=100&front=https).

### Derrière un reverse proxy {#behind-a-reverse-proxy}

Derrière Traefik, nginx ou un ingress Kubernetes, listez les proxys dans `APACHE_TRUSTED_PROXIES`, et définissez
`APACHE_TRUSTED_CLOUDFLARE=1` derrière Cloudflare : Apache et PHP obtiennent l'IP des utilisateurs (`REMOTE_ADDR`,
log d'accès, `Require ip`) et `HTTPS=on` pour les requêtes que le proxy a reçues en HTTPS. Le conteneur vérifie
lui-même l'adresse de chaque intermédiaire : un header `X-Forwarded-For` ou `CF-Connecting-IP` falsifié est ignoré.

```yml
services:
  app:
    image: thecodingmachine/php:8.4-v5-fpm
    environment:
      PHP_FPM_WEB_SERVER: apache
      # Le nom du service Traefik
      APACHE_TRUSTED_PROXIES: traefik
      # Les plages de Cloudflare (mises à jour chaque jour) ; "only" refuse aussi les requêtes envoyées sans Cloudflare
      APACHE_TRUSTED_CLOUDFLARE: "1"
```

Le [guide du reverse proxy](../reverse-proxy/#lang=fr) donne la configuration de votre installation (Traefik, nginx,
Kubernetes, avec ou sans Cloudflare) et explique pourquoi les trusted proxies de Symfony ou Laravel ne suffisent pas.

### Logs {#logs}

Le log d'accès va sur la sortie standard du conteneur et le log d'erreurs sur sa sortie d'erreur
(`docker compose logs app`). `APACHE_LOG_FORMAT` choisit le format du log d'accès : `combined` (par défaut),
`detailed` (combined + temps de réponse en µs + adresse du proxy), `json`, ou un
[format de mod_log_config](https://httpd.apache.org/docs/2.4/mod/mod_log_config.html#formats) écrit tel quel.

`APACHE_LOG_OUTPUT=file` les écrit plutôt dans `/var/log/apache2`, un fichier par jour (`access.2026-11-13.log`,
`error.2026-11-13.log`), avec une rotation à minuit UTC, compressés en gzip et supprimés après
`APACHE_LOG_RETENTION_DAYS` jours (14 par défaut). `APACHE_LOG_MAX_SIZE` (`100M`, `1G`) commence aussi un nouveau
fichier quand il atteint cette taille, les noms prenant alors l'heure (`access.2026-11-13.143002.log`). Montez un
répertoire du serveur ou un volume sur `/var/log/apache2` : sans cela, les logs sont perdus avec le conteneur.

```yml
services:
  app:
    image: thecodingmachine/php:8.4-v5-apache
    environment:
      APACHE_LOG_FORMAT: json
      APACHE_LOG_OUTPUT: file
      APACHE_LOG_RETENTION_DAYS: 30
      APACHE_LOG_MAX_SIZE: 100M
    volumes:
      - ./logs:/var/log/apache2
```

### Utilisateur Apache {#apache-user}

Apache tourne sous l'utilisateur `docker`, qui a les droits du propriétaire de vos fichiers (voir
[Permissions](advanced.md#permissions)). En production, faites-le plutôt tourner sous `www-data` :

```Dockerfile
FROM thecodingmachine/php:8.4-v5-apache

ENV APACHE_RUN_USER=www-data \
    APACHE_RUN_GROUP=www-data
```

## fpm {#fpm}

PHP-FPM écoute sur le port 9000 et parle FastCGI, pas HTTP : placez un serveur web (nginx, Caddy, Apache…) devant lui,
dans un autre conteneur, et faites-le pointer vers `fpm-container:9000`.

```bash
$ docker run -p 9000:9000 --rm -v "$PWD":/var/www/html thecodingmachine/php:8.4-v5-fpm
```

Un `docker stop` arrête PHP-FPM proprement (`SIGQUIT`), avec ou sans l'Apache intégré : les requêtes en cours se
terminent.

### Apache intégré {#built-in-apache}

Avec `PHP_FPM_WEB_SERVER=apache`, la variante *fpm* fait tourner Apache (`mpm_event`) devant PHP-FPM, dans le même
conteneur, avec les fonctionnalités Apache de la variante *apache* (`.htaccess`, [racine web](#document-root),
[ports](#ports), [modules](#apache-modules)). Le nombre de workers PHP se configure indépendamment (voir
[Paramètres de PHP-FPM](#php-fpm-settings)), et `APACHE_PROXY_TIMEOUT` fixe combien de temps Apache attend PHP-FPM
(`300` secondes par défaut).

```bash
$ docker run -p 80:80 --rm -e PHP_FPM_WEB_SERVER=apache -v "$PWD":/var/www/html thecodingmachine/php:8.4-v5-fpm
```

[Exécuter une application avec la variante fpm](fpm.md) détaille ses avantages, les contraintes de PHP-FPM (nombre de
workers et mémoire, timeouts, `php_value` dans `.htaccess`), comment utiliser plutôt votre propre serveur web
(nginx…) et comment migrer depuis la variante *apache*.

### Paramètres de PHP-FPM {#php-fpm-settings}

Le gestionnaire de processus de PHP-FPM se configure par des variables d'environnement (les valeurs par défaut sont
celles du paquet Ubuntu) :

| Variable d'environnement       | Paramètre de `php-fpm.conf` | Défaut            |
|--------------------------------|---------------------------|-------------------|
| `PHP_FPM_PM`                   | `pm`                      | `dynamic`         |
| `PHP_FPM_PM_MAX_CHILDREN`      | `pm.max_children`         | `5`               |
| `PHP_FPM_PM_START_SERVERS`     | `pm.start_servers`        | `2`               |
| `PHP_FPM_PM_MIN_SPARE_SERVERS` | `pm.min_spare_servers`    | `1`               |
| `PHP_FPM_PM_MAX_SPARE_SERVERS` | `pm.max_spare_servers`    | `3`               |
| `PHP_FPM_PM_MAX_REQUESTS`      | `pm.max_requests`         | `0`               |
| `PHP_FPM_ACCESS_LOG`           | `access.log`              | `/proc/self/fd/2` |

La commande `php-fpm-healthcheck` vérifie que PHP-FPM répond (sur son point d'accès `/ping`). Vous pouvez l'utiliser
comme healthcheck Docker ou comme sonde Kubernetes :

```yml
services:
  my_app:
    image: thecodingmachine/php:8.4-v5-fpm
    healthcheck:
      test: ["CMD", "php-fpm-healthcheck"]
```
