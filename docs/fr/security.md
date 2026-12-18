# Sécurité

## Le traitement des versions de sécurité de PHP {#how-the-security-releases-of-php-are-handled}

Les images prennent PHP dans les [paquets d'Ondřej Surý](https://packages.sury.org/php/). Quand une version de
sécurité de PHP est annoncée :

1. Une issue est ouverte sur ce dépôt : abonnez-vous pour être prévenu, posez-y vos questions. Sa description donne
   l'état de chaque image, vérifié toutes les 5 minutes, et un commentaire est publié quand il change, au plus toutes
   les 30 minutes.
2. Chaque version de PHP est reconstruite dès que ses paquets corrigés sont publiés sur amd64 **ou** arm64, puis
   reconstruite à nouveau quand l'autre architecture suit : sury publie les paquets arm64 plus tard, parfois un jour
   plus tard.

En dehors des versions de sécurité, chaque version de PHP est aussi reconstruite dans la journée quand sury publie de
nouveaux paquets.

Les tags des images :

- `X.Y-v5-*` (par ex. `8.6-v5-apache`) est mis à jour à chaque build : utilisez-le pour recevoir les correctifs.
- `X.Y.Z-v5-*` (par ex. `8.4.28-v5-apache`) est le dernier build de PHP X.Y.Z : il est publié dès qu'amd64 et arm64
  ont la même version de PHP, puis mis à jour par chaque build jusqu'à la version suivante de PHP. Utilisez le digest
  d'une image pour la figer.
- PHP 7.4, 8.0 et 8.1 ne sont pas maintenus : ils sont reconstruits quand sury publie un correctif pour eux, qui garde
  le numéro de version de PHP, sans nouveau tag `X.Y.Z`.

## Mainteneurs : suivre une version de sécurité {#maintainers-following-a-security-release}

[`php-watch.yml`](../../.github/workflows/php-watch.yml) vérifie les paquets de sury chaque jour, et lance
`workflow.yml` et `legacy-v5.yml` pour chaque version de PHP dont les images ne les ont pas. Les planifications de
GitHub peuvent démarrer avec des heures de retard : pour une version de sécurité, lancez-le à la main la veille, il
vérifie toutes les 5 minutes à partir de `start_at` :

```bash
$ gh variable set SECURITY_RELEASE --body 1
$ gh workflow run php-watch.yml --ref v5 -f issue=437 -f start_at="2026-12-17 13:45" -f until="2026-12-19 14:00" \
    -f fixed="8.5=8.5.14 8.4=8.4.29 8.3=8.3.38 8.2=8.2.37"
```

- `fixed` donne les versions corrigées une fois connues (la surveillance peut être relancée avec elles) : le tableau
  indique corrigée ou vulnérable au lieu de à jour. Sans `fixed`, la surveillance s'arrête dès que les images ont les
  paquets de sury.
- `SECURITY_RELEASE=1` met en pause les builds des pushs, des pull requests et le build hebdomadaire avec sa purge du
  cache : seules les reconstructions de la surveillance publient des images. Le label `force-ci` lance quand même la
  CI d'une pull request.
- Ensuite : `gh variable set SECURITY_RELEASE --body 0`, puis `gh workflow run workflow.yml --ref v5` pour publier les
  commits mergés entre-temps.

## Que faire une fois votre version corrigée {#what-to-do-once-your-version-is-fixed}

1. Tirez à nouveau les images et recréez vos conteneurs :

   ```bash
   $ docker compose pull && docker compose up -d
   ```

2. Reconstruisez les images construites à partir des nôtres, sans le cache de l'image de base :

   ```bash
   $ docker build --pull -t my-app .
   ```

   Dans votre CI, vérifiez que l'image de base est bien tirée à nouveau et non prise dans un cache.

3. Comparez la version de PHP de vos conteneurs (`php -v`) aux versions corrigées données dans l'issue.

[Watchtower](https://github.com/nicholas-fedor/watchtower) tire les nouvelles versions des images et recrée les
conteneurs, pour que les prochains correctifs de sécurité s'appliquent sans vous attendre :

```bash
$ docker run -d --name watchtower -v /var/run/docker.sock:/var/run/docker.sock \
    ghcr.io/nicholas-fedor/watchtower
```

Les images v4 ne reçoivent aucun correctif de sécurité : migrez vers la v5, voir les
[notes de migration](../../MIGRATING.md#migrating-from-v4-to-v5-images) (en anglais).

## Alertes passées {#past-advisories}

- 2026-12-17 : [15 vulnérabilités](https://www.php.net/archive/2026.php#2026-12-17-1), dont 5 critiques
  (CVE-2026-128988, CVE-2026-150630, CVE-2026-150691, CVE-2026-151070, CVE-2026-151113), corrigées dans PHP 8.2.37,
  8.3.38, 8.4.29, 8.5.14 et 8.6.1. PHP 7.4, 8.0 et 8.1 ont reçu le backport de sury des correctifs de 8.2.37
  (`1:7.4.33-43`, `1:8.0.30-37`, `8.1.34-20`). Toutes les images v5 ont été corrigées sur amd64 et arm64 le
  2026-12-17. Voir l'[issue #452](https://github.com/thecodingmachine/docker-images-php/issues/452).
- 2026-11-19 : [17 vulnérabilités](https://www.php.net/archive/2026.php#2026-11-19-4), dont 7 critiques
  (CVE-2026-115560, CVE-2026-126714, CVE-2026-129481, CVE-2026-129496, CVE-2026-129289, CVE-2026-129474,
  CVE-2026-129182), corrigées dans PHP 8.2.36, 8.3.37, 8.4.28 et 8.5.13. PHP 7.4, 8.0 et 8.1 ont reçu le backport de
  sury des 12 vulnérabilités corrigées dans 8.2.36 (`1:7.4.33-36`, `1:8.0.30-30`, `8.1.34-13`). Toutes les images v5
  ont été corrigées sur amd64 le 2026-11-19 et sur arm64 le 2026-11-20. Voir
  l'[issue #437](https://github.com/thecodingmachine/docker-images-php/issues/437).
- 2026-10-21 : [php2shell](https://github.com/thecodingmachine/docker-images-php/blob/94f9647557c4fb8af550ba714c49bbf566a33458/docs/security-php2shell.md)
  (CVE-2026-109618 et CVE-2026-109619), corrigée dans toutes les images v5.
