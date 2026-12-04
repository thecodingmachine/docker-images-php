# Processus : commandes de démarrage, tâches cron et daemons

À chaque démarrage, l'entrypoint de l'image :

1. configure PHP (extensions, `php.ini`), Apache, Composer et les locales à partir des variables d'environnement ;
2. lance les [commandes de démarrage](#startup-commands) ;
3. lance la commande principale (la *command* Docker : Apache, PHP-FPM ou votre commande CLI), avec
   [Supercronic](#cron-jobs) et les [daemons](#daemons) s'il y en a.

<figure><img src="../assets/img/processes.fr.svg" alt="L’entrypoint, puis les commandes de démarrage, puis la commande principale avec les cron jobs et les daemons" width="760"></figure>

## Commandes de démarrage {#startup-commands}

Les variables `STARTUP_COMMAND_<suffixe>` sont lancées dans l'ordre de leur suffixe avant la commande principale, par
exemple pour installer les dépendances ou appliquer les migrations de la base de données :

```bash
STARTUP_COMMAND_1=composer install
STARTUP_COMMAND_2=vendor/bin/doctrine orm:schema-tool:update
```

Elles sont lancées par l'utilisateur `docker` (voir [Permissions](advanced.md#permissions)), ou par l'utilisateur
d'ID `UID` si cette variable est définie (par ex. `UID=0` pour `root`). Le conteneur s'arrête si une commande échoue.

Autre possibilité, un fichier exécutable monté sur `/etc/container/startup.sh` est lancé avant ces commandes :

```bash
$ docker run --rm -v "$PWD":/usr/src/app -v "$PWD/my-startup-script.sh":/etc/container/startup.sh \
    thecodingmachine/php:8.4-v5-cli php your-script.php
```

## Tâches cron {#cron-jobs}

Les variables `CRON_SCHEDULE`, `CRON_COMMAND` et (si besoin) `CRON_USER` définissent une tâche cron :

```bash
# L'utilisateur qui lance la tâche (root par défaut)
CRON_USER=root
# La planification (ici : toutes les minutes)
CRON_SCHEDULE=* * * * *
# La commande
CRON_COMMAND=vendor/bin/console do:stuff
```

Pour plusieurs tâches, ajoutez le même suffixe aux variables de chaque tâche :

```bash
CRON_USER_1=root
CRON_SCHEDULE_1=* * * * *
CRON_COMMAND_1=vendor/bin/console do:stuff

CRON_USER_2=www-data
CRON_SCHEDULE_2=0 3 * * *
CRON_COMMAND_2=vendor/bin/console other:stuff
```

La sortie des tâches est envoyée dans les logs Docker.

Les conteneurs tournent dans le fuseau horaire UTC : la variable `TZ` le change.

```bash
# Lance cette tâche à 1 h, heure de Paris
TZ=Europe/Paris
CRON_SCHEDULE_1=0 1 * * *
CRON_COMMAND_1=vendor/bin/console do:stuff
```

Les tâches sont lancées par [Supercronic](https://github.com/aptible/supercronic), un remplaçant de cron conçu pour
les conteneurs. Il est **installé par défaut dans les images fat**. Avec une image slim, installez-le avec un ARG avant
le `FROM` :

```Dockerfile
ARG INSTALL_CRON=1
FROM thecodingmachine/php:8.4-v5-slim-apache
```

`SUPERCRONIC_OPTIONS` passe des options à Supercronic. Par exemple, par défaut, une tâche n'est pas relancée tant que
son exécution précédente n'est pas terminée ; `-overlapping` le permet :

```bash
SUPERCRONIC_OPTIONS=-overlapping -debug
```

Voir la [documentation de Supercronic](https://github.com/aptible/supercronic/blob/master/README.md) pour les autres
options.

Supercronic est supervisé comme les [daemons](#daemons) : s'il s'arrête, le conteneur s'arrête.

**Important** : les tâches tournent dans chaque conteneur démarré avec votre configuration. Si votre application passe
à plusieurs conteneurs, une tâche qui doit tourner une fois par application (et non une fois par conteneur) relève de
votre orchestrateur (par ex. un CronJob Kubernetes) ou d'un conteneur dédié.

## Daemons {#daemons}

**Préférez un conteneur par processus.** Par exemple, lancez un worker de queue Laravel dans son propre conteneur
(l'image *cli*, avec `php artisan queue:work` comme commande) plutôt que dans le conteneur Apache : Docker et votre
orchestrateur peuvent alors redémarrer, multiplier, limiter et surveiller chaque processus.

Quand un conteneur séparé n'est pas possible, les variables `DAEMON_COMMAND_<suffixe>` démarrent des processus de
longue durée avec la commande principale. Ils sont lancés par l'utilisateur `docker` (voir
[Permissions](advanced.md#permissions)), ou par l'utilisateur défini dans la variable `DAEMON_USER_<suffixe>` de même
suffixe (un nom d'utilisateur ou un ID) :

```bash
DAEMON_COMMAND_1=php artisan queue:work
DAEMON_COMMAND_2=php artisan horizon
DAEMON_USER_2=www-data
```

Une commande qui se termine, comme `composer install`, est une [commande de démarrage](#startup-commands), pas un
daemon : sa fin arrêterait le conteneur.

Ces processus ne sont pas redémarrés : **dès que l'un d'eux (ou la commande principale) s'arrête, les autres sont
arrêtés et le conteneur s'arrête** avec le code de sortie de ce processus. Utilisez une politique de redémarrage (par
ex. `restart: unless-stopped`) pour redémarrer le conteneur.

Quand le conteneur s'arrête (`docker stop` ou un processus qui s'est terminé), Apache et PHP-FPM s'arrêtent proprement
(les requêtes en cours se terminent), et les autres processus (une autre commande principale, les daemons et
Supercronic) reçoivent `SIGTERM`.
