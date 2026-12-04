# Images

Toutes les images sont publiées sur [Docker Hub](https://hub.docker.com/r/thecodingmachine/php/tags) sous
`thecodingmachine/php:<tag>`. Le tag se lit `<version de PHP>-v5-[slim-]<variante>[-node<version de NodeJS>]` :

- *slim* : sans extensions préchargées ; sans `slim`, l'image *fat* contient les extensions les plus courantes,
  Supercronic et les outils de locales ;
- `-node<N>` : l'image *fat* avec NodeJS, npm et yarn.

Voir les [variantes](variants.md) pour choisir entre *cli*, *apache* et *fpm*, et les
[versions maintenues](https://github.com/thecodingmachine/docker-images-php#supported-versions) (en anglais).


<div id="tag-picker" data-php="8.6 8.5 8.4 8.3 8.2 8.1" data-legacy="8.1" data-node="22 24 26" data-legacy-node="20 22 24 26" data-other-node="16 18 20" data-default-php="8.4" data-default-node="24"></div>
## Production : l'image slim {#production-the-slim-image}

En production, préférez l'image **slim** : elle ne contient que les extensions que vous listez, elle est donc plus
petite et expose moins. L'image **fat**, avec les extensions les plus courantes et Supercronic, est pratique en
développement.

### Dockerfile avec l'image slim {#dockerfile-with-the-slim-image}

Les ARG écrits **avant** le `FROM` sont lus par l'image slim pendant le build : `PHP_EXTENSIONS` liste les extensions
à installer, `NODE_VERSION` installe NodeJS (avec npm et yarn), dans n'importe quelle version publiée par
[NodeSource](https://github.com/nodesource/distributions), 16 ou plus, même sans tag `-node`.

```Dockerfile
ARG PHP_EXTENSIONS="apcu intl pdo_mysql"
ARG NODE_VERSION=24
FROM thecodingmachine/php:8.4-v5-slim-apache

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
FROM thecodingmachine/php:8.4-v5-apache-node24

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
FROM thecodingmachine/php:8.4-v5-apache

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
    image: thecodingmachine/php:8.4-v5-apache
    ports:
      - "80:80"
    volumes:
      - .:/var/www/html
```

Avec un Dockerfile, remplacez `image:` par `build: .`. Ces exemples utilisent la variante *apache* ; pour *fpm*,
voir [la variante fpm](fpm.md).

## Tous les tags {#all-the-tags}

### apache

| PHP | fat | slim | NodeJS |
|-----|-----|------|--------|
| 8.6 | `8.6-v5-apache` | `8.6-v5-slim-apache` | `8.6-v5-apache-node22` `8.6-v5-apache-node24` `8.6-v5-apache-node26` |
| 8.5 | `8.5-v5-apache` | `8.5-v5-slim-apache` | `8.5-v5-apache-node22` `8.5-v5-apache-node24` `8.5-v5-apache-node26` |
| 8.4 | `8.4-v5-apache` | `8.4-v5-slim-apache` | `8.4-v5-apache-node22` `8.4-v5-apache-node24` `8.4-v5-apache-node26` |
| 8.3 | `8.3-v5-apache` | `8.3-v5-slim-apache` | `8.3-v5-apache-node22` `8.3-v5-apache-node24` `8.3-v5-apache-node26` |
| 8.2 | `8.2-v5-apache` | `8.2-v5-slim-apache` | `8.2-v5-apache-node22` `8.2-v5-apache-node24` `8.2-v5-apache-node26` |
| 8.1 | `8.1-v5-apache` | `8.1-v5-slim-apache` | `8.1-v5-apache-node20` `8.1-v5-apache-node22` `8.1-v5-apache-node24` `8.1-v5-apache-node26` |

### fpm

| PHP | fat | slim | NodeJS |
|-----|-----|------|--------|
| 8.6 | `8.6-v5-fpm` | `8.6-v5-slim-fpm` | `8.6-v5-fpm-node22` `8.6-v5-fpm-node24` `8.6-v5-fpm-node26` |
| 8.5 | `8.5-v5-fpm` | `8.5-v5-slim-fpm` | `8.5-v5-fpm-node22` `8.5-v5-fpm-node24` `8.5-v5-fpm-node26` |
| 8.4 | `8.4-v5-fpm` | `8.4-v5-slim-fpm` | `8.4-v5-fpm-node22` `8.4-v5-fpm-node24` `8.4-v5-fpm-node26` |
| 8.3 | `8.3-v5-fpm` | `8.3-v5-slim-fpm` | `8.3-v5-fpm-node22` `8.3-v5-fpm-node24` `8.3-v5-fpm-node26` |
| 8.2 | `8.2-v5-fpm` | `8.2-v5-slim-fpm` | `8.2-v5-fpm-node22` `8.2-v5-fpm-node24` `8.2-v5-fpm-node26` |
| 8.1 | `8.1-v5-fpm` | `8.1-v5-slim-fpm` | `8.1-v5-fpm-node20` `8.1-v5-fpm-node22` `8.1-v5-fpm-node24` `8.1-v5-fpm-node26` |

### cli

| PHP | fat | slim | NodeJS |
|-----|-----|------|--------|
| 8.6 | `8.6-v5-cli` | `8.6-v5-slim-cli` | `8.6-v5-cli-node22` `8.6-v5-cli-node24` `8.6-v5-cli-node26` |
| 8.5 | `8.5-v5-cli` | `8.5-v5-slim-cli` | `8.5-v5-cli-node22` `8.5-v5-cli-node24` `8.5-v5-cli-node26` |
| 8.4 | `8.4-v5-cli` | `8.4-v5-slim-cli` | `8.4-v5-cli-node22` `8.4-v5-cli-node24` `8.4-v5-cli-node26` |
| 8.3 | `8.3-v5-cli` | `8.3-v5-slim-cli` | `8.3-v5-cli-node22` `8.3-v5-cli-node24` `8.3-v5-cli-node26` |
| 8.2 | `8.2-v5-cli` | `8.2-v5-slim-cli` | `8.2-v5-cli-node22` `8.2-v5-cli-node24` `8.2-v5-cli-node26` |
| 8.1 | `8.1-v5-cli` | `8.1-v5-slim-cli` | `8.1-v5-cli-node20` `8.1-v5-cli-node22` `8.1-v5-cli-node24` `8.1-v5-cli-node26` |

## Versions de patch {#patch-releases}

Chaque version de patch de PHP a aussi son tag, par ex. `8.4.1-v5-cli`. Préférez le tag
`8.4-v5-cli` : il reçoit chaque version de patch (qui ne contient que des correctifs) et chaque
reconstruction des images. Le tag d'une version de patch n'est plus reconstruit une fois la suivante sortie : il ne
reçoit plus aucun correctif de sécurité. Gardez-le pour un besoin précis, par ex. une régression dans la dernière
version de patch, et voir [Sécurité](security.md).


<!-- DO NOT EDIT THIS FILE: make your changes in utils/images.blueprint.md, then run make blueprint -->
