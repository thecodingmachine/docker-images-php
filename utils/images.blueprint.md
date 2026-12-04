{{ $fr := eq .Orbit.lang "fr" }}{{ $image := .Orbit.Images }}{{ $versions := list "8.6" "8.5" "8.4" "8.3" "8.2" "8.1" }}{{ $nodeVersions := list "22" "24" "26" }}{{ $legacyVersions := list "8.1" }}{{ $legacyNodeVersions := list "20" "22" "24" "26" }}{{ $otherNodeVersions := list "16" "18" "20" }}{{ if $fr }}# Images

Toutes les images sont publiées sur [Docker Hub](https://hub.docker.com/r/thecodingmachine/php/tags) sous
`thecodingmachine/php:<tag>`. Le tag se lit `<version de PHP>-v5-[slim-]<variante>[-node<version de NodeJS>]` :

- *slim* : sans extensions préchargées ; sans `slim`, l'image *fat* contient les extensions les plus courantes,
  Supercronic et les outils de locales ;
- `-node<N>` : l'image *fat* avec NodeJS, npm et yarn.

Voir les [variantes](variants.md) pour choisir entre *cli*, *apache* et *fpm*, et les
[versions maintenues](https://github.com/thecodingmachine/docker-images-php#supported-versions) (en anglais).
{{ else }}# Images

All the images are published on [Docker Hub](https://hub.docker.com/r/thecodingmachine/php/tags) as
`thecodingmachine/php:<tag>`. A tag reads `<PHP version>-v5-[slim-]<variant>[-node<NodeJS version>]`:

- *slim*: no extensions preloaded; without `slim`, the *fat* image has the most common extensions, Supercronic and the
  locale tools;
- `-node<N>`: the *fat* image with NodeJS, npm and yarn.

See the [variants](variants.md) to choose between *cli*, *apache* and *fpm*, and the
[supported versions](https://github.com/thecodingmachine/docker-images-php#supported-versions).
{{ end }}

<div id="tag-picker" data-php="{{ join " " $versions }}" data-legacy="{{ join " " $legacyVersions }}" data-node="{{ join " " $nodeVersions }}" data-legacy-node="{{ join " " $legacyNodeVersions }}" data-other-node="{{ join " " $otherNodeVersions }}" data-default-php="{{ $image.php_version }}" data-default-node="{{ $image.node_version }}"></div>
{{ if $fr }}## Production : l'image slim {#production-the-slim-image}

En production, préférez l'image **slim** : elle ne contient que les extensions que vous listez, elle est donc plus
petite et expose moins. L'image **fat**, avec les extensions les plus courantes et Supercronic, est pratique en
développement.

### Dockerfile avec l'image slim {#dockerfile-with-the-slim-image}

Les ARG écrits **avant** le `FROM` sont lus par l'image slim pendant le build : `PHP_EXTENSIONS` liste les extensions
à installer, `NODE_VERSION` installe NodeJS (avec npm et yarn), dans n'importe quelle version publiée par
[NodeSource](https://github.com/nodesource/distributions), 16 ou plus, même sans tag `-node`.

```Dockerfile
ARG PHP_EXTENSIONS="apcu intl pdo_mysql"
ARG NODE_VERSION={{ $image.node_version }}
FROM thecodingmachine/php:{{ $image.php_version }}-v5-slim-apache

ENV TEMPLATE_PHP_INI=production

COPY --chown=docker:docker . /var/www/html
RUN composer install --no-dev --optimize-autoloader \
 && npm ci \
 && npm run build
```

### Dockerfile avec l'image fat {#dockerfile-with-the-fat-image}

Les extensions s'activent avec `PHP_EXTENSION_<nom>=1` (voir [Extensions](extensions.md)), et NodeJS vient avec les
tags `-node`.

```Dockerfile
FROM thecodingmachine/php:{{ $image.php_version }}-v5-apache-node{{ $image.node_version }}

ENV TEMPLATE_PHP_INI=production \
    PHP_EXTENSION_INTL=1

COPY --chown=docker:docker . /var/www/html
RUN composer install --no-dev --optimize-autoloader \
 && npm ci \
 && npm run build
```

L'image fat ignore l'ARG `NODE_VERSION`. Pour une version de NodeJS sans tag `-node` (ici NodeJS 20), partez de
l'image fat sans NodeJS et installez-le depuis NodeSource ; à partir de NodeJS 25, ajoutez
`sudo npm install -g corepack` avant `corepack enable` :

```Dockerfile
FROM thecodingmachine/php:{{ $image.php_version }}-v5-apache

RUN sudo apt-get update \
 && sudo apt-get install -y --no-install-recommends gnupg \
 && sudo mkdir -p /etc/apt/keyrings \
 && curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | sudo gpg --dearmor -o /etc/apt/keyrings/nodesource.gpg \
 && echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_20.x nodistro main" | sudo tee /etc/apt/sources.list.d/nodesource.list \
 && sudo apt-get update \
 && sudo apt-get install -y --no-install-recommends nodejs \
 && sudo corepack enable && sudo corepack prepare yarn@stable --activate \
 && sudo apt-get clean && sudo rm -rf /var/lib/apt/lists/*
```

### compose.yml

En développement, avec l'image fat et votre projet monté :

```yml
services:
  app:
    image: thecodingmachine/php:{{ $image.php_version }}-v5-apache
    ports:
      - "80:80"
    volumes:
      - .:/var/www/html
```

Avec un Dockerfile, remplacez `image:` par `build: .`. Ces exemples utilisent la variante *apache* ; pour *fpm*,
voir [la variante fpm](fpm.md).

{{ else }}## Production: the slim image

In production, prefer the **slim** image: it contains only the extensions you list, so it is smaller and exposes
less. The **fat** image, with the most common extensions and Supercronic, is handy in development.

### Dockerfile with the slim image

The ARGs written **before** the `FROM` are read by the slim image during the build: `PHP_EXTENSIONS` lists the
extensions to install, `NODE_VERSION` installs NodeJS (with npm and yarn), in any version published by
[NodeSource](https://github.com/nodesource/distributions), 16 or later, even without a `-node` tag.

```Dockerfile
ARG PHP_EXTENSIONS="apcu intl pdo_mysql"
ARG NODE_VERSION={{ $image.node_version }}
FROM thecodingmachine/php:{{ $image.php_version }}-v5-slim-apache

ENV TEMPLATE_PHP_INI=production

COPY --chown=docker:docker . /var/www/html
RUN composer install --no-dev --optimize-autoloader \
 && npm ci \
 && npm run build
```

### Dockerfile with the fat image

The extensions are enabled with `PHP_EXTENSION_<name>=1` (see [Extensions](extensions.md)), and NodeJS comes with
the `-node` tags.

```Dockerfile
FROM thecodingmachine/php:{{ $image.php_version }}-v5-apache-node{{ $image.node_version }}

ENV TEMPLATE_PHP_INI=production \
    PHP_EXTENSION_INTL=1

COPY --chown=docker:docker . /var/www/html
RUN composer install --no-dev --optimize-autoloader \
 && npm ci \
 && npm run build
```

The fat image ignores the `NODE_VERSION` ARG. For a NodeJS version without a `-node` tag (here NodeJS 20), start
from the fat image without NodeJS and install it from NodeSource; from NodeJS 25, add
`sudo npm install -g corepack` before `corepack enable`:

```Dockerfile
FROM thecodingmachine/php:{{ $image.php_version }}-v5-apache

RUN sudo apt-get update \
 && sudo apt-get install -y --no-install-recommends gnupg \
 && sudo mkdir -p /etc/apt/keyrings \
 && curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | sudo gpg --dearmor -o /etc/apt/keyrings/nodesource.gpg \
 && echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_20.x nodistro main" | sudo tee /etc/apt/sources.list.d/nodesource.list \
 && sudo apt-get update \
 && sudo apt-get install -y --no-install-recommends nodejs \
 && sudo corepack enable && sudo corepack prepare yarn@stable --activate \
 && sudo apt-get clean && sudo rm -rf /var/lib/apt/lists/*
```

### compose.yml

In development, with the fat image and your project mounted:

```yml
services:
  app:
    image: thecodingmachine/php:{{ $image.php_version }}-v5-apache
    ports:
      - "80:80"
    volumes:
      - .:/var/www/html
```

With a Dockerfile, replace `image:` with `build: .`. These examples use the *apache* variant; for *fpm*, see
[the fpm variant](fpm.md).

{{ end }}{{ if $fr }}## Tous les tags {#all-the-tags}{{ else }}## All the tags{{ end }}
{{ range $variant := list "apache" "fpm" "cli" }}
### {{ $variant }}

| PHP | fat | slim | NodeJS |
|-----|-----|------|--------|
{{ range $phpV := $versions }}{{ $nodes := $nodeVersions }}{{ if has $phpV $legacyVersions }}{{ $nodes = $legacyNodeVersions }}{{ end }}| {{ $phpV }} | `{{ $phpV }}-v5-{{ $variant }}` | `{{ $phpV }}-v5-slim-{{ $variant }}` |{{ range $nodeV := $nodes }} `{{ $phpV }}-v5-{{ $variant }}-node{{ $nodeV }}`{{ end }} |
{{ end }}{{ end }}
{{ if $fr }}## Versions de patch {#patch-releases}

Chaque version de patch de PHP a aussi son tag, par ex. `{{ $image.php_version }}.1-v5-cli`. Préférez le tag
`{{ $image.php_version }}-v5-cli` : il reçoit chaque version de patch (qui ne contient que des correctifs) et chaque
reconstruction des images. Le tag d'une version de patch n'est plus reconstruit une fois la suivante sortie : il ne
reçoit plus aucun correctif de sécurité. Gardez-le pour un besoin précis, par ex. une régression dans la dernière
version de patch, et voir [Sécurité](security.md).
{{ else }}## Patch releases

Each patch release of PHP also has its tag, e.g. `{{ $image.php_version }}.1-v5-cli`. Prefer the
`{{ $image.php_version }}-v5-cli` tag: it gets every patch release (which only contains bug fixes) and every rebuild of
the images. The tag of a patch release is no longer rebuilt once the next one is out: it gets no more security fixes.
Keep it for a specific need, e.g. a regression in the latest patch release, and see [Security](security.md).
{{ end }}

<!-- DO NOT EDIT THIS FILE: make your changes in utils/images.blueprint.md, then run make blueprint -->
