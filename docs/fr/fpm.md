# Servir une application PHP avec la variante fpm

La variante *fpm* fait tourner [PHP-FPM](https://www.php.net/manual/fr/install.fpm.php), qui parle FastCGI (port
`9000`), pas HTTP. Pour servir votre application en HTTP, il faut un serveur web devant :

- l'**Apache intégré** de l'image (`PHP_FPM_WEB_SERVER=apache`) : un seul conteneur, aucune configuration de serveur web ;
- ou **votre propre serveur web** (nginx, Caddy, Traefik…) dans un autre conteneur.

## Apache intégré {#built-in-apache}

```bash
$ docker run -p 80:80 -e PHP_FPM_WEB_SERVER=apache -v "$PWD":/var/www/html thecodingmachine/php:8.4-v5-fpm
```

```yml
services:
  app:
    image: thecodingmachine/php:8.4-v5-fpm
    ports:
      - "80:80"
    environment:
      PHP_FPM_WEB_SERVER: apache
      APACHE_DOCUMENT_ROOT: public/
      PHP_FPM_PM_MAX_CHILDREN: 20
    volumes:
      - .:/var/www/html
    healthcheck:
      test: ["CMD", "php-fpm-healthcheck"]
```

Apache tourne avec le MPM `mpm_event` et envoie les requêtes PHP à PHP-FPM, dans le même conteneur. Les réglages
Apache de la variante *apache* sont disponibles : fichiers `.htaccess`, `APACHE_DOCUMENT_ROOT`, `APACHE_EXTENSION_*`
et `APACHE_EXTENSIONS` (voir [Variantes](variants.md#apache)).
`mpm_event`, `proxy` et `proxy_fcgi` sont activés à la place de `mpm_prefork` et `mod_php`.

Si Apache ou PHP-FPM s'arrête, l'autre est arrêté aussi et le conteneur sort en erreur, pour que votre orchestrateur
le redémarre. Sur `docker stop`, les deux s'arrêtent proprement : les requêtes en cours se terminent.

### Avantages sur la variante apache {#advantages-over-the-apache-variant}

Avec `mod_php` (la variante *apache*), Apache doit utiliser `mpm_prefork` : chaque connexion occupe un processus
Apache entier qui embarque PHP, y compris les connexions keep-alive inactives (un navigateur en ouvre jusqu'à 6) et
les fichiers statiques. Avec PHP-FPM, Apache garde les connexions avec quelques threads, et seules les requêtes PHP
atteignent les workers PHP.

Les deux atteignent la même capacité, limitée par le CPU, quand rien n'occupe les connexions (clients rapides, ou un
reverse proxy devant le conteneur). Dès que les connexions vivent plus longtemps que les requêtes PHP, la variante
*fpm* sert davantage ([benchmark](../../benchmarks/capacity/README.md), 1 CPU) : **+63 % avec HTTPS** terminé dans le
conteneur (keep-alive et HTTP/2), et **+16 % à +29 % de pages servies pendant un pic de trafic** derrière un reverse
proxy, sans le risque de manquer de mémoire avec de nombreux processus mod_php.

Autres différences :

- le nombre de workers PHP se règle indépendamment du nombre de connexions (voir plus bas) ;
- HTTP/2 peut être activé (`APACHE_EXTENSION_HTTP2=1`) : il n'est pas servi avec `mpm_prefork` ;
- [`fastcgi_finish_request()`](https://www.php.net/manual/fr/function.fastcgi-finish-request.php) est disponible : la
  réponse part vers le client, et le script peut continuer avec des tâches plus lentes.

## Votre propre serveur web {#your-own-web-server}

PHP-FPM écoute sur le port `9000` du conteneur. Le serveur web doit lui envoyer les requêtes PHP, avec le chemin du
script **dans le conteneur PHP** (`SCRIPT_FILENAME`), et servir lui-même les fichiers statiques : les deux conteneurs
ont besoin des fichiers de l'application. Exemple avec nginx :

```yml
services:
  php:
    image: thecodingmachine/php:8.4-v5-fpm
    volumes:
      - .:/var/www/html
  web:
    image: nginx:stable
    ports:
      - "80:80"
    volumes:
      - .:/var/www/html:ro
      - ./nginx.conf:/etc/nginx/conf.d/default.conf:ro
```

```nginx
server {
    listen 80;
    root /var/www/html/public;
    index index.php;

    location / {
        try_files $uri /index.php$is_args$args;
    }

    location ~ \.php$ {
        try_files $uri =404;
        fastcgi_pass php:9000;
        include fastcgi_params;
        fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;
    }
}
```

## Répertoire de l'application {#application-directory}

L'application n'a pas besoin d'être dans `/var/www/html` : PHP-FPM exécute le script dont il reçoit le chemin du
serveur web. Montez l'application dans un autre répertoire et donnez son chemin au serveur web :
`APACHE_DOCUMENT_ROOT` avec l'Apache intégré (un chemin absolu), le `root` de nginx… Réglez aussi le répertoire de
travail : par défaut, les commandes tournent avec le propriétaire du répertoire de travail (voir
[Permissions](advanced.md#permissions)).

```yml
services:
  app:
    image: thecodingmachine/php:8.4-v5-fpm
    working_dir: /var/www
    environment:
      PHP_FPM_WEB_SERVER: apache
      APACHE_DOCUMENT_ROOT: /var/www/public
    volumes:
      - .:/var/www
```

## Plusieurs pools {#several-pools}

Le pool `www` de PHP-FPM traite toutes les requêtes PHP. Un autre pool peut en traiter une partie avec ses propres
réglages : nombre de workers, paramètres `php.ini`… par exemple le back-office d'un site WordPress, avec plus de
mémoire et moins de workers. Ajoutez un fichier de pool qui écoute sur un autre port :

```ini
; admin-pool.conf
[admin]
listen = 9001
; Même utilisateur que le pool www (avec l'Apache intégré, le processus maître de PHP-FPM tourne en root)
user = ${APACHE_RUN_USER}
group = ${APACHE_RUN_GROUP}
clear_env = no
catch_workers_output = yes
decorate_workers_output = no
pm = ondemand
pm.max_children = 2
php_admin_value[memory_limit] = 512M
```

Avec l'Apache intégré, envoyez les requêtes du back-office à ce pool :

```apache
# apache-admin-pool.conf
<LocationMatch "^/wp-admin/.*\.php$">
    <If "-f %{REQUEST_FILENAME}">
        SetHandler "proxy:fcgi://127.0.0.1:9001"
    </If>
</LocationMatch>
```

```yml
services:
  app:
    image: thecodingmachine/php:8.4-v5-fpm
    environment:
      PHP_FPM_WEB_SERVER: apache
    volumes:
      - .:/var/www/html
      - ./admin-pool.conf:/etc/php/8.4/fpm/pool.d/admin.conf:ro
      - ./apache-admin-pool.conf:/etc/apache2/conf-enabled/admin-pool.conf:ro
```

Avec votre propre serveur web, envoyez ces requêtes au port du pool (`fastcgi_pass php:9001;` dans une `location` de
nginx).

## Contraintes de PHP-FPM {#constraints-of-php-fpm}

### Nombre de workers et mémoire {#number-of-workers-and-memory}

Les requêtes PHP sont traitées par un pool fixe de workers PHP-FPM : **au plus `PHP_FPM_PM_MAX_CHILDREN` requêtes
sont traitées en même temps** (`5` par défaut, la valeur d'Ubuntu). Les autres attendent un worker libre.
Avec la variante *apache*, cette limite est le nombre de processus Apache (`APACHE_MAX_REQUEST_WORKERS`, `150`), qui
servent aussi les fichiers statiques.

`memory_limit` (`PHP_INI_MEMORY_LIMIT`) est une limite par requête : dans le pire des cas, PHP utilise
`PHP_FPM_PM_MAX_CHILDREN` x `memory_limit`. Dimensionnez le nombre de workers selon la mémoire du conteneur, par
exemple avec un conteneur de 1 Gio et un `memory_limit` de `128M`, au plus ~6 workers si chaque requête peut atteindre
la limite, davantage si vos requêtes utilisent beaucoup moins de mémoire (vérifiez la mémoire des workers avec
`docker stats` ou `ps`).

| Variable d'environnement       | Défaut    | Description |
|--------------------------------|-----------|-------------|
| `PHP_FPM_PM`                   | `dynamic` | `static` (nombre fixe de workers), `dynamic` ou `ondemand` |
| `PHP_FPM_PM_MAX_CHILDREN`      | `5`       | Nombre maximal de workers (requêtes traitées en même temps) |
| `PHP_FPM_PM_START_SERVERS`     | `2`       | Workers démarrés avec PHP-FPM (`dynamic`) |
| `PHP_FPM_PM_MIN_SPARE_SERVERS` | `1`       | Nombre minimal de workers inactifs (`dynamic`) |
| `PHP_FPM_PM_MAX_SPARE_SERVERS` | `3`       | Nombre maximal de workers inactifs (`dynamic`) |
| `PHP_FPM_PM_MAX_REQUESTS`      | `0`       | Requêtes traitées par un worker avant son redémarrage (`0` : jamais), utile si votre application fuit de la mémoire |

Voir la [documentation de PHP-FPM](https://www.php.net/manual/fr/install.fpm.configuration.php) pour les détails, et
le [simulateur de réglages](../tuning/#lang=fr) pour choisir le nombre de workers de votre application, par exemple
une [API avec 1000 utilisateurs](../tuning/#lang=fr&app=api&users=1000&front=proxy).

### Temps d'exécution {#execution-time}

`max_execution_time` (`PHP_INI_MAX_EXECUTION_TIME`) et `set_time_limit()` fonctionnent comme avec `mod_php` (sous
Linux, le temps passé dans les appels système, les requêtes à la base de données ou `sleep()` n'est pas compté).

Mais le serveur web devant PHP-FPM a son propre timeout : si PHP ne répond pas dans les `APACHE_PROXY_TIMEOUT`
secondes (`300` par défaut), l'Apache intégré répond par une erreur `504 Gateway Timeout`, même avec
`set_time_limit(0)`. Avec nginx, le `fastcgi_read_timeout` par défaut est de 60 secondes. Les tâches longues doivent
tourner dans une commande CLI, une [tâche cron](processes.md#cron-jobs) ou un worker de file de messages.

### `php_value` dans `.htaccess` {#php_value-in-htaccess}

Les directives `php_value` et `php_flag` sont des directives de `mod_php` : dans un fichier `.htaccess`, Apache
répond par une erreur `500`. Utilisez les variables d'environnement `PHP_INI_*`, ou un
[fichier `.user.ini`](https://www.php.net/manual/fr/configuration.file.per-user.php) (lu par PHP-FPM, mis en cache
5 minutes).

### Autres différences {#other-differences}

- Les variables d'environnement sont lues par PHP-FPM : elles sont disponibles dans `getenv()` et `$_SERVER`, mais ne
  sont plus exposées à Apache (`PassEnv`).
- L'en-tête `Authorization` est transmis à PHP (`PHP_AUTH_USER`, `HTTP_AUTHORIZATION`…).
- Les fichiers PHP inexistants reçoivent une erreur `404` d'Apache.
- Les workers PHP-FPM tournent avec l'utilisateur d'Apache (`docker` par défaut), comme `mod_php`.
- Le journal d'accès de PHP-FPM est désactivé avec l'Apache intégré : Apache en écrit déjà un.

## Migrer depuis la variante apache {#migrating-from-the-apache-variant}

1. Utilisez l'image *fpm* et activez l'Apache intégré : `thecodingmachine/php:8.4-v5-apache` devient
   `thecodingmachine/php:8.4-v5-fpm` avec `PHP_FPM_WEB_SERVER=apache`. Gardez vos variables `APACHE_*`.
2. Réglez le nombre de workers PHP (`PHP_FPM_PM_MAX_CHILDREN`) selon votre trafic et votre mémoire (voir plus haut,
   ou le [simulateur de réglages](../tuning/#lang=fr)).
3. Remplacez les directives `php_value` / `php_flag` de vos fichiers `.htaccess`.
4. Si vous le souhaitez, utilisez `php-fpm-healthcheck` comme healthcheck (Docker) ou sonde (Kubernetes).
