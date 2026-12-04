<div class="hero">
<h1>Des images PHP pour Docker, <em>configurées par des variables d’environnement</em></h1>
<p>Des images généralistes : variantes <em>cli</em>, <em>apache</em> et <em>fpm</em>, slim et fat. La liste complète des images et le démarrage rapide sont dans le <a href="https://github.com/thecodingmachine/docker-images-php#readme">README</a> (en anglais).</p>
<a class="chips" href="images.html"><span>8.4-v5-apache</span><span>8.4-v5-fpm</span><span>8.4-v5-cli</span><span>8.4-v5-slim-apache</span><span>8.4-v5-apache-node24</span></a>
<pre><code>docker run -p 80:80 -v "$PWD":/var/www/html \
  -e PHP_EXTENSION_XDEBUG=1 -e PHP_INI_MEMORY_LIMIT=1g \
  thecodingmachine/php:8.4-v5-apache</code></pre>
</div>

## Choix et tuning {#choose-and-size}

<div class="home-cards">
<a class="card" href="images.html"><b>Images</b><span>Tous les tags par variante et version de PHP, copiés en un clic.</span></a>
<a class="card" href="../tuning/#lang=fr"><b>Simulateur de tuning</b><span>Votre type d’application et votre nombre d’utilisateurs donnent la variante à utiliser et ses paramètres.</span><span class="tag">Interactif</span></a>
<a class="card" href="variants.html"><b>Variantes</b><span><em>cli</em>, <em>apache</em> (racine web, ports, modules, connexions) et <em>fpm</em>.</span></a>
<a class="card" href="fpm.html"><b>La variante fpm</b><span>Apache intégré ou votre propre serveur web, contraintes de PHP-FPM, migration depuis <em>apache</em>.</span></a>
<a class="card" href="../reverse-proxy/#lang=fr"><b>Derrière un reverse proxy</b><span>Trusted proxies, IP du client et HTTPS, vérifiés étape par étape.</span><span class="tag">Interactif</span></a>
</div>

## Configurer {#configure}

<div class="home-cards">
<a class="card" href="extensions.html"><b>Extensions PHP</b><span>Activez ou désactivez les extensions avec <code>PHP_EXTENSION_*</code>.</span></a>
<a class="card" href="php-configuration.html"><b>Configuration de PHP</b><span>N’importe quel paramètre de <code>php.ini</code> avec <code>PHP_INI_*</code>.</span></a>
<a class="card" href="processes.html"><b>Processus</b><span>Commandes de démarrage, tâches cron et daemons.</span></a>
<a class="card" href="../debugging/#lang=fr"><b>Debugging, profiling, coverage</b><span>De vos besoins aux outils à charger et à la configuration de votre IDE et de votre agent IA.</span><span class="tag">Interactif</span></a>
<a class="card" href="advanced.html"><b>Fonctions avancées</b><span>Permissions, NodeJS, Composer, locales, clés SSH, Kubernetes.</span></a>
</div>

## Projet {#project}

<div class="home-cards">
<a class="card" href="security.html"><b>Sécurité</b><span>Comment les versions de sécurité de PHP arrivent dans les images.</span></a>
<a class="card" href="contributing.html"><b>Contribuer</b><span>Fichiers générés, builds et tests.</span></a>
</div>

À venir avec la v6 : une variante <a href="https://frankenphp.dev/">FrankenPHP</a>, déjà présente dans le <a href="../tuning/#lang=fr">simulateur de tuning</a>.
