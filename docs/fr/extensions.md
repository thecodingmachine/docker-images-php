# Extensions PHP

Les images existent en 2 *types* :

- les images **slim** ne contiennent que les extensions de base : vous les utiliserez typiquement dans un `Dockerfile`
  qui compile les extensions dont votre application a besoin ;
- les images **fat** contiennent les extensions les plus utilisées, prêtes à être activées par des variables
  d'environnement : vous les utiliserez typiquement en local ou en CI.

## Extensions des images slim {#extensions-of-the-slim-images}

Ces extensions sont activées par défaut dans les images slim : `calendar` `ctype` `curl` `date` `dom` `exif` `fileinfo`
`filter` `ftp` `gettext` `iconv` `json` `mbstring` `opcache` `openssl` `pcntl` `pcre` `PDO` `Phar` `posix` `readline`
`Reflection` `session` `shmop` `SimpleXML` `sockets` `sodium` `SPL` `sysvmsg` `sysvsem` `sysvshm` `tokenizer` `xml`
`xmlreader` `xmlwriter` `xsl` `zip`

Cette liste peut être obsolète, vous pouvez la vérifier avec : `docker run --rm thecodingmachine/php:8.6-v5-slim-cli php -m`

## Extensions des images fat {#extensions-of-the-fat-images}

**Activées par défaut (en plus des extensions des images slim) :** `apcu` `hash` `iconv` `igbinary` `mysqli`
`mysqlnd` `pdo_mysql` `redis` `soap` `xsl` `zlib`

**Disponibles (activables par variables d'environnement) :** `amqp` `ast` `bcmath` `blackfire` `bz2` `dba` `decimal`
`ds` `enchant` `exif` `excimer` `ffi` `mailparse` `msgpack` `gd` `gettext` `gmp` `gnupg` `grpc` `igbinary` `imagick`
`imap` `inotify` `intl` `ldap` `lz4` `mcrypt` `memcached` `mongodb` `odbc` `opentelemetry` `pcov` `pdo_dblib`
`pdo_odbc` `pdo_pgsql` `pdo_sqlite` `pgsql` `pspell` `rdkafka` `shmop` `snmp` `sockets` `spx` `sqlite3` `swoole` `tidy`
`uploadprogress` `uuid` `xdebug` `xhprof` `xmlrpc` `xsl` `yaml` `zstd`

Cette liste peut être obsolète, vous pouvez la vérifier avec : `docker run --rm thecodingmachine/php:8.6-v5-cli php -m`

**Remarques :**

- *ev* n'est pas disponible en PHP 8.1+
- *swoole* n'est pas disponible en PHP 8.6 : swoole ne le prend pas encore en charge
- *spx* n'est pas disponible en PHP 8.6 : SPX ne le prend pas encore en charge
- *mcrypt* est obsolète et son usage est déconseillé : elle n'est fournie que pour les applications anciennes
- *imagick* prend en charge les images SVG, WMF, DjVu et OpenEXR en plus des formats courants. Si vous traitez des
  images non fiables, vous pouvez restreindre les formats autorisés dans la politique d'ImageMagick
  (`/etc/ImageMagick-6/policy.xml`)
- Les extensions dont dépend une extension activée sont activées avec elle, même si elles sont désactivées : `igbinary`
  et `msgpack` pour *memcached*, `igbinary` pour *redis*, `mbstring` pour *mailparse*, `curl` et `mysqlnd` pour
  *swoole*, `mysqlnd` pour *mysqli* et *pdo_mysql*
- Pour debugger, profiler ou mesurer le coverage (*xdebug*, *pcov*, *excimer*, *xhprof*, *spx*, *blackfire*, *opentelemetry*), voir [Debugging, profiling, coverage](../debugging/#lang=fr)

## Activer et désactiver des extensions dans les images fat {#enablingdisabling-extensions-in-the-fat-images}

Utilisez les variables d'environnement `PHP_EXTENSION_<nom de l'extension>` :

```yml
services:
  my_app:
    image: thecodingmachine/php:8.6-v5-apache
    environment:
      # Active l'extension PostgreSQL
      PHP_EXTENSION_PGSQL: 1
      # Désactive l'extension Mysqli (activée par défaut)
      PHP_EXTENSION_MYSQLI: 0
```

Autre possibilité, la variable `PHP_EXTENSIONS` liste les extensions à activer :

```bash
PHP_EXTENSIONS=pgsql gettext imap
```

## Compiler des extensions dans les images slim {#compiling-extensions-in-the-slim-images}

Avec une image slim, l'ARG `PHP_EXTENSIONS` liste les extensions à installer pendant le build :

```Dockerfile
ARG PHP_EXTENSIONS="apcu mysqli pdo_mysql redis soap"
FROM thecodingmachine/php:8.6-v5-slim-apache
# Le build télécharge et compile automatiquement les extensions
# (grâce à un hook ONBUILD de l'image slim)
```

Attention :

- L'instruction `ARG PHP_EXTENSIONS` doit être écrite avant le `FROM`. Ce n'est pas une faute de frappe.
- `ARG PHP_EXTENSIONS=""` n'est pas la même chose que `ENV PHP_EXTENSIONS=""`.
- `ARG PHP_EXTENSION_<nom de l'extension>` (comme les variables d'environnement des images fat) n'est pas pris en charge.
- Avec un build multi-stage, l'`ARG` doit être tout en haut du fichier (avant le premier `FROM`) :

```Dockerfile
# L'ARG PHP_EXTENSIONS s'applique à l'image slim
ARG PHP_EXTENSIONS="apcu mysqli pdo_mysql soap"

FROM thecodingmachine/php:8.6-v5-apache-node24 AS builder

COPY --chown=docker:docker sources/web .
RUN composer install &&\
    yarn install &&\
    yarn build

# L'image slim compile les extensions listées tout en haut du fichier
FROM thecodingmachine/php:8.6-v5-slim-apache

ENV APP_ENV=prod \
    APACHE_DOCUMENT_ROOT=public/

COPY --from=builder /var/www/html .
```

Dans cet exemple, l'image fat lance le `yarn build`, et le résultat est copié dans une image slim qui ne contient pas
NodeJS et ne contient que les extensions nécessaires.
