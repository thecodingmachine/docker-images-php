# Fonctions avancées

## Permissions {#permissions}

Les images limitent les problèmes de permissions de fichiers fréquents avec Docker.

Les commandes d'un conteneur tournent habituellement en `root`, donc les fichiers qu'elles créent (par ex. avec
`composer install`) appartiennent à `root` sur votre machine. Le conteneur et la machine ne partagent pas leurs
utilisateurs : vous êtes peut-être connecté en `superdev` (ID 1000) sur votre machine alors que le conteneur n'a aucun
utilisateur d'ID 1000.

Les images contiennent un utilisateur `docker`. Au démarrage, l'entrypoint regarde le propriétaire du répertoire de
travail (`/var/www/html` pour *apache* et *fpm*, `/usr/src/app` pour *cli*) et **change l'ID de l'utilisateur
`docker`** pour celui de ce propriétaire. Les commandes, Apache et PHP-FPM tournent alors sous `docker` :

- votre application PHP peut modifier n'importe quel fichier de votre projet ;
- vous pouvez modifier n'importe quel fichier créé par le conteneur.

<figure><img src="../assets/img/permissions.fr.svg" alt="L’utilisateur docker prend l’UID du propriétaire du projet monté" width="760"></figure>

Si cet ID est déjà pris par un compte système de l'image (par ex. `998`, utilisé par `systemd-network` dans l'image
et souvent par l'utilisateur `gitlab-runner` sur les machines de CI), ce compte système est déplacé vers un autre ID :
les commandes sont toujours lancées par l'utilisateur `docker`.

`DOCKER_USER` définit l'utilisateur explicitement, avec un nom d'utilisateur de l'image ou un ID :

```bash
DOCKER_USER=1001
```

**En production**, Apache ne devrait pas pouvoir modifier les fichiers PHP de votre application : si un attaquant peut
les changer par une faille de sécurité, il peut exécuter n'importe quel code PHP. Faites tourner Apache sous
`www-data` (voir [Utilisateur Apache](variants.md#apache-user)).

## NodeJS {#nodejs}

Les images fat ont des variantes NodeJS (par ex. `thecodingmachine/php:8.4-v5-apache-node24`), voir la
[liste des images](../../README.md#images).

Avec une image slim, l'ARG `NODE_VERSION` installe NodeJS (avec npm et yarn) pendant le build :

```Dockerfile
ARG NODE_VERSION=24
FROM thecodingmachine/php:8.4-v5-slim-apache
```

L'instruction `ARG NODE_VERSION` doit être écrite avant le `FROM`. Ce n'est pas une faute de frappe.

Les binaires de `node_modules/.bin` et de Composer (`vendor/bin`, binaires globaux) se lancent sans leur chemin, y
compris avec `docker exec` / `docker compose exec` (par ex. `docker compose exec app phpstan`).

## Version de Composer {#composer-version}

Les images sont livrées avec la dernière version de Composer. `COMPOSER_VERSION` en installe une autre : une version
exacte (par ex. `2.4.4`) ou un canal (`1`, `2`, ou `2.2` pour la version LTS).

```bash
COMPOSER_VERSION=2.4.4
```

La version est installée au démarrage du conteneur (il faut un accès réseau). Avec une image slim, installez-la
plutôt pendant le build, avec un ARG avant le `FROM` :

```Dockerfile
ARG COMPOSER_VERSION=2.4.4
FROM thecodingmachine/php:8.4-v5-slim-apache
```

## Locales {#locales}

Seules les locales `C`, `C.UTF-8` et `POSIX` sont disponibles par défaut. `LOCALES` liste les locales à générer au
démarrage du conteneur :

```bash
LOCALES=fr_FR.UTF-8 de_DE.UTF-8
# Facultatif : la locale par défaut de l'extension intl
PHP_INI_INTL__DEFAULT_LOCALE=fr_FR.UTF-8
```

Les outils de locales sont **installés par défaut dans les images fat**. Avec une image slim, installez-les avec un
ARG avant le `FROM` :

```Dockerfile
ARG INSTALL_LOCALES=1
FROM thecodingmachine/php:8.4-v5-slim-apache
```

## Clés privées SSH {#ssh-private-keys}

Si votre projet dépend d'un [paquet stocké dans un dépôt Git privé](https://getcomposer.org/doc/05-repositories.md#using-private-repositories),
`composer install` a besoin de votre clé privée SSH.

**En développement**, montez vos clés dans le conteneur :

```yml
services:
  my_app:
    image: thecodingmachine/php:8.4-v5-apache
    volumes:
      - ~/.ssh:/home/docker/.ssh
```

**Dans un Dockerfile**, passez la clé et la signature du serveur (`ssh-keyscan myserver.com`) en arguments de build :

```Dockerfile
FROM thecodingmachine/php:8.4-v5-apache

ARG SSH_PRIVATE_KEY
ARG SSH_KNOWN_HOSTS

RUN ssh-add <(echo "$SSH_PRIVATE_KEY")
RUN echo "$SSH_KNOWN_HOSTS" >> ~/.ssh/known_hosts
```

```bash
$ docker build -t my_image --build-arg SSH_PRIVATE_KEY="$SSH_PRIVATE_KEY" --build-arg SSH_KNOWN_HOSTS="$SSH_KNOWN_HOSTS" .
```

Attention : les arguments de build sont visibles dans l'historique de l'image. Préférez les
[secrets de build](https://docs.docker.com/build/building/secrets/) pour une image que vous distribuez.

## Kubernetes {#kubernetes}

L'entrypoint utilise `sudo` : l'utilisateur `docker` doit modifier la configuration de PHP en tant que `root`. Le
paramètre de sécurité Kubernetes `allowPrivilegeEscalation: false` interdit `sudo` et casse l'image, avec ce message dans
les logs :

```
sudo: effective uid is not 0, is /usr/bin/sudo on a file system with the 'nosuid' option set or an NFS file system without root privileges?
```

Ne passez jamais cette option à `false` :

```yml
apiVersion: v1
kind: Pod
# ...
spec:
  containers:
  - name: foobar
    image: thecodingmachine/php:8.4-v5-apache
    securityContext:
      allowPrivilegeEscalation: true # n'utilisez jamais "false" ici
```

Si votre cluster interdit d'écouter sur les ports inférieurs à 1024, voir [Ports d'Apache](variants.md#ports).
