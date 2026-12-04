# Documentation de thecodingmachine/php

Des images PHP généralistes pour Docker : variantes *cli*, *apache* et *fpm*, images slim et fat, configurées par des
variables d'environnement. La liste des images et le démarrage rapide sont dans le
[README](https://github.com/thecodingmachine/docker-images-php#readme) (en anglais).

## Choisir et dimensionner {#choose-and-size}

- [Simulateur de réglages](../tuning/#lang=fr) : choisissez votre type d'application et votre nombre d'utilisateurs,
  obtenez la variante à utiliser et ses réglages.
- [Variantes](variants.md) : *cli*, *apache* (racine web, ports, modules, connexions) et *fpm*.
- [Servir avec la variante fpm](fpm.md) : Apache intégré ou votre propre serveur web, contraintes de PHP-FPM, migration
  depuis la variante *apache*.

## Configurer {#configure}

- [Extensions PHP](extensions.md)
- [Configuration de PHP (php.ini)](php-configuration.md)
- [Processus : commandes de démarrage, tâches cron et démons](processes.md)
- [Débogage, profilage, couverture](../debugging/#lang=fr) : à partir de vos besoins, les outils à charger en développement, en CI et en production, et la configuration de votre IDE, de votre agent IA et de chaque environnement
- [Fonctions avancées](advanced.md)

## Projet {#project}

- [Sécurité](security.md)
- [Contribuer](contributing.md)

À venir avec la v6 : une variante [FrankenPHP](https://frankenphp.dev/), déjà présente dans le
[simulateur de réglages](../tuning/#lang=fr).
