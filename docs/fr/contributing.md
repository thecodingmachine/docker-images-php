---
---
# Contribuer

Proposez vos pull requests sur la branche `v5` : les correctifs et les fonctionnalités arrivent d'abord en v5. Chaque
push sur `v5` reporte ses nouveaux commits sur `v6` par cherry-pick (`.github/workflows/forward-port.yml`), donc `v6`
contient les commits de la v5 plus les siens. Quand un commit entre en conflit avec `v6`, le workflow échoue :
reportez-le à la main avec `git cherry-pick -x`, résolvez, poussez sur `v6`, puis relancez le workflow. Seuls les
changements qui cassent la compatibilité de la v5 (nouvelles valeurs par défaut, fonctionnalités supprimées) vont
directement sur `v6`.

## Fichiers générés {#generated-files}

Les fichiers `Dockerfile.*`, `docker-bake.hcl` et `README.md` sont générés à partir des modèles du répertoire `utils`
avec [Orbit](https://github.com/gulien/orbit) : modifiez `utils/Dockerfile.*.blueprint`,
`utils/docker-bake.blueprint.hcl` ou `utils/README.blueprint.md`, puis lancez :

```bash
$ make blueprint
```

Les pages du répertoire `docs` ne sont pas générées, sauf `images.md` (`utils/images.blueprint.md`) : modifiez-les directement. Chaque page en anglais a sa traduction
française dans `docs/fr/` (même nom de fichier), à mettre à jour avec elle ; les pages interactives (`tuning/`,
`reverse-proxy/`, `debugging/`) portent les deux langues dans le même fichier.

Les images d'une version de PHP partagent leurs premières couches (voir `utils/docker-bake.blueprint.hcl`) :

- `Dockerfile.base` : les couches communes à toutes les images ;
- `Dockerfile.slim.<variante>` : l'image *slim* de la variante, construite sur `Dockerfile.base` ;
- `Dockerfile.extensions` : les extensions, installées une seule fois pour les 3 variantes sur `Dockerfile.base` ;
- `Dockerfile.<variante>` : l'image *fat*, construite sur `Dockerfile.slim.<variante>` appliqué sur
  `Dockerfile.extensions` ;
- `Dockerfile.<variante>.node` : les images *node*, construites sur l'image *fat*.

## Construire et tester {#building-and-testing}

Les tests utilisent [bash_unit](https://github.com/pgrange/bash_unit) (voir la
[suite de tests](../../tests-suite/README.md), en anglais). Construire et tester une version de PHP (variantes *cli*,
*apache* et *fpm*) :

```bash
$ make test-8.6
```

`make test-quick` construit et teste la variante *cli* des versions de PHP maintenues, sans NodeJS.

Pour tester des images déjà construites, lancez directement la suite de tests :

```bash
$ PHP_VERSION=8.6 BRANCH=v5 VARIANT=apache ./tests-suite/bash_unit -f tap ./tests-suite/*.sh
```

Pour lancer en parallèle les fichiers de test de plusieurs variantes, comme le fait la CI (`TEST_JOBS` fichiers de
test en même temps, 2 par défaut, avec un log par fichier de test) :

```bash
$ PHP_VERSION=8.6 BRANCH=v5 VARIANTS="apache cli fpm" NODE_VERSIONS="22 24 26" ./tests-suite/run_tests.sh
```

Les variables de [`tests-suite/config`](../../tests-suite/config) choisissent les images à tester, par ex.
`TAG_PREFIX` (images construites avec `TAG_PREFIX=mytest- docker buildx bake ...`) ou `PLATFORM` (par ex.
`linux/arm64` avec QEMU).

**Apple Silicon :** le système de fichiers de macOS gère les utilisateurs et les permissions différemment : les tests
de permissions d'une image `linux/arm64` peuvent échouer sur un Mac, alors que les images fonctionnent normalement.
Lancez plutôt les tests dans une machine virtuelle `linux/arm64`.

**Versions non maintenues :** PHP 7.4, 8.0 et 8.1 (toutes leurs images) et NodeJS 18 et 20 (groupes de bake
`-legacy-node` des versions de PHP maintenues) sont construits et testés par le workflow `legacy-v5.yml`, lancé à la
main.

## Ajouter une version de PHP ou de NodeJS {#adding-a-php-or-nodejs-version}

- `utils/README.blueprint.md` et `utils/images.blueprint.md` : les listes de versions
- `utils/docker-bake.blueprint.hcl` : les cibles de build
- `.github/workflows/workflow.yml` (versions maintenues) ou `.github/workflows/legacy-v5.yml` (versions non
  maintenues) : la matrice de la CI
- `extensions/<version de PHP>` : les extensions disponibles pour cette version de PHP
