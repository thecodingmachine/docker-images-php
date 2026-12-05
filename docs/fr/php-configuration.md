# Configuration de PHP (php.ini)

## Fichier php.ini de base {#base-phpini-file}

Par défaut, le fichier `php.ini` de base est le [php.ini de *développement*](https://github.com/php/php-src/blob/PHP-8.6/php.ini-development)
fourni avec PHP. La variable `TEMPLATE_PHP_INI` choisit plutôt celui de *production* :

```bash
TEMPLATE_PHP_INI=production
```

## Définir les paramètres de php.ini {#setting-phpini-parameters}

Les variables d'environnement `PHP_INI_<paramètre>` définissent n'importe quel paramètre de `php.ini` :

```yml
services:
  my_app:
    image: thecodingmachine/php:8.6-v5-apache
    environment:
      # memory_limit=1g
      PHP_INI_MEMORY_LIMIT: 1g
      # error_reporting=E_ALL
      PHP_INI_ERROR_REPORTING: E_ALL
```

Si le paramètre contient un point (`.`), remplacez-le par un double tiret bas (`__`) :

```bash
# opcache.validate_timestamps=0
PHP_INI_OPCACHE__VALIDATE_TIMESTAMPS=0
# intl.default_locale=fr_FR.UTF-8
PHP_INI_INTL__DEFAULT_LOCALE=fr_FR.UTF-8
```

Les paramètres s'appliquent à PHP CLI et au PHP de la variante *apache* ou *fpm*.
